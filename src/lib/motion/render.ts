import "server-only";

import { spawn } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile, readFile, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { optionalEnv } from "@/lib/env";
import { FalhaVisivel, guardarVideo } from "@/lib/supabase/guardar-video";
import { createAdminClient } from "@/lib/supabase/server";

import { gerarComposicao, type Palavra } from "./composicao";
import { cenarioPorId, type CenarioId } from "./cenarios";
import type { LookId } from "./looks";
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
/*
 * Teto do render, e ele precisa caber a ESPERA NA FILA junto.
 *
 * Medido em produção: o servidor gasta uns 13 segundos por segundo de
 * vídeo. Com o roteiro limitado a 400 caracteres, o vídeo mais longo dá
 * uns 30 segundos, ou seja uns 6 minutos de render. Sozinho sobra muita
 * margem.
 *
 * Só que o CLI enfileira: dois Chromes capturando ao mesmo tempo brigam
 * por CPU com o site, então o segundo pedido espera o primeiro acabar —
 * e essa espera corre dentro deste mesmo cronômetro, porque o processo
 * já foi iniciado. Com 15 minutos, três pedidos simultâneos matavam o
 * terceiro. Trinta cobrem cinco na fila, que é folga suficiente para o
 * volume que isto tem hoje.
 *
 * Quando passar disso, o conserto não é aumentar o número: é fila de
 * verdade, com o trabalho esperando fora do processo de render.
 */
const TEMPO_LIMITE_RENDER_MS = 30 * 60_000;
const TAMANHO_MAXIMO_BYTES = 300 * 1024 * 1024;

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
  /*
   * MP4 do avatar falando, quando o formato é o palco. Vem do mesmo
   * HeyGen do clone, gerado a partir da MESMA narração da ElevenLabs
   * que produziu os tempos das palavras — é isso que mantém a caixa do
   * karaokê em cima da boca. Se o n8n mandar um avatar gerado de outro
   * áudio, a legenda desencontra e não há conserto deste lado.
   */
  avatarUrl?: string | null;
  /** As palavras com o segundo em que cada uma é falada. */
  palavras: Palavra[];
  /*
   * Paleta e textura do vídeo. Não vem na requisição: é lido do banco por
   * videoId logo antes do render. O n8n chama esta rota sem saber que o
   * look existe, e continua assim — a escolha é feita no app, na criação.
   */
  look?: LookId | null;
  cenario?: CenarioId | null;
  /*
   * A etiqueta em maiúsculas acima da frase. Vem do título do vídeo, que
   * é o tema digitado na criação — nada novo é pedido ao usuário.
   */
  etiqueta?: string | null;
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

/*
 * Onde a fala realmente acaba, em segundos.
 *
 * A ElevenLabs devolve o MP3 com um rabo de silêncio — medido num vídeo
 * de produção, 2,06s num arquivo de 28,5s. Como o filme é dimensionado
 * pela duração do áudio, esses dois segundos viram tela parada no fim do
 * reel, que é o pior lugar possível para o vídeo arrastar: é onde a
 * pessoa decide se passa o dedo.
 *
 * Devolve null quando não dá para confiar na medição — aí o áudio fica
 * como veio, que é o comportamento de antes.
 */
async function fimDaFala(arquivo: string, duracao: number): Promise<number | null> {
  try {
    // O silencedetect escreve no stderr, não no stdout.
    const { erro } = await executar("ffmpeg", [
      "-hide_banner", "-nostats",
      "-i", arquivo,
      "-af", "silencedetect=noise=-45dB:d=0.35",
      "-f", "null", "-",
    ]);

    const inicios = [...erro.matchAll(/silence_start:\s*([\d.]+)/g)].map((m) =>
      Number.parseFloat(m[1]),
    );
    const ultimo = inicios.at(-1);

    if (ultimo === undefined || !Number.isFinite(ultimo)) return null;

    /*
     * Só corta se o silêncio final for grande o bastante para incomodar.
     * E deixa 0,15s de rabo: o silencedetect marca o começo do silêncio,
     * e cortar exatamente ali come o fim da última palavra.
     */
    const sobra = duracao - ultimo;
    if (sobra < 0.6) return null;

    return Math.min(ultimo + 0.15, duracao);
  } catch {
    return null;
  }
}

/*
 * Encaixa os tempos das palavras no áudio que de fato existe.
 *
 * O alinhamento forçado da ElevenLabs às vezes devolve as últimas
 * palavras DEPOIS do fim da fala. Medido num vídeo de produção: a voz
 * acabava em 21,8s e a última palavra vinha marcada em 24,1s. Como nada
 * no caminho conferia isso, o estrago se espalhava:
 *
 *  - o filme era dimensionado por `última palavra + a sobra de leitura`,
 *    e terminava em 26,7s — quase 5 segundos de silêncio digital depois
 *    da narração;
 *  - a última frase ficava curta demais e a regra da cena órfã a juntava
 *    com a anterior, virando um bloco de cinco linhas que engolia a
 *    chamada e desenhava o motivo da frase errada;
 *  - as palavras continuavam acendendo na tela com a voz já em silêncio.
 *
 * O PRIMEIRO CONSERTO ENCOLHIA TUDO NA MESMA PROPORÇÃO, E ESTAVA ERRADO.
 *
 * Medido no vídeo 27da0b24 (22/12): última palavra em 44,66s, áudio com
 * 41,08s, encolhimento de 8,7%. A legenda saía junto com a voz no começo
 * e ia abrindo distância — por volta dos 18s já estava 1,6s na frente, e
 * aos 30s, 2,6s. No fim a legenda tinha mostrado o roteiro inteiro com a
 * narração ainda falando.
 *
 * O raciocínio que derruba a regra antiga: se o erro da ElevenLabs
 * fosse parelho ao longo de todo o áudio, encolher tudo acertaria e NÃO
 * HAVERIA DERIVA. Houve deriva, logo o começo já estava certo e foi o
 * encolhimento global que o estragou. O erro mora na cauda.
 *
 * A REGRA DE AGORA: achar a última palavra que ainda cabe no áudio,
 * deixar tudo até ela exatamente onde está, e comprimir só o excesso no
 * espaço que sobra. Quem estava certo não é mexido.
 *
 * Duas salvaguardas, porque comprimir cauda tem como dar errado:
 *
 *  - se a cauda recomprimida deixar as palavras mais juntas que
 *    ESPACO_MINIMO, a âncora recua até haver espaço. Sem isso, um
 *    excesso de oito palavras caindo em meio segundo viraria uma rajada
 *    piscando de uma vez, que é pior que a deriva.
 *  - se nem recuando até o início couber, o alinhamento está errado por
 *    inteiro e não só na cauda. Aí encolher tudo volta a ser o menos
 *    pior, e o log diz qual dos dois caminhos rodou.
 */

/** A última palavra ainda precisa de um instante para acender. */
const FOLGA_FINAL = 0.3;

/** Mais juntas que isto, as palavras da cauda viram uma rajada só. */
const ESPACO_MINIMO = 0.15;

function ajustarAoAudio(palavras: Palavra[], duracao: number, videoId: string): Palavra[] {
  const ultima = palavras.at(-1)?.inicio ?? 0;
  const limite = duracao - FOLGA_FINAL;

  if (limite <= 0 || ultima <= limite) return palavras;

  /* A âncora começa na última palavra que ainda cabe... */
  let ancora = -1;
  for (let i = palavras.length - 1; i >= 0; i -= 1) {
    if (palavras[i].inicio <= limite) {
      ancora = i;
      break;
    }
  }

  /* ...e recua enquanto a cauda não tiver espaço para respirar. */
  while (ancora > 0) {
    const quantas = palavras.length - 1 - ancora;
    if (limite - palavras[ancora].inicio >= quantas * ESPACO_MINIMO) break;
    ancora -= 1;
  }

  const tempoAncora = ancora >= 0 ? palavras[ancora].inicio : 0;
  const cauda = ultima - tempoAncora;
  const espaco = limite - tempoAncora;
  const quantas = palavras.length - 1 - ancora;
  const cabe = ancora >= 0 && espaco > 0 && espaco >= quantas * ESPACO_MINIMO;

  if (!cabe) {
    const fator = limite / ultima;
    console.warn(
      `[motion] ${videoId}: alinhamento passa do áudio (última palavra em ${ultima.toFixed(
        2,
      )}s, áudio com ${duracao.toFixed(2)}s) e a cauda não cabe — encolhendo TUDO em ${(
        (1 - fator) * 100
      ).toFixed(1)}%, a legenda vai derivar`,
    );
    return palavras.map((palavra) => ({ ...palavra, inicio: palavra.inicio * fator }));
  }

  const fator = espaco / cauda;

  console.warn(
    `[motion] ${videoId}: alinhamento passa do áudio (última palavra em ${ultima.toFixed(
      2,
    )}s, áudio com ${duracao.toFixed(2)}s) — comprimindo as ${quantas} últimas palavras a partir de ${tempoAncora.toFixed(
      2,
    )}s; as ${ancora + 1} primeiras ficam onde estão`,
  );

  return palavras.map((palavra, i) =>
    i <= ancora
      ? palavra
      : { ...palavra, inicio: tempoAncora + (palavra.inicio - tempoAncora) * fator },
  );
}

/** Monta a pasta do projeto HyperFrames e devolve o caminho do MP4. */
async function renderizar(pedido: PedidoMotion, pasta: string): Promise<string> {
  const assets = join(pasta, "assets");
  await mkdir(assets, { recursive: true });

  const avatarUrl = pedido.avatarUrl?.trim() || null;

  /*
   * No palco o som sai do vídeo do avatar, então nem baixo o MP3: dois
   * elementos tocando a mesma narração sairiam em eco, e o arquivo a
   * mais só ocuparia o disco do contêiner.
   *
   * A duração do filme passa a ser a do VÍDEO. Também não corto o
   * silêncio do fim aqui: cortar o áudio deixaria o vídeo mais longo
   * que o filme, e cortar o vídeo pediria recodificar o que o HeyGen já
   * entregou. Rabo de silêncio com a pessoa em quadro é pausa; sem
   * ninguém em quadro, que era o caso do motion, é tela morta.
   */
  if (avatarUrl) {
    const avatar = join(assets, "avatar.mp4");
    await baixar(avatarUrl, avatar, "vídeo do avatar");

    const duracaoAvatar = await duracaoEmSegundos(avatar);
    if (!duracaoAvatar) {
      throw new Error("não consegui medir a duração do vídeo do avatar (ffprobe falhou)");
    }

    return await montarERenderizar(pedido, pasta, duracaoAvatar, "avatar.mp4");
  }

  const audio = join(assets, "narracao.mp3");
  await baixar(pedido.audioUrl, audio, "áudio");

  let duracao = await duracaoEmSegundos(audio);
  if (!duracao) {
    throw new Error("não consegui medir a duração da narração (ffprobe falhou)");
  }

  /*
   * Corta o silêncio do fim. Os tempos das palavras vêm do alinhamento
   * sobre este mesmo arquivo e são contados do início dele, então cortar
   * só o fim não desloca nada — por isso o corte é aqui e não no começo.
   */
  const fim = await fimDaFala(audio, duracao);
  if (fim !== null) {
    const aparado = join(assets, "narracao-aparada.mp3");
    const { codigo } = await executar("ffmpeg", [
      "-v", "error", "-y",
      "-i", audio,
      "-t", fim.toFixed(3),
      "-c", "copy",
      aparado,
    ]);

    const medido = codigo === 0 ? await duracaoEmSegundos(aparado) : null;

    // Só adota o aparado se ele realmente ficou menor e ainda tem fala.
    if (medido && medido > 1 && medido < duracao) {
      await copyFile(aparado, audio);
      duracao = medido;
    }

    await rm(aparado, { force: true }).catch(() => {});
  }

  return await montarERenderizar(pedido, pasta, duracao, null);
}

/**
 * Daqui para baixo o palco e a animação são o mesmo trabalho: fatiar em
 * cenas, montar o projeto e chamar o CLI. O que muda antes é só de onde
 * sai a duração e se existe um vídeo de avatar para o quadro.
 */
async function montarERenderizar(
  pedido: PedidoMotion,
  pasta: string,
  duracao: number,
  avatar: string | null,
): Promise<string> {
  const assets = join(pasta, "assets");

  const cenas = cenasDasPalavras(ajustarAoAudio(pedido.palavras, duracao, pedido.videoId), duracao);
  if (cenas.length === 0) {
    throw new Error("o alinhamento da narração veio sem palavras");
  }

  await copyFile(GSAP, join(assets, "gsap.min.js"));

  /*
   * Cenário com foto precisa do arquivo dentro do projeto: o CSS aponta
   * para assets/<arquivo> e o Chrome do render não sai buscando nada na
   * rede. As texturas moram em public/ porque é a única pasta do projeto
   * que o Dockerfile copia para a imagem — em src/ elas não chegariam lá.
   */
  const imagem = cenarioPorId(pedido.cenario).imagem;

  if (imagem) {
    await copyFile(
      join(process.cwd(), "public", "fundos", imagem.arquivo),
      join(assets, imagem.arquivo),
    );
  }

  await writeFile(
    join(pasta, "index.html"),
    gerarComposicao({
      cenas,
      duracao,
      audio: "narracao.mp3",
      avatar,
      look: pedido.look,
      cenario: pedido.cenario,
      etiqueta: pedido.etiqueta,
    }),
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
    JSON.stringify({
      id: `motion-${pedido.videoId}`,
      name: avatar ? "Você na tela + animação" : "Animação explicativa",
    }),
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
/*
 * O titulo do video serve para DUAS coisas que nao sao a mesma, e isso
 * vazou para a tela.
 *
 * No painel ele e o nome da linha, e ali um "Video sem titulo" ajuda —
 * e melhor que uma celula em branco. Na TELA do video ele vira a
 * etiqueta em maiusculas no alto, e ali um rotulo generico so queima
 * espaco: o render de 23/12 saiu com "VIDEO" escrito no topo porque o
 * usuario nao deu nome e o fallback subiu junto.
 *
 * Entao o fallback para aqui. Sem nome de verdade nao ha etiqueta, e o
 * desenho fica com o alto do quadro inteiro.
 *
 * A lista bate com o que actions.ts e create_video_job escrevem quando
 * nao ha topico. Se mudar la, muda aqui.
 */
const ROTULOS_VAZIOS = new Set(["video", "video sem titulo"]);

function etiquetaDeVerdade(titulo: string | null | undefined): string | null {
  const limpo = titulo?.trim();
  if (!limpo) return null;
  const chave = limpo
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return ROTULOS_VAZIOS.has(chave) ? null : limpo;
}

export async function renderizarMotion(pedido: PedidoMotion): Promise<void> {
  const supabase = createAdminClient();
  const pasta = await mkdtemp(join(tmpdir(), "motion-"));

  /*
   * O look e o cenário saem da linha do vídeo. Um erro aqui não vale
   * derrubar o render: sem eles o filme sai no padrão, que é melhor do
   * que não sair.
   */
  const { data: linha, error: erroVisual } = await supabase
    .from("videos")
    .select("look, cenario, title")
    .eq("id", pedido.videoId)
    .maybeSingle();

  if (erroVisual) {
    console.warn(
      `[motion] ${pedido.videoId}: não li look/cenário (${erroVisual.message}) — usando o padrão`,
    );
  }

  try {
    const saida = await renderizar(
      {
        ...pedido,
        look: linha?.look ?? null,
        cenario: linha?.cenario ?? null,
        etiqueta: etiquetaDeVerdade(linha?.title),
      },
      pasta,
    );
    const mp4 = await readFile(saida);
    const caminho = `${pedido.userId}/motion-${pedido.videoId}.mp4`;

    const url = await guardarVideo(supabase, caminho, mp4);

    await supabase
      .from("videos")
      .update({ status: "completed", final_video_url: url, error_message: null })
      .eq("id", pedido.videoId);
  } catch (causa) {
    /*
     * O que o usuário lê e o que eu leio são coisas diferentes. `motivo`
     * vai para `error_message`, que aparece no card: só frase escrita
     * para ele. O detalhe técnico — stderr do ffmpeg, corpo de um 5xx da
     * Cloudflare — vai para o log. Antes era tudo a mesma coisa, e um
     * vídeo que falhou no upload mostrou 600 caracteres de JSON da
     * Cloudflare no lugar do filme.
     */
    const tecnico = causa instanceof FalhaVisivel
        ? causa.detalhe
        : causa instanceof Error
          ? causa.message
          : String(causa);
    const motivo =
      causa instanceof FalhaVisivel
        ? causa.message
        : "Não consegui terminar este vídeo. O crédito voltou para o seu saldo — tente de novo.";

    console.error(`[motion] ${pedido.videoId}: render falhou — ${tecnico}`);

    /*
     * fail_video_job_admin, não um update direto: ela devolve o crédito
     * além de marcar o vídeo. Um render que falhou não pode custar ao
     * usuário.
     *
     * E não a fail_video_job original: aquela tira o dono do vídeo de
     * auth.uid(), que é nulo aqui — este código roda com a chave de
     * serviço, sem sessão de usuário. Ela levantava NAO_AUTENTICADO, o
     * erro era engolido logo abaixo, e o crédito nunca voltava.
     */
    try {
      const { error: erroEstorno } = await supabase.rpc("fail_video_job_admin", {
        p_video_id: pedido.videoId,
        p_reason: motivo,
      });

      if (erroEstorno) {
        console.error(
          `[motion] ${pedido.videoId}: render falhou (${motivo}) e o estorno também — ${erroEstorno.message}`,
        );
      }
    } catch (falha) {
      // Não pode lançar: quem chamou já respondeu ao n8n e foi embora.
      console.error(`[motion] ${pedido.videoId}: não consegui registrar a falha`, falha);
    }
  } finally {
    await rm(pasta, { recursive: true, force: true }).catch(() => {});
  }
}
