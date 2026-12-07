import "server-only";

import type { Candidato } from "@/lib/broll/acervo";

/**
 * Busca no Pixabay.
 *
 * Foi o primeiro acervo e deixou de ser o principal quando o Pexels
 * entrou, por uma razão só: a API daqui não tem filtro de orientação, e
 * quase tudo vem deitado. Encaixar 16:9 em 9:16 pelo centro descarta 68%
 * da largura.
 *
 * Continua valendo por uma razão igualmente concreta: **é a única fonte
 * que devolve tags**. Os filtros que descartam desenho 3D e botão do
 * YouTube, e o que rebaixa placa de fundo, só têm o que ler aqui. Quem
 * usa isso é `acervo.ts`.
 *
 * Este arquivo é transporte e mais nada: pedir, ler, devolver candidato.
 * O que se busca é decidido em `vocabulario.ts`.
 */

const TEMPO_LIMITE_MS = 15_000;

/**
 * Quantos resultados do topo entram no sorteio.
 *
 * Vem do node do n8n que isto substituiu, com o motivo preservado: a
 * ordem que o Pixabay devolve JÁ é a relevância, e reordenar os 50 por
 * duração jogava essa ordem fora — o filtro ficava vazio e caía no "mais
 * longo de todos", que no acervo é sempre drone de obra ou paisagem.
 */
const CANDIDATOS = 8;

type Hit = {
  id: number;
  duration: number;
  /** Separadas por vírgula. É por aqui que se reconhece a placa de fundo. */
  tags?: string;
  user?: string;
  pageURL?: string;
  videos?: Record<string, { url?: string; width?: number; height?: number }>;
};

/*
 * O Pixabay pede que quem usa a API guarde a resposta por 24h em vez de
 * repetir a mesma busca. Um Map no processo não sobrevive a um deploy,
 * mas cobre o caso que importa: com o vocabulário fechado, o mesmo
 * conceito reaparece em várias cenas do mesmo roteiro de propósito.
 */
const VALIDADE_CACHE_MS = 24 * 60 * 60 * 1000;
const cache = new Map<string, { quando: number; hits: Hit[] }>();

/**
 * A melhor rendição utilizável, e as medidas dela.
 *
 * `large` costuma ser 4K: download lento e sem ganho nenhum depois do
 * encaixe em 720x1280. As medidas importam porque é por elas que
 * `acervo.ts` descobre o que por acaso está em pé.
 */
function arquivoDo(hit: Hit) {
  const rend = hit.videos ?? {};
  for (const nome of ["medium", "small", "large", "tiny"] as const) {
    const r = rend[nome];
    if (r?.url) return r;
  }
  return null;
}

export async function candidatosDoPixabay(
  chave: string,
  termo: string,
): Promise<Candidato[]> {
  const guardado = cache.get(termo);
  const hits = await (async () => {
    if (guardado && Date.now() - guardado.quando < VALIDADE_CACHE_MS) {
      return guardado.hits;
    }

    const url =
      `https://pixabay.com/api/videos/?key=${encodeURIComponent(chave)}` +
      `&q=${encodeURIComponent(termo.slice(0, 100))}` +
      `&lang=en&video_type=film&safesearch=true&order=popular&per_page=50`;

    // Busca que falha não derruba o vídeo: a cena fica sem clipe próprio
    // e herda o da anterior. Melhor um corte a menos que nenhum vídeo.
    const resposta = await fetch(url, {
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    }).catch(() => null);

    if (!resposta?.ok) return [];

    const corpo = (await resposta.json()) as { hits?: Hit[] };
    const achados = Array.isArray(corpo.hits) ? corpo.hits : [];
    cache.set(termo, { quando: Date.now(), hits: achados });
    return achados;
  })();

  const candidatos: Candidato[] = [];
  for (const hit of hits.slice(0, CANDIDATOS)) {
    const arquivo = arquivoDo(hit);
    if (!arquivo?.url) continue;

    candidatos.push({
      fonte: "pixabay",
      id: String(hit.id),
      url: arquivo.url,
      duracao: Number(hit.duration) || 0,
      largura: arquivo.width ?? 0,
      altura: arquivo.height ?? 0,
      tags: hit.tags ?? "",
      autor: hit.user ?? null,
      pagina: hit.pageURL ?? null,
    });
  }
  return candidatos;
}
