import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { NextResponse, type NextRequest } from "next/server";

import {
  clipesDasCenas,
  type ChavesDoAcervo,
  type ClipeEscolhido,
} from "@/lib/broll/acervo";
import { ehVocabulario, type VocabularioId } from "@/lib/broll/vocabulario";
import { optionalEnv } from "@/lib/env";
import type { Cena } from "@/lib/motion/composicao";
import { cenasDasPalavras, palavrasDoAlinhamentoForcado } from "@/lib/motion/roteiro";
import { ESPERA_CURTA, guardarVideo } from "@/lib/supabase/guardar-video";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * POST /api/render/merge
 *
 * Monta o vídeo de cenas reais: clipes do Pixabay cortados no ritmo da
 * narração, com a voz clonada por cima. Roda ffmpeg aqui no container, de
 * graça — substitui o `fal-ai/ffmpeg-api/merge-audio-video`, que é pago.
 *
 * Header: x-webhook-secret (mesmo N8N_CALLBACK_SECRET dos outros callbacks)
 * Body:   { video_id, user_id, audio_url, words[], vocabulario? }
 * Resposta: { video_url }
 *
 * `words[]` é o mesmo do /v1/forced-alignment que o ramo do motion já usa.
 * É dele que saem as cenas, e é por isso que o corte cai onde a frase
 * respira em vez de num múltiplo de N segundos.
 *
 * ── Forma antiga, ainda aceita ──────────────────────────────────────────
 * Body: { video_id, user_id, clip_url, audio_url } — UM clipe em loop para
 * o vídeo inteiro. Continua funcionando para o n8n não precisar virar a
 * chave no mesmo minuto do deploy, mas é o que a mudança veio desfazer:
 * medido num reel de 22s, o quadro não mudava nenhuma vez.
 */

const TEMPO_LIMITE_DOWNLOAD_MS = 120_000;
const TAMANHO_MAXIMO_BYTES = 300 * 1024 * 1024;

/**
 * Teto de clipes por vídeo. Não é limite técnico: é o tempo de parede
 * desta rota, que responde SÍNCRONA com o n8n pendurado no HTTP. Cada
 * clipe é um download e um trecho a codificar.
 */
const MAXIMO_CLIPES = 10;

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

function executar(bin: string, args: string[]) {
  return new Promise<{ saida: string; erro: string; codigo: number }>((resolve, reject) => {
    const processo = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] });

    let saida = "";
    let erro = "";
    processo.stdout.on("data", (pedaco: Buffer) => {
      saida += pedaco.toString();
    });
    processo.stderr.on("data", (pedaco: Buffer) => {
      erro += pedaco.toString();
    });

    processo.on("error", (causa) => {
      reject(
        new Error(`não consegui executar o ${bin} (${causa.message}). Ele está instalado na imagem?`),
      );
    });

    processo.on("close", (codigo) => resolve({ saida, erro, codigo: codigo ?? -1 }));
  });
}

async function rodarFfmpeg(args: string[]) {
  const { erro, codigo } = await executar("ffmpeg", args);
  // O stderr do ffmpeg é longo; o final é onde fica o motivo.
  if (codigo !== 0) {
    throw new Error(erro.trim().slice(-600) || `ffmpeg saiu com código ${codigo}`);
  }
}

/**
 * Duração do arquivo em segundos, ou null se o ffprobe não souber dizer.
 *
 * Serve para cortar o vídeo exatamente onde a narração termina. O `-shortest`
 * sozinho erra para mais — num teste com áudio de 20s ele entregou 21,36s, o
 * que deixaria mais de um segundo de imagem muda no fim do reel.
 */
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
    // ffprobe ausente não é motivo para derrubar o render: cai no -shortest.
    return null;
  }
}

/** `words` do /v1/forced-alignment: [{ text, start }]. */
function lerPalavras(valor: unknown) {
  if (!Array.isArray(valor) || valor.length === 0) return null;

  const palavras: { text: string; start: number }[] = [];

  for (const item of valor) {
    if (!item || typeof item !== "object") return null;
    const bruto = item as Record<string, unknown>;
    if (typeof bruto.text !== "string") return null;
    if (typeof bruto.start !== "number" || !Number.isFinite(bruto.start)) return null;
    palavras.push({ text: bruto.text, start: bruto.start });
  }

  return palavras;
}

/*
 * O recorte para 9:16 em 720x1280. `increase` amplia até cobrir os dois
 * lados e o `crop` tira o excesso pelo centro, sem deixar faixa preta.
 *
 * **Quanto custa depende do que chega, e essa é a razão do Pexels.** Um
 * 1920x1080 vira 2276x1280 na escala e o crop guarda 720 dessas colunas:
 * 32%, dois terços do quadro fora. Um 1080x1920 vira 720x1280 exatos e o
 * crop não tira uma coluna. Mesmo filtro, custo zero — por isso o
 * conserto do enquadramento foi mudar a fonte, e não ficar inventando
 * recorte mais esperto aqui.
 *
 * O filtro fica porque o Pixabay segue atrás, e porque "em pé" nem sempre
 * é 9:16: um 1080x1350 ainda perde 30%.
 *
 * `fps` e `setsar` não são enfeite: o concat exige que todos os trechos
 * cheguem com a mesma taxa e o mesmo pixel aspect, e clipe de banco vem
 * em 24, 25, 30 e 60.
 */
const RECORTE = "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30,setsar=1";

const SAIDA = [
  "-c:v", "libx264",
  "-preset", "veryfast",
  "-crf", "23",
  // Sem isto, alguns players de celular não abrem o arquivo.
  "-pix_fmt", "yuv420p",
  "-c:a", "aac",
  "-b:a", "192k",
  // Move o índice para o começo do arquivo: o player começa sem baixar tudo.
  "-movflags", "+faststart",
];

/**
 * O ffmpeg de VÁRIOS clipes: cada cena vira um trecho do tamanho dela, e
 * os trechos são concatenados.
 *
 * `-stream_loop -1` por entrada, e não uma vez só: clipe de banco quase
 * nunca cobre os segundos da cena, e sem o loop o trecho acabaria antes e
 * o concat emendaria errado. O `trim` é quem termina o fluxo infinito.
 */
async function montarCortes(
  arquivos: string[],
  cenas: Cena[],
  audio: string,
  saida: string,
  duracaoNarracao: number | null,
) {
  const entradas: string[] = [];
  const filtros: string[] = [];

  arquivos.forEach((arquivo, i) => {
    entradas.push("-stream_loop", "-1", "-i", arquivo);
    const segundos = Math.max(0.3, cenas[i].fim - cenas[i].inicio);
    filtros.push(
      `[${i}:v]trim=duration=${segundos.toFixed(3)},setpts=PTS-STARTPTS,${RECORTE}[v${i}]`,
    );
  });

  const rotulos = arquivos.map((_, i) => `[v${i}]`).join("");
  filtros.push(`${rotulos}concat=n=${arquivos.length}:v=1:a=0[saida]`);

  await rodarFfmpeg([
    "-y",
    ...entradas,
    "-i", audio,
    "-filter_complex", filtros.join(";"),
    "-map", "[saida]",
    "-map", `${arquivos.length}:a:0`,
    /*
     * Fim exato na narração. A soma das cenas já dá a narração, mas
     * arredondamento de quadro sobra alguns milissegundos.
     */
    ...(duracaoNarracao ? ["-t", duracaoNarracao.toFixed(3)] : ["-shortest"]),
    ...SAIDA,
    saida,
  ]);
}

/** O caminho antigo: um clipe só, em loop, para o vídeo inteiro. */
async function montarLoopUnico(
  clipe: string,
  audio: string,
  saida: string,
  duracaoNarracao: number | null,
) {
  await rodarFfmpeg([
    "-y",
    "-stream_loop", "-1",
    "-i", clipe,
    "-i", audio,
    "-map", "0:v:0",
    "-map", "1:a:0",
    ...(duracaoNarracao ? ["-t", duracaoNarracao.toFixed(3)] : ["-shortest"]),
    "-vf", RECORTE,
    ...SAIDA,
    saida,
  ]);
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
  const clipUrl = typeof corpo.clip_url === "string" ? corpo.clip_url : null;
  /*
   * O vocabulário visual que a pessoa escolheu na criação. Ausente — n8n
   * antigo, ou vídeo criado antes da pergunta existir — cai no padrão,
   * que é escritório. Nunca derruba o render por causa disto.
   */
  const vocabulario: VocabularioId | null = ehVocabulario(corpo.vocabulario)
    ? corpo.vocabulario
    : null;
  const palavrasCruas = lerPalavras(corpo.words);

  if (!videoId || !userId || !audioUrl) {
    return NextResponse.json(
      { error: "video_id, user_id e audio_url são obrigatórios" },
      { status: 400 },
    );
  }
  if (!palavrasCruas && !clipUrl) {
    return NextResponse.json(
      { error: "mande words[] do /v1/forced-alignment, ou clip_url (forma antiga)" },
      { status: 400 },
    );
  }

  /*
   * Duas fontes, e basta UMA para o b-roll sair. O Pexels é o que entrega
   * clipe filmado em pé, que atravessa o render sem perder largura; o
   * Pixabay é o único com tag, que é onde os filtros enxergam. Faltando
   * os dois é que não há o que buscar.
   */
  const chaves: ChavesDoAcervo = {
    pixabay: optionalEnv("PIXABAY_API_KEY"),
    pexels: optionalEnv("PEXELS_API_KEY"),
  };
  const temAcervo = Boolean(chaves.pixabay || chaves.pexels);

  if (palavrasCruas && !temAcervo) {
    return NextResponse.json(
      { error: "Nenhuma chave de acervo (PEXELS_API_KEY ou PIXABAY_API_KEY) no servidor." },
      { status: 503 },
    );
  }

  const pasta = await mkdtemp(join(tmpdir(), "merge-"));
  const entradaAudio = join(pasta, "narracao.mp3");
  const saida = join(pasta, "final.mp4");

  try {
    await baixar(audioUrl, entradaAudio, "áudio");
    const duracaoNarracao = await duracaoEmSegundos(entradaAudio);

    let creditos: ClipeEscolhido[] = [];

    if (palavrasCruas && temAcervo) {
      if (!duracaoNarracao) {
        throw new Error("não consegui medir a duração da narração (ffprobe falhou)");
      }

      const palavras = palavrasDoAlinhamentoForcado(palavrasCruas);
      let cenas = cenasDasPalavras(palavras, duracaoNarracao);

      if (cenas.length === 0) {
        throw new Error("o alinhamento não rendeu nenhuma cena");
      }

      /*
       * Acima do teto, as cenas do fim são agrupadas na última em vez de
       * descartadas: descartar cortaria a narração, e o vídeo terminaria
       * antes da fala.
       */
      if (cenas.length > MAXIMO_CLIPES) {
        const mantidas = cenas.slice(0, MAXIMO_CLIPES - 1);
        const resto = cenas.slice(MAXIMO_CLIPES - 1);
        cenas = [
          ...mantidas,
          {
            palavras: resto.flatMap((c) => c.palavras),
            inicio: resto[0].inicio,
            fim: resto[resto.length - 1].fim,
          },
        ];
      }

      const escolhidos = await clipesDasCenas(chaves, cenas, vocabulario);

      /*
       * Cena sem clipe próprio herda o da anterior — e, se a primeira é
       * que ficou sem, herda do primeiro que veio. Um corte a menos é
       * melhor que um buraco preto no meio do vídeo.
       */
      const primeiro = escolhidos.find((c) => c !== null) ?? null;
      if (!primeiro) {
        throw new Error(
          "o Pixabay não devolveu nenhum vídeo para os termos deste roteiro",
        );
      }

      let anterior: ClipeEscolhido = primeiro;
      creditos = escolhidos.map((c) => {
        if (c) anterior = c;
        return anterior;
      });

      /*
       * Baixa cada URL UMA vez, mesmo quando várias cenas a herdaram, e
       * todas em paralelo: em série os seis downloads sozinhos já passavam
       * do tempo que o n8n espera.
       */
      const caminhoPorUrl = new Map<string, string>();
      creditos.forEach((c) => {
        if (!caminhoPorUrl.has(c.url)) {
          caminhoPorUrl.set(c.url, join(pasta, `cena${caminhoPorUrl.size}.mp4`));
        }
      });

      await Promise.all(
        [...caminhoPorUrl.entries()].map(([url, destino], i) =>
          baixar(url, destino, `clipe ${i + 1}`),
        ),
      );

      /*
       * Uma linha no log por render. Cada defeito de b-roll até aqui
       * custou baixar o MP4, achar os cortes e olhar quadro a quadro
       * para descobrir O QUE tinha sido buscado. Isto responde de graça.
       */
      console.log(
        "[broll] " +
          creditos
            .map((c) => `${c.termo}/${c.fonte}${c.emPe ? "" : " (deitado)"}`)
            .join(" | "),
      );

      const arquivos = creditos.map((c) => caminhoPorUrl.get(c.url) as string);
      await montarCortes(arquivos, cenas, entradaAudio, saida, duracaoNarracao);
    } else {
      const entradaVideo = join(pasta, "cena.mp4");
      await baixar(clipUrl as string, entradaVideo, "clipe");
      await montarLoopUnico(entradaVideo, entradaAudio, saida, duracaoNarracao);
    }

    const final = await readFile(saida);
    const caminho = `${userId}/broll-${videoId}.mp4`;

    const supabase = createAdminClient();

    /*
     * Espera curta, não a padrão: aqui o n8n está pendurado no HTTP
     * esperando esta resposta, e os 85 segundos do caminho do motion
     * estourariam o timeout dele.
     */
    const url = await guardarVideo(supabase, caminho, final, ESPERA_CURTA);

    return NextResponse.json({
      video_url: url,
      bytes: final.byteLength,
      cortes: creditos.length,
      emPe: creditos.filter((c) => c.emPe).length,
      /*
       * Para o crédito ao autor, que o app ainda não exibe — e a licença
       * do Pexels EXIGE link visível para o acervo e para quem filmou.
       * Dívida anotada, não escolha.
       */
      creditos: creditos.map((c) => ({
        termo: c.termo,
        fonte: c.fonte,
        emPe: c.emPe,
        autor: c.autor,
        pagina: c.pagina,
      })),
    });
  } catch (causa) {
    const motivo = causa instanceof Error ? causa.message : "erro desconhecido";
    return NextResponse.json({ error: motivo }, { status: 500 });
  } finally {
    await rm(pasta, { recursive: true, force: true }).catch(() => {});
  }
}
