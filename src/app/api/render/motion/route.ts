import { NextResponse, type NextRequest } from "next/server";

import { optionalEnv } from "@/lib/env";
import type { Palavra } from "@/lib/motion/composicao";
import { renderizarMotion } from "@/lib/motion/render";
import {
  palavrasDoAlinhamento,
  palavrasDoAlinhamentoForcado,
  type PalavraAlinhada,
} from "@/lib/motion/roteiro";

/**
 * POST /api/render/motion
 *
 * Monta e renderiza o vídeo de animação explicativa.
 *
 * Header: x-webhook-secret (mesmo N8N_CALLBACK_SECRET dos outros)
 * Body:   { video_id, user_id, audio_url, words[] | alignment, avatar_url? }
 * Resposta: 202 na hora.
 *
 * Ao contrário de /api/render/merge, esta rota NÃO espera o resultado: o
 * render abre um Chrome e captura quadro a quadro, o que leva minutos no
 * servidor. O n8n estouraria o tempo antes. Ela aceita o trabalho e o
 * próprio app marca o vídeo como pronto — ou devolve o crédito — quando
 * termina.
 */

/** `words` do /v1/forced-alignment: [{ text, start, end }]. */
function lerPalavras(valor: unknown): PalavraAlinhada[] | null {
  if (!Array.isArray(valor) || valor.length === 0) return null;

  const palavras: PalavraAlinhada[] = [];

  for (const item of valor) {
    if (!item || typeof item !== "object") return null;
    const bruto = item as Record<string, unknown>;
    if (typeof bruto.text !== "string") return null;
    if (typeof bruto.start !== "number" || !Number.isFinite(bruto.start)) return null;
    palavras.push({ text: bruto.text, start: bruto.start });
  }

  return palavras;
}

/** `alignment` do TTS with-timestamps: um tempo por caractere falado. */
function lerAlinhamento(valor: unknown) {
  if (!valor || typeof valor !== "object") return null;

  const bruto = valor as Record<string, unknown>;
  const caracteres = bruto.characters;
  const tempos = bruto.character_start_times_seconds;

  if (!Array.isArray(caracteres) || !Array.isArray(tempos)) return null;
  if (caracteres.length === 0 || caracteres.length !== tempos.length) return null;
  if (!caracteres.every((c) => typeof c === "string")) return null;
  if (!tempos.every((t) => typeof t === "number" && Number.isFinite(t))) return null;

  return {
    characters: caracteres as string[],
    character_start_times_seconds: tempos as number[],
  };
}

export async function POST(request: NextRequest) {
  const segredo = optionalEnv("N8N_CALLBACK_SECRET");

  if (!segredo) {
    return NextResponse.json(
      { error: "N8N_CALLBACK_SECRET não configurada no servidor." },
      { status: 503 },
    );
  }
  if (request.headers.get("x-webhook-secret") !== segredo) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let corpo: Record<string, unknown>;
  try {
    corpo = await request.json();
  } catch {
    return NextResponse.json({ error: "json inválido" }, { status: 400 });
  }

  const videoId = typeof corpo.video_id === "string" ? corpo.video_id : null;
  const userId = typeof corpo.user_id === "string" ? corpo.user_id : null;
  const audioUrl = typeof corpo.audio_url === "string" ? corpo.audio_url : null;
  /*
   * Opcional: presente, o vídeo sai no formato palco — a pessoa falando
   * embaixo e a animação em cima, no mesmo quadro.
   *
   * O n8n precisa mandar um avatar gerado a partir da MESMA narração que
   * produziu `words`. É o que mantém a legenda em cima da boca, e não há
   * como esta rota conferir: ela recebe uma URL e confia.
   */
  const avatarUrl =
    typeof corpo.avatar_url === "string" && corpo.avatar_url.trim().length > 0
      ? corpo.avatar_url.trim()
      : null;

  if (!videoId || !userId || !audioUrl) {
    return NextResponse.json(
      { error: "video_id, user_id e audio_url são obrigatórios" },
      { status: 400 },
    );
  }

  /*
   * Dois formatos servem. `words` é o do /v1/forced-alignment e é o
   * preferido: roda sobre a narração que já foi gerada, sem refazer a
   * síntese. `alignment` é o do TTS with-timestamps, caso um dia a
   * narração passe a ser pedida por lá.
   */
  const palavrasAlinhadas = lerPalavras(corpo.words);
  const alinhamento = palavrasAlinhadas ? null : lerAlinhamento(corpo.alignment);

  let palavras: Palavra[];

  if (palavrasAlinhadas) {
    palavras = palavrasDoAlinhamentoForcado(palavrasAlinhadas);
  } else if (alinhamento) {
    palavras = palavrasDoAlinhamento(alinhamento);
  } else {
    return NextResponse.json(
      {
        error:
          "mande words[] do /v1/forced-alignment (cada item com text e start em segundos) " +
          "ou alignment do TTS with-timestamps",
      },
      { status: 400 },
    );
  }

  if (palavras.length === 0) {
    return NextResponse.json({ error: "o alinhamento veio sem palavras" }, { status: 400 });
  }

  /*
   * Solta o trabalho e responde. O `void` é deliberado — renderizarMotion
   * trata os próprios erros e grava o desfecho no banco. Se o container
   * cair no meio, o vídeo fica preso em "renderizando"; é o preço de não
   * ter fila de verdade, e cabe revisar quando houver volume.
   */
  void renderizarMotion({ videoId, userId, audioUrl, avatarUrl, palavras });

  return NextResponse.json({ aceito: true, video_id: videoId }, { status: 202 });
}
