import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { NextResponse, type NextRequest } from "next/server";

import { optionalEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * POST /api/render/merge
 *
 * Junta um clipe de vídeo (sem som) com a narração e devolve o MP4 final.
 * Roda ffmpeg aqui no container, de graça — substitui o
 * `fal-ai/ffmpeg-api/merge-audio-video`, que é pago.
 *
 * Header: x-webhook-secret (mesmo N8N_CALLBACK_SECRET dos outros callbacks)
 * Body:   { video_id, user_id, clip_url, audio_url }
 * Resposta: { video_url }
 *
 * O clipe também é recortado para 9:16. O acervo do Pixabay é quase todo
 * horizontal e a busca de vídeos dele não tem filtro de orientação — então o
 * enquadramento vertical é resolvido aqui, não na escolha do clipe.
 */

const TEMPO_LIMITE_DOWNLOAD_MS = 120_000;
const TAMANHO_MAXIMO_BYTES = 300 * 1024 * 1024;
const VALIDADE_URL_SEGUNDOS = 60 * 60 * 24 * 365;

async function baixar(url: string, destino: string, rotulo: string) {
  const resposta = await fetch(url, {
    signal: AbortSignal.timeout(TEMPO_LIMITE_DOWNLOAD_MS),
  });

  if (!resposta.ok) {
    throw new Error(`não consegui baixar o ${rotulo} (HTTP ${resposta.status})`);
  }

  const conteudo = Buffer.from(await resposta.arrayBuffer());

  if (conteudo.byteLength > TAMANHO_MAXIMO_BYTES) {
    throw new Error(`o ${rotulo} passa de 300 MB`);
  }
  if (conteudo.byteLength === 0) {
    throw new Error(`o ${rotulo} veio vazio`);
  }

  await writeFile(destino, conteudo);
}

function rodarFfmpeg(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const processo = spawn("ffmpeg", args, { stdio: ["ignore", "ignore", "pipe"] });

    let saidaDeErro = "";
    processo.stderr.on("data", (pedaco: Buffer) => {
      saidaDeErro += pedaco.toString();
    });

    processo.on("error", (causa) => {
      reject(
        new Error(
          `não consegui executar o ffmpeg (${causa.message}). Ele está instalado na imagem?`,
        ),
      );
    });

    processo.on("close", (codigo) => {
      if (codigo === 0) return resolve();
      // O stderr do ffmpeg é longo; o final é onde fica o motivo.
      reject(new Error(saidaDeErro.trim().slice(-600) || `ffmpeg saiu com código ${codigo}`));
    });
  });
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
  const clipUrl = typeof corpo.clip_url === "string" ? corpo.clip_url : null;
  const audioUrl = typeof corpo.audio_url === "string" ? corpo.audio_url : null;

  if (!videoId || !userId || !clipUrl || !audioUrl) {
    return NextResponse.json(
      { error: "video_id, user_id, clip_url e audio_url são obrigatórios" },
      { status: 400 },
    );
  }

  const pasta = await mkdtemp(join(tmpdir(), "merge-"));
  const entradaVideo = join(pasta, "cena.mp4");
  const entradaAudio = join(pasta, "narracao.mp3");
  const saida = join(pasta, "final.mp4");

  try {
    await Promise.all([
      baixar(clipUrl, entradaVideo, "clipe"),
      baixar(audioUrl, entradaAudio, "áudio"),
    ]);

    await rodarFfmpeg([
      "-y",
      "-i", entradaVideo,
      "-i", entradaAudio,
      "-map", "0:v:0",
      "-map", "1:a:0",
      /*
       * Recorte para 9:16 em 720x1280. `increase` amplia até cobrir os dois
       * lados e o `crop` tira o excesso pelo centro — funciona tanto para
       * clipe horizontal quanto vertical, sem deixar faixa preta.
       */
      "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "23",
      // Sem isto, alguns players de celular não abrem o arquivo.
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "192k",
      // Termina junto com o mais curto. Como o clipe é escolhido com duração
      // maior que a narração, na prática termina com a narração.
      "-shortest",
      // Move o índice para o começo do arquivo: o player começa sem baixar tudo.
      "-movflags", "+faststart",
      saida,
    ]);

    const final = await readFile(saida);
    const caminho = `${userId}/broll-${videoId}.mp4`;

    const supabase = createAdminClient();

    const { error: erroUpload } = await supabase.storage
      .from("avatars")
      .upload(caminho, final, { contentType: "video/mp4", upsert: true });

    if (erroUpload) {
      return NextResponse.json(
        { error: `falha ao guardar o vídeo: ${erroUpload.message}` },
        { status: 500 },
      );
    }

    const { data: assinada, error: erroAssinatura } = await supabase.storage
      .from("avatars")
      .createSignedUrl(caminho, VALIDADE_URL_SEGUNDOS);

    if (erroAssinatura || !assinada) {
      return NextResponse.json(
        { error: `falha ao liberar o vídeo: ${erroAssinatura?.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json({
      video_url: assinada.signedUrl,
      bytes: final.byteLength,
    });
  } catch (causa) {
    const motivo = causa instanceof Error ? causa.message : "erro desconhecido";
    return NextResponse.json({ error: motivo }, { status: 500 });
  } finally {
    await rm(pasta, { recursive: true, force: true }).catch(() => {});
  }
}
