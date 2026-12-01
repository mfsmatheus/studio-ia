"use server";

import { revalidatePath } from "next/cache";

import { optionalEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** 1 ano — o n8n precisa poder baixar o arquivo mesmo se reprocessar depois. */
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 365;

export type OnboardingResult = { ok: true } | { ok: false; error: string };

type Input = {
  /** Caminhos dentro do bucket `avatars`, já enviados pelo browser. */
  videoPath: string;
  audioPath: string;
  companyName?: string;
  niche?: string;
};

/**
 * Fecha o onboarding: assina as URLs dos arquivos, grava no profile e
 * avisa o n8n para treinar a voz e preparar o avatar.
 */
export async function saveOnboardingAction(input: Input): Promise<OnboardingResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "Sessão expirada. Entre novamente." };

  // O caminho tem que estar na pasta do próprio usuário — o mesmo que a
  // policy do Storage exige. Checar aqui evita gravar lixo no profile.
  const prefix = `${user.id}/`;
  if (!input.videoPath.startsWith(prefix) || !input.audioPath.startsWith(prefix)) {
    return { ok: false, error: "Arquivo inválido para esta conta." };
  }

  const [videoSigned, audioSigned] = await Promise.all([
    supabase.storage.from("avatars").createSignedUrl(input.videoPath, SIGNED_URL_TTL_SECONDS),
    supabase.storage.from("avatars").createSignedUrl(input.audioPath, SIGNED_URL_TTL_SECONDS),
  ]);

  if (videoSigned.error || !videoSigned.data) {
    return { ok: false, error: `Não foi possível liberar o vídeo: ${videoSigned.error?.message}` };
  }
  if (audioSigned.error || !audioSigned.data) {
    return { ok: false, error: `Não foi possível liberar o áudio: ${audioSigned.error?.message}` };
  }

  const videoUrl = videoSigned.data.signedUrl;
  const audioUrl = audioSigned.data.signedUrl;

  const companyName = input.companyName?.trim();
  const niche = input.niche?.trim();

  const patch = {
    base_video_url: videoUrl,
    base_audio_url: audioUrl,
    ...(companyName ? { company_name: companyName } : {}),
    ...(niche ? { niche } : {}),
  };

  const { error: updateError } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", user.id);

  if (updateError) {
    return { ok: false, error: `Falha ao salvar o perfil: ${updateError.message}` };
  }

  // Webhook do n8n: treina a voz (devolve voice_id via service_role) e
  // prepara o avatar. Falha aqui não perde os arquivos — já estão salvos.
  const webhook = optionalEnv("N8N_WEBHOOK_ONBOARDING");

  if (!webhook) {
    return {
      ok: false,
      error:
        "Arquivos salvos, mas N8N_WEBHOOK_ONBOARDING não está configurada — o clone não entrou na fila.",
    };
  }

  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: user.id,
        email: user.email,
        video_url: videoUrl,
        audio_url: audioUrl,
        company_name: patch.company_name ?? null,
        niche: patch.niche ?? null,
      }),
      // Sem timeout o Server Action pode ficar pendurado se o n8n travar.
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `Arquivos salvos, mas o n8n respondeu ${response.status}. Tente enviar de novo em alguns minutos.`,
      };
    }
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : "erro desconhecido";
    return {
      ok: false,
      error: `Arquivos salvos, mas não conseguimos avisar o n8n (${reason}).`,
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/onboarding");
  revalidatePath("/criar");

  return { ok: true };
}
