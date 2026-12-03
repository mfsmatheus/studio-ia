import "server-only";

import { spawn } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile, readFile, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { optionalEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";

import { gerarComposicao, type Palavra } from "./composicao";
import { cenasDasPalavras } from "./roteiro";

/**
 * Renderiza o formato "Animação explicativa" aqui no servidor.
 *
 * Diferente do b-roll, que o ffmpeg resolve em segundos, isto abre um
 * Chrome e captura quadro a quadro: 30s de vídeo levaram 1m10 numa
 * máquina com GPU e levam vários minutos no servidor, que renderiza por
 * software. Por isso a rota não espera — ela aceita o trabalho, responde
 * e esta função termina sozinha, atualizando o vídeo no banco no fim.
 */

const TEMPO_LIMITE_DOWNLOAD_MS = 120_000;
const TEMPO_LIMITE_RENDER_MS = 15 * 60_000;
const TAMANHO_MAXIMO_BYTES = 300 * 1024 * 1024;
const VALIDADE_URL_SEGUNDOS = 60 * 60 * 24 * 365;

/*
 * O gsap que a composição carrega. Em desenvolvimento ele vem do
 * node_modules; na imagem o Dockerfile copia o arquivo para um caminho
 * fixo e aponta MOTION_GSAP_PATH, porque o build standalone do Next só
 * carrega as dependências que o código importa — e nenhuma linha de
 * TypeScript importa o gsap, ele é lido como arquivo.
 */
const GSAP =
  optionalEnv("MOTION_GSAP_PATH") ??
  join(process.cwd(), "node_modules", "gsap", "dist", "gsap.min.js");

export type PedidoMotion = {
  videoId: string;
  userId: string;
  audioUrl: string;
  /** As palavras com o segundo em que cada uma é falada. */
  palavras: Palavra[];
};

function executar(bin: string, args: string[], opcoes: { cwd?: string; limiteMs?: number } = {}) {
  return new Promise<{ saida: string; erro: string; codigo: number }>((resolve, reject) => {
    const processo = spawn(bin, args, {
      cwd: opcoes.cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
    });

    let saida = "";
    let erro = "";
    let cortado = false;

    const relogio = opcoes.limiteMs
      ? setTimeout(() => {
          cortado = true;
          processo.kill("SIGKILL");
        }, opcoes.limiteMs)
      : null;

    processo.stdout.on("data", (p: Buffer) => {
      saida += p.toString();
    });
    processo.stderr.on("data", (p: Buffer) => {
      erro += p.toString();
    });

    processo.on("error", (causa) => {
      if (relogio) clearTimeout(relogio);
      reject(new Error(`não consegui executar o ${bin} (${causa.message}).`));
    });

    processo.on("close", (codigo) => {
      if (relogio) clearTimeout(relogio);
      if (cortado) {
        reject(new Error(`o ${bin} passou de ${(opcoes.limiteMs ?? 0) / 60_000} minutos`));
        return;
      }
      resolve({ saida, erro, codigo: codigo ?? -1 });
    });
  });
}

async function baixar(url: string, destino: string, rotulo: string) {
  const resposta = await fetch(url, { signal: AbortSignal.timeout(TEMPO_LIMITE_DOWNLOAD_MS) });

  if (!resposta.ok) {
    throw new Error(`não consegui baixar o ${rotulo} (HTTP ${resposta.status})`);
  }

  const conteudo = Buffer.from(await resposta.arrayBuffer());

  if (conteudo.byteLength === 0) throw new Error(`o ${rotulo} veio vazio`);
  if (conteudo.byteLength > TAMANHO_MAXIMO_BYTES) throw new Error(`o ${rotulo} passa de 300 MB`);

  await writeFile(destino, conteudo);
}

/** Duração do áudio. Sem ela não dá para dimensionar o filme. */
async function duracaoEmSegundos(arquivo: string): Promise<number | null> {
  try {
    const { saida, codigo } = await executar("ffprobe", [
      "-v", "error",
      "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1",
      arquivo,
    ]);
    const segundos = Number.parseFloat(saida.trim());
    return codigo === 0 && Number.isFinite(segundos) && segundos > 0 ? segundos : null;
  } catch {
    return null;
  }
}

/** Monta a pasta do projeto HyperFrames e devolve o caminho do MP4. */
async function renderizar(pedido: PedidoMotion, pasta: string): Promise<string> {
  const assets = join(pasta, "assets");
  await mkdir(assets, { recursive: true });

  const audio = join(assets, "narracao.mp3");
  await baixar(pedido.audioUrl, audio, "áudio");

  const duracao = await duracaoEmSegundos(audio);
  if (!duracao) {
    throw new Error("não consegui medir a duração da narração (ffprobe falhou)");
  }

  const cenas = cenasDasPalavras(pedido.palavras, duracao);
  if (cenas.length === 0) {
    throw new Error("o alinhamento da narração veio sem palavras");
  }

  await copyFile(GSAP, join(assets, "gsap.min.js"));

  await writeFile(
    join(pasta, "index.html"),
    gerarComposicao({ cenas, duracao, audio: "narracao.mp3" }),
    "utf8",
  );
  await writeFile(
    join(pasta, "hyperframes.json"),
    JSON.stringify({
      paths: { blocks: "compositions", components: "compositions/components", assets: "assets" },
      media: { autoProxy: true },
    }),
    "utf8",
  );
  await writeFile(
    join(pasta, "meta.json"),
    JSON.stringify({ id: `motion-${pedido.videoId}`, name: "Animação explicativa" }),
    "utf8",
  );

  const saida = join(pasta, "final.mp4");

  /*
   * `--no-browser-gpu`: o servidor não tem GPU e a sondagem automática só
   * gasta tempo antes de cair no renderizador por software.
   *
   * O CLI espera a vez quando outro render está rodando (é o padrão), o
   * que serve de fila: dois Chromes capturando ao mesmo tempo brigam por
   * CPU com o site.
   */
  const { erro, codigo } = await executar(
    "hyperframes",
    ["render", "--quality", "looks", "--no-browser-gpu", "--quiet", "--output", saida],
    { cwd: pasta, limiteMs: TEMPO_LIMITE_RENDER_MS },
  );

  if (codigo !== 0) {
    throw new Error(erro.trim().slice(-600) || `hyperframes saiu com código ${codigo}`);
  }

  return saida;
}

/**
 * Faz o trabalho todo e deixa o vídeo pronto (ou devolvido) no banco.
 * Não lança: quem chama já respondeu ao n8n e não tem como tratar nada.
 */
export async function renderizarMotion(pedido: PedidoMotion): Promise<void> {
  const supabase = createAdminClient();
  const pasta = await mkdtemp(join(tmpdir(), "motion-"));

  try {
    const saida = await renderizar(pedido, pasta);
    const mp4 = await readFile(saida);
    const caminho = `${pedido.userId}/motion-${pedido.videoId}.mp4`;

    const { error: erroUpload } = await supabase.storage
      .from("avatars")
      .upload(caminho, mp4, { contentType: "video/mp4", upsert: true });

    if (erroUpload) throw new Error(`falha ao guardar o vídeo: ${erroUpload.message}`);

    const { data: assinada, error: erroAssinatura } = await supabase.storage
      .from("avatars")
      .createSignedUrl(caminho, VALIDADE_URL_SEGUNDOS);

    if (erroAssinatura || !assinada) {
      throw new Error(`falha ao liberar o vídeo: ${erroAssinatura?.message}`);
    }

    await supabase
      .from("videos")
      .update({ status: "completed", final_video_url: assinada.signedUrl, error_message: null })
      .eq("id", pedido.videoId);
  } catch (causa) {
    const motivo = causa instanceof Error ? causa.message : "erro desconhecido";

    /*
     * fail_video_job, não um update direto: ela devolve o crédito além de
     * marcar o vídeo. Um render que falhou não pode custar ao usuário.
     */
    await supabase
      .rpc("fail_video_job", { p_video_id: pedido.videoId, p_reason: motivo })
      .then(() => undefined, () => undefined);
  } finally {
    await rm(pasta, { recursive: true, force: true }).catch(() => {});
  }
}
