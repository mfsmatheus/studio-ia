import "server-only";

import type { Candidato } from "@/lib/broll/acervo";

/**
 * Busca no Pexels, e por que ele entrou depois do Pixabay.
 *
 * O problema não era mais QUAL clipe — isso o vocabulário resolveu. Era o
 * enquadramento. Todo clipe do Pixabay vem deitado, e encaixar 16:9 em
 * 9:16 pelo centro descarta **68% da largura**: de um 1920x1080 sobram
 * 720 de 2276 colunas. Não é perda de qualidade, é perda de composição —
 * o assunto que o autor pôs em quadro sai de quadro. Era por isso que
 * antebraço enchia a tela e gente virava torso sem cabeça.
 *
 * A API do Pexels aceita `orientation=portrait`. Material já filmado em
 * pé não precisa de corte nenhum: 1080x1920 vira 720x1280 na escala e o
 * `crop` não tira uma coluna. É o conserto pela raiz, e não um corte
 * mais esperto.
 *
 * ## O que se perde vindo para cá
 *
 * O Pexels **não devolve tags de vídeo** — o campo existe e vem vazio.
 * Então o filtro que descarta desenho 3D e botão do YouTube, e o que
 * rebaixa placa de fundo, não têm o que ler aqui. É um filtro cego de um
 * lado. Aceitável porque o acervo do Pexels é mais curado e porque o
 * Pixabay continua atrás, com os filtros dele funcionando; mas é uma
 * perda real e não dá para fingir o contrário.
 *
 * ## Obrigação da licença
 *
 * A API exige crédito visível: link para o Pexels e, quando der, para o
 * autor do clipe. O `Candidato` carrega `autor` e `pagina` para isso.
 * **O app ainda não exibe nenhum dos dois** — é dívida, não escolha, e
 * está anotada.
 */

const TEMPO_LIMITE_MS = 15_000;

/**
 * Quantos candidatos pedir por conceito.
 *
 * Menos que os 50 do Pixabay de propósito: aqui o filtro por tag não
 * funciona, então pedir fundo de lista não ajuda — o que vier lá do fim
 * não tem como ser avaliado. Fica no topo, que é onde a relevância está.
 */
const POR_BUSCA = 15;

type ArquivoPexels = {
  quality?: string;
  file_type?: string;
  width?: number;
  height?: number;
  link?: string;
};

type VideoPexels = {
  id: number;
  width?: number;
  height?: number;
  duration?: number;
  url?: string;
  user?: { name?: string; url?: string };
  video_files?: ArquivoPexels[];
};

const VALIDADE_CACHE_MS = 24 * 60 * 60 * 1000;
const cache = new Map<string, { quando: number; videos: VideoPexels[] }>();

/**
 * A rendição mais próxima do que o render precisa.
 *
 * O alvo é 720x1280. Pegar o 4K custa download e não melhora nada depois
 * da escala, e pegar o 240p entrega borrão. Então: a MENOR que ainda
 * cobre o alvo; não havendo nenhuma, a maior que existir.
 */
function arquivoDo(video: VideoPexels): ArquivoPexels | null {
  const mp4 = (video.video_files ?? []).filter(
    (a) => a.link && (a.file_type ?? "video/mp4").includes("mp4"),
  );
  if (mp4.length === 0) return null;

  const area = (a: ArquivoPexels) => (a.width ?? 0) * (a.height ?? 0);
  const cobrem = mp4
    .filter((a) => (a.width ?? 0) >= 720 && (a.height ?? 0) >= 1280)
    .sort((x, y) => area(x) - area(y));

  return cobrem[0] ?? mp4.sort((x, y) => area(y) - area(x))[0];
}

export async function candidatosDoPexels(
  chave: string,
  termo: string,
): Promise<Candidato[]> {
  const guardado = cache.get(termo);
  const videos = await (async () => {
    if (guardado && Date.now() - guardado.quando < VALIDADE_CACHE_MS) {
      return guardado.videos;
    }

    const url =
      "https://api.pexels.com/v1/videos/search" +
      `?query=${encodeURIComponent(termo.slice(0, 100))}` +
      `&orientation=portrait&per_page=${POR_BUSCA}`;

    // Busca que falha não derruba o vídeo: quem chama cai no Pixabay, e
    // não havendo lá também, a cena herda o clipe da anterior.
    const resposta = await fetch(url, {
      headers: { Authorization: chave },
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    }).catch(() => null);

    if (!resposta?.ok) return [];

    const corpo = (await resposta.json()) as { videos?: VideoPexels[] };
    const achados = Array.isArray(corpo.videos) ? corpo.videos : [];
    cache.set(termo, { quando: Date.now(), videos: achados });
    return achados;
  })();

  const candidatos: Candidato[] = [];
  for (const video of videos) {
    const arquivo = arquivoDo(video);
    if (!arquivo?.link) continue;

    candidatos.push({
      fonte: "pexels",
      id: String(video.id),
      url: arquivo.link,
      duracao: Number(video.duration) || 0,
      largura: arquivo.width ?? video.width ?? 0,
      altura: arquivo.height ?? video.height ?? 0,
      // Vazio sempre: o Pexels não devolve tag de vídeo.
      tags: "",
      autor: video.user?.name ?? null,
      pagina: video.url ?? null,
    });
  }
  return candidatos;
}
