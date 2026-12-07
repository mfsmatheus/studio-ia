import "server-only";

import type { Cena } from "@/lib/motion/composicao";

/**
 * Busca de clipes no Pixabay, um por cena.
 *
 * Antes o b-roll inteiro era UM clipe com `-stream_loop -1`: vinte
 * segundos do mesmo vídeo dando a volta, zero cortes. Medido num reel de
 * 22s: o quadro não mudava nunca. Repetição de clipe curto é exatamente
 * o que o olho lê como "feito por máquina".
 *
 * Agora cada cena do roteiro ganha o seu clipe, buscado pelas palavras
 * daquela cena. O mesmo divisor de cenas do motion (`cenasDasPalavras`)
 * decide onde o vídeo corta, então o corte cai onde a frase respira — e
 * não num múltiplo de N segundos.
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

/**
 * Palavras que não descrevem imagem nenhuma. Buscar "para" no Pixabay
 * devolve o acervo inteiro em ordem de popularidade, que é como o b-roll
 * acabava com a mesma paisagem genérica em roteiros completamente
 * diferentes.
 */
const VAZIAS = new Set([
  "para", "com", "dos", "das", "que", "uma", "pelo", "pela", "sobre",
  "entre", "como", "mais", "seu", "sua", "nao", "não", "meu", "minha",
  "todo", "toda", "nas", "nos", "num", "numa", "por", "sem", "ate",
  "até", "aos", "esse", "essa", "este", "esta", "isso", "ser", "tem",
  "foi", "são", "sao", "está", "esta", "estão", "mesmo", "quem", "onde",
  "quando", "porque", "então", "entao", "você", "voce", "gente", "coisa",
  "coisas", "agora", "ainda", "já", "ja", "the", "and", "are",

  /*
   * Abstrações que o tema quase sempre carrega e que não desenham nada:
   * "A importância da IA nos negócios" virava a raiz "importância", e
   * daí para baixo toda busca estava envenenada. São poucas e previsíveis
   * porque é assim que se escreve título de vídeo.
   */
  "importância", "importancia", "benefícios", "beneficios", "vantagens",
  "desvantagens", "diferença", "diferenca", "motivos", "razões", "razoes",
  "dicas", "guia", "passos", "formas", "maneiras", "melhores", "principais",
  "verdade", "segredo", "segredos", "erros", "jeito", "sobre",
]);

export type ClipeEscolhido = {
  url: string;
  /** Duração do CLIPE, não da cena. Serve para saber se precisa de loop. */
  duracao: number;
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
 * mas cobre o caso que importa: o mesmo termo aparecendo em várias cenas
 * do mesmo roteiro, ou dois usuários sobre o mesmo assunto na mesma
 * tarde. Não é cache de verdade — é o suficiente para não martelar.
 */
const VALIDADE_CACHE_MS = 24 * 60 * 60 * 1000;
const cache = new Map<string, { quando: number; hits: Hit[] }>();

/**
 * As palavras da frase que talvez descrevam alguma coisa, da mais longa
 * para a mais curta.
 *
 * Comprimento é proxy ruim, e dá para provar: no roteiro de teste ele
 * escolheu "repetitiva deixando", "concorrente enquanto" e "escolhe
 * começa" — verbo e advérbio, que não têm imagem nenhuma. Quem conserta
 * isso não é esta função e sim o tema, que ancora toda busca (ver
 * `clipesDasCenas`): sozinho o comprimento continua errando, mas
 * errando para o vazio em vez de para um clipe aleatório.
 */
export function candidatasDaFrase(texto: string): string[] {
  const palavras = texto
    .toLowerCase()
    .split(/\s+/)
    .map((p) => p.replace(/[^\p{L}\p{N}]+/gu, ""))
    .filter((p) => p.length > 3 && !VAZIAS.has(p));

  // Sem repetir: "contrato ... contrato" buscaria uma palavra só.
  const unicas = [...new Set(palavras)];
  unicas.sort((a, b) => b.length - a.length);
  return unicas;
}

/**
 * O tema do vídeo reduzido a UMA palavra.
 *
 * Uma, e não duas, porque o Pixabay junta os termos: "negócios trabalho"
 * ele casa, "importância negócios trabalho" não casa com quase nada — e
 * aí toda cena cairia no poço e o vídeo voltaria a ser um clipe só com
 * passos extras. A raiz existe para ancorar, não para descrever.
 */
export function raizDoTema(tema: string): string {
  return candidatasDaFrase(tema)[0] ?? "";
}

async function buscar(chave: string, termo: string): Promise<Hit[]> {
  const guardado = cache.get(termo);
  if (guardado && Date.now() - guardado.quando < VALIDADE_CACHE_MS) {
    return guardado.hits;
  }

  const url =
    `https://pixabay.com/api/videos/?key=${encodeURIComponent(chave)}` +
    `&q=${encodeURIComponent(termo.slice(0, 100))}` +
    `&lang=pt&video_type=film&safesearch=true&order=popular&per_page=50`;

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
 * **Toda busca é ancorada no tema do vídeo.** Isso é o conserto, e vale
 * explicar por quê. Buscando só a palavra da frase, o Pixabay com
 * `order=popular` NUNCA volta vazio: para "escolhe começa" ele devolve
 * 50 resultados confiantes, e o b-roll ganhava drone de estrada e vela
 * acesa num roteiro sobre automatizar empresa. Termo ruim não falhava —
 * acertava com convicção a coisa errada.
 *
 * Com o tema junto, termo ruim passa a falhar de verdade: "negócios
 * escolhe" não casa com nada, a busca volta vazia e a cena cai no poço
 * do tema, que é relevante por construção. O tema transforma erro
 * silencioso em erro que se corrige sozinho.
 *
 * `null` numa posição quer dizer "nada utilizável" — quem chama repete
 * o clipe anterior. Nunca devolve o mesmo clipe duas vezes: duas cenas
 * seguidas com a mesma imagem não leem como corte, leem como defeito.
 */
export async function clipesDasCenas(
  chave: string,
  cenas: Cena[],
  tema: string,
): Promise<(ClipeEscolhido | null)[]> {
  const raiz = raizDoTema(tema);
  const usados = new Set<number>();
  const escolhidos: (ClipeEscolhido | null)[] = [];

  /*
   * O poço: uma busca só do tema, de onde sai o clipe de qualquer cena
   * cuja busca própria não rendeu. Cada cena tira um clipe DIFERENTE
   * dele, então o vídeo continua cortando mesmo quando nenhuma frase
   * deu termo bom.
   */
  const poco = raiz ? await buscar(chave, raiz) : [];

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
   * Desfocado não é descartado, é rebaixado: fica de reserva e só entra se
   * nenhum nítido servir. Descartar de vez custaria o corte — a cena cairia
   * no poço e repetiria imagem —, e clipe borrado ainda é melhor do que
   * duas cenas seguidas com a mesma coisa.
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
    let escolhido: ClipeEscolhido | null = null;

    /*
     * Até três candidatas por cena, da mais longa para a mais curta.
     * A primeira costuma ser o verbo; a segunda ou a terceira é onde
     * mora o substantivo ("tarefa" atrás de "repetitiva", "proposta"
     * atrás de "automatizar").
     */
    for (const palavra of candidatasDaFrase(texto).slice(0, 3)) {
      const termo = raiz ? `${raiz} ${palavra}` : palavra;
      escolhido = pegar(await buscar(chave, termo), termo);
      if (escolhido) break;
    }

    escolhidos.push(escolhido ?? pegar(poco, raiz));
  }

  return escolhidos;
}
