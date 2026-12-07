import "server-only";

import type { Cena } from "@/lib/motion/composicao";
import {
  conceitoDaFrase,
  conceitosDo,
  type VocabularioId,
} from "@/lib/broll/vocabulario";

/**
 * Busca de clipes no Pixabay, um por cena.
 *
 * O b-roll já foi UM clipe com `-stream_loop -1`: vinte segundos do mesmo
 * vídeo dando a volta, zero cortes. Hoje cada cena do roteiro ganha o seu,
 * e o divisor de cenas do motion (`cenasDasPalavras`) decide onde cortar,
 * então o corte cai onde a frase respira.
 *
 * **O que se busca está em `vocabulario.ts`, e só de lá.** Este arquivo
 * não deriva mais termo de frase nenhuma — essa tentativa foi medida e
 * reprovada, e o porquê está documentado lá. Aqui ficou só o transporte:
 * pedir ao acervo, escolher entre os primeiros, não repetir clipe.
 */

const BUSCA_TEMPO_LIMITE_MS = 15_000;

/**
 * Quantos resultados do topo entram no sorteio. Vem do node do n8n que
 * isto substitui, com o motivo preservado: a ordem que o Pixabay devolve
 * JÁ é a relevância, e reordenar os 50 por duração jogava essa ordem
 * fora — o filtro ficava vazio e caía no "mais longo de todos", que no
 * acervo é sempre drone de obra ou paisagem, sem relação com o tema.
 */
const CANDIDATOS = 8;

/**
 * Marcas de clipe filmado fora de foco de propósito.
 *
 * O acervo vende "placa de fundo": material desfocado para ficar ATRÁS de
 * texto, nunca para ser olhado. Como b-roll de tela cheia vira borrão. No
 * primeiro reel com a busca ancorada, dois dos sete clipes eram isso —
 * 6,9s dos 23,3s, quase um terço do vídeo. Medido pelo detalhe fino como
 * percentual do contraste da cena: a mediana dos clipes nítidos deu 2,2 e
 * o pior desses deu 0,67.
 *
 * Não é preciso baixar para descobrir: o Pixabay devolve as tags junto com
 * cada resultado, e esse material se declara. O clipe que estragou aquele
 * reel está no acervo como "meeting, conference, talk, blur, bokeh".
 *
 * Comparação por trecho, então "blur" pega blurred e blurry, "desfoc" pega
 * desfocado e desfocada. As tags costumam vir em inglês mesmo com lang=pt,
 * mas as duas línguas estão aqui porque isso não é contrato de API.
 */
const MARCAS_DESFOCADAS = [
  "blur", "bokeh", "defocus", "out of focus",
  "desfoc", "fora de foco", "borrad", "borrao", "borrão",
];

/**
 * Descartar é barato: dos 30 primeiros resultados de "negócios", UM só
 * trazia essas marcas. O filtro custa quase nenhum candidato e tira
 * justamente o que não dá para olhar.
 */
export function marcadoComoDesfocado(tags: string): boolean {
  const t = tags.toLowerCase();
  return MARCAS_DESFOCADAS.some((marca) => t.includes(marca));
}

export type ClipeEscolhido = {
  url: string;
  /** Duração do CLIPE, não da cena. Serve para saber se precisa de loop. */
  duracao: number;
  /** O conceito buscado. Útil para entender um render depois do fato. */
  termo: string;
  /** Guardados para o crédito ao autor, que o app ainda não exibe. */
  autor: string | null;
  pagina: string | null;
};

type Hit = {
  id: number;
  duration: number;
  /** Lista separada por vírgula. É por aqui que se reconhece a placa de fundo. */
  tags?: string;
  user?: string;
  pageURL?: string;
  videos?: Record<string, { url?: string; width?: number; height?: number }>;
};

/*
 * O Pixabay pede que quem usa a API guarde a resposta por 24h em vez de
 * repetir a mesma busca. Um Map no processo não sobrevive a um deploy,
 * mas cobre o caso que importa, e agora cobre mais do que antes: com o
 * vocabulário fechado, o mesmo conceito reaparece em várias cenas do
 * mesmo roteiro de propósito.
 */
const VALIDADE_CACHE_MS = 24 * 60 * 60 * 1000;
const cache = new Map<string, { quando: number; hits: Hit[] }>();

async function buscar(chave: string, termo: string): Promise<Hit[]> {
  const guardado = cache.get(termo);
  if (guardado && Date.now() - guardado.quando < VALIDADE_CACHE_MS) {
    return guardado.hits;
  }

  const url =
    `https://pixabay.com/api/videos/?key=${encodeURIComponent(chave)}` +
    `&q=${encodeURIComponent(termo.slice(0, 100))}` +
    `&lang=en&video_type=film&safesearch=true&order=popular&per_page=50`;

  const resposta = await fetch(url, { signal: AbortSignal.timeout(BUSCA_TEMPO_LIMITE_MS) });

  // Busca que falha não derruba o vídeo: a cena fica sem clipe próprio e
  // herda o da cena anterior. Melhor um corte a menos que nenhum vídeo.
  if (!resposta.ok) return [];

  const corpo = (await resposta.json()) as { hits?: Hit[] };
  const hits = Array.isArray(corpo.hits) ? corpo.hits : [];

  cache.set(termo, { quando: Date.now(), hits });
  return hits;
}

/**
 * A melhor rendição utilizável do clipe.
 *
 * `large` costuma ser 4K: download lento e sem ganho nenhum depois do
 * corte para 720x1280.
 */
function arquivoDo(hit: Hit): string | null {
  const rend = hit.videos ?? {};
  for (const nome of ["medium", "small", "large", "tiny"] as const) {
    const r = rend[nome];
    if (r?.url) return r.url;
  }
  return null;
}

/**
 * Um clipe por cena, na ordem das cenas.
 *
 * Duas fontes de termo, nessa ordem, e nenhuma terceira:
 *
 * 1. **A frase tem um conceito.** "atendimento, proposta e cobrança" ->
 *    `call center`. É o caso bom: a imagem fala do que a fala fala.
 * 2. **A frase não tem.** "enquanto o concorrente responde em horas" não
 *    descreve nada filmável, e agora ela admite isso em vez de buscar
 *    "concorrente" e aceitar o que vier. A cena leva o próximo conceito
 *    do vocabulário que a pessoa escolheu.
 *
 * O vocabulário dá a volta se acabar: a segunda passada devolve OUTRO
 * clipe do mesmo conceito, porque `usados` já gastou o primeiro. Roteiro
 * longo continua cortando.
 *
 * `null` numa posição quer dizer "nada utilizável" — quem chama repete o
 * clipe anterior. Nunca devolve o mesmo clipe duas vezes: duas cenas
 * seguidas com a mesma imagem não leem como corte, leem como defeito.
 */
export async function clipesDasCenas(
  chave: string,
  cenas: Cena[],
  vocabulario: VocabularioId | null,
): Promise<(ClipeEscolhido | null)[]> {
  const conceitos = conceitosDo(vocabulario);
  const usados = new Set<number>();
  /*
   * Assunto já mostrado. `usados` garante clipe diferente, o que não é a
   * mesma coisa: dois call centers diferentes ainda são duas cenas de
   * call center. Enquanto houver conceito novo, usa o novo.
   */
  const assuntos = new Set<string>();
  const escolhidos: (ClipeEscolhido | null)[] = [];
  let proximo = 0;

  const montar = (hit: Hit, url: string, termo: string): ClipeEscolhido => {
    usados.add(hit.id);
    return {
      url,
      duracao: Number(hit.duration) || 0,
      termo,
      autor: hit.user ?? null,
      pagina: hit.pageURL ?? null,
    };
  };

  /*
   * Desfocado não é descartado, é rebaixado: fica de reserva e só entra
   * se nenhum nítido servir. Com a busca por conceito isso passou a ser
   * raro — a reserva disparava porque sete cenas disputavam os mesmos
   * oito candidatos do tema, e agora cada conceito traz os seus.
   */
  const pegar = (hits: Hit[], termo: string): ClipeEscolhido | null => {
    let reserva: { hit: Hit; url: string } | null = null;

    for (const hit of hits.slice(0, CANDIDATOS)) {
      if (usados.has(hit.id)) continue;
      const url = arquivoDo(hit);
      if (!url) continue;

      if (marcadoComoDesfocado(hit.tags ?? "")) {
        reserva ??= { hit, url };
        continue;
      }
      return montar(hit, url, termo);
    }

    return reserva ? montar(reserva.hit, reserva.url, termo) : null;
  };

  for (const cena of cenas) {
    const texto = cena.palavras.map((p) => p.texto).join(" ");
    const daFrase = conceitoDaFrase(texto);

    let escolhido = daFrase
      ? pegar(await buscar(chave, daFrase), daFrase)
      : null;
    if (escolhido) assuntos.add(daFrase!);

    /*
     * Duas voltas no vocabulário. A primeira pula assunto já mostrado; a
     * segunda aceita repetir, porque aí o acervo já deu o que tinha e um
     * segundo clipe do mesmo assunto ainda corta — herdar o anterior não.
     */
    for (let volta = 0; !escolhido && volta < conceitos.length * 2; volta++) {
      const conceito = conceitos[proximo % conceitos.length];
      proximo++;
      if (volta < conceitos.length && assuntos.has(conceito)) continue;

      escolhido = pegar(await buscar(chave, conceito), conceito);
      if (escolhido) assuntos.add(conceito);
    }

    escolhidos.push(escolhido);
  }

  return escolhidos;
}
