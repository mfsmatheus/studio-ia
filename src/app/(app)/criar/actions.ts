"use server";

import { revalidatePath } from "next/cache";

import { optionalEnv, siteUrl } from "@/lib/env";
import {
  VOCABULARIO_PADRAO,
  type VocabularioId,
} from "@/lib/broll/vocabulario";
import { FORMATOS_DISPONIVEIS, usaAcervo, usaAnimacao } from "@/lib/formatos";
import { SCRIPT_MAX_LENGTH } from "@/lib/scripts";
import { createClient } from "@/lib/supabase/server";
import type { VideoType } from "@/lib/database.types";
import type { CenarioId } from "@/lib/motion/cenarios";
import type { LookId } from "@/lib/motion/looks";

export type GenerateResult =
  | { ok: true; videoId: string }
  | { ok: false; error: string };

type Input = {
  videoType: VideoType;
  topic: string;
  script: string;
  structureLabel?: string;
  /** Só a animação usa; os outros formatos ignoram. */
  look?: LookId | null;
  cenario?: CenarioId | null;
  vocabulario?: VocabularioId | null;
};

/** Mensagens das exceptions levantadas pela RPC create_video_job. */
const RPC_ERRORS: Record<string, string> = {
  SEM_CREDITOS: "Você não tem mais créditos desse formato. Faça upgrade do plano para continuar.",
  ROTEIRO_VAZIO: "Escreva o roteiro antes de gerar o vídeo.",
  /*
   * Sem numero, de proposito.
   *
   * Quem recusa por tamanho e `create_video_job`, no banco, com o limite
   * DELE. Aqui so se traduz o codigo. Enquanto esta mensagem trazia o
   * SCRIPT_MAX_LENGTH do app, ela mentia sempre que os dois numeros
   * divergiam: em 22/12 o app foi para 750, o banco continuou em 400, e
   * a tela mostrava "passa de 750 caracteres" num roteiro de 623.
   *
   * A 0009 faz o banco mandar o numero junto ('ROTEIRO_LONGO:750'), e e
   * esse que a tela mostra. Este texto e so o caso de o banco ainda
   * estar na versao antiga, sem o numero — e entao nao da para afirmar
   * qual e o limite.
   */
  ROTEIRO_LONGO: "O roteiro passou do limite que o servidor aceita.",
  TIPO_INVALIDO: "Formato de vídeo inválido.",
  NAO_AUTENTICADO: "Sessão expirada. Entre novamente.",
};

function translateRpcError(message: string): string {
  /* 'ROTEIRO_LONGO:750' — o numero e o do BANCO, nao o nosso. */
  const comLimite = message.match(/ROTEIRO_LONGO:(\d+)/);
  if (comLimite) return `O roteiro passa de ${comLimite[1]} caracteres.`;

  const key = Object.keys(RPC_ERRORS).find((code) => message.includes(code));
  return key ? RPC_ERRORS[key] : `Não foi possível criar o vídeo: ${message}`;
}

export async function generateVideoAction(input: Input): Promise<GenerateResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "Sessão expirada. Entre novamente." };

  const videoType = input.videoType;
  const script = input.script.trim();
  const topic = input.topic.trim();

  // A lista de formatos é a fonte única: um formato ainda não liberado
  // não passa daqui, nem que a tela mande o id na mão.
  if (!FORMATOS_DISPONIVEIS.some((f) => f.id === videoType)) {
    return { ok: false, error: "Escolha um formato de vídeo." };
  }
  if (!script) return { ok: false, error: "Escreva o roteiro antes de gerar o vídeo." };
  if (script.length > SCRIPT_MAX_LENGTH) {
    return { ok: false, error: `O roteiro passa de ${SCRIPT_MAX_LENGTH} caracteres.` };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("voice_id, base_video_url, credits")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return { ok: false, error: "Não foi possível ler o seu perfil. Tente novamente." };
  }

  // Pré-checagens que evitam gastar crédito em job que o n8n não consegue rodar.
  if (videoType === "clone" && !profile.base_video_url) {
    return {
      ok: false,
      error: "Envie o vídeo base em Configurar seu Clone Digital antes de gerar vídeos de clone.",
    };
  }
  if (!profile.voice_id) {
    return {
      ok: false,
      error: "Sua voz ainda não está liberada. Conclua o onboarding e aguarde o treinamento.",
    };
  }

  const title =
    (topic.length > 0 ? topic : input.structureLabel ?? "Vídeo")
      .slice(0, 80)
      .trim() || "Vídeo sem título";

  // Desconto do crédito + insert do registro, atômicos no Postgres.
  const { data: video, error: rpcError } = await supabase.rpc("create_video_job", {
    p_title: title,
    p_video_type: videoType,
    p_category: input.structureLabel ?? null,
    p_script: script,
    p_look: usaAnimacao(videoType) ? (input.look ?? null) : null,
    p_cenario: usaAnimacao(videoType) ? (input.cenario ?? null) : null,
  });

  if (rpcError || !video) {
    return { ok: false, error: translateRpcError(rpcError?.message ?? "erro desconhecido") };
  }

  const webhook = optionalEnv("N8N_WEBHOOK_GENERATE_VIDEO");

  if (!webhook) {
    await supabase.rpc("fail_video_job", {
      p_video_id: video.id,
      p_reason: "N8N_WEBHOOK_GENERATE_VIDEO não configurada.",
    });
    return {
      ok: false,
      error: "N8N_WEBHOOK_GENERATE_VIDEO não está configurada. Seu crédito foi devolvido.",
    };
  }

  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        video_id: video.id,
        user_id: user.id,
        video_type: videoType,
        title,
        category: input.structureLabel ?? null,
        /*
         * Só viaja para quem busca no acervo, e nunca vai nulo: sem ele
         * a rota de merge cairia no padrão de qualquer jeito, e é melhor
         * o payload dizer o que foi escolhido do que deixar o default
         * escondido em dois lugares.
         */
        vocabulario: usaAcervo(videoType)
          ? (input.vocabulario ?? VOCABULARIO_PADRAO)
          : null,
        topic: topic || null,
        script,
        voice_id: profile.voice_id,
        base_video_url: profile.base_video_url,
        /*
         * Onde o n8n avisa que o vídeo ficou pronto — e, sem estar
         * escrito em lugar nenhum até 30/12/2026, TAMBÉM é como ele
         * descobre o endereço do nosso render.
         *
         * O fluxo faz, dentro dos nós:
         *
         *   callback_url.replace('/api/webhooks/video-ready', '/api/render/motion')
         *   callback_url.replace('/api/webhooks/video-ready', '/api/render/merge')
         *
         * Isso é bom: o hostname não aparece nenhuma vez no export do
         * n8n, então trocar o servidor não pede tocar em nó nenhum — a
         * URL nova chega por aqui e o resto se deriva.
         *
         * E é perigoso: este caminho virou CONTRATO. Renomear
         * `/api/webhooks/video-ready`, ou apontar o callback para outro
         * lugar, faz o n8n montar uma URL de render errada. O sintoma
         * não é erro de rota — é vídeo preso em "Renderizando..." para
         * sempre, com o crédito já descontado.
         *
         * Precisou mudar esta rota? Mude o fluxo do n8n ANTES.
         * Ver docs/mudanca-de-servidor.md.
         */
        callback_url: `${siteUrl()}/api/webhooks/video-ready`,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      await supabase.rpc("fail_video_job", {
        p_video_id: video.id,
        p_reason: `n8n respondeu ${response.status}.`,
      });
      return {
        ok: false,
        error: `O n8n respondeu ${response.status}. Seu crédito foi devolvido — tente de novo.`,
      };
    }
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : "erro desconhecido";
    await supabase.rpc("fail_video_job", {
      p_video_id: video.id,
      p_reason: `Falha ao chamar o n8n: ${reason}`,
    });
    return {
      ok: false,
      error: `Não conseguimos acionar a geração (${reason}). Seu crédito foi devolvido.`,
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/criar");

  return { ok: true, videoId: video.id };
}
