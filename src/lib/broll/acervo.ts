import "server-only";

import { candidatosDoPexels } from "@/lib/broll/pexels";
import { candidatosDoPixabay } from "@/lib/broll/pixabay";
import {
  conceitoDaFrase,
  conceitosDo,
  type VocabularioId,
} from "@/lib/broll/vocabulario";
import type { Cena } from "@/lib/motion/composicao";

/**
 * Um clipe por cena, de dois acervos.
 *
 * O que se busca está em `vocabulario.ts`, e só de lá — este arquivo não
 * deriva termo de frase nenhuma. Aqui fica a escolha: pedir aos dois
 * acervos, preferir o que não precisa de corte, descartar o que não é
 * footage, nunca repetir clipe.
 *
 * ## A ordem das fontes é o conserto do enquadramento
 *
 * **Pexels primeiro, sempre.** Lá dá para pedir `orientation=portrait`,
 * e material filmado em pé atravessa o render sem perder uma coluna. O
 * Pixabay não tem esse filtro e entrega quase tudo deitado, que custa
 * 68% da largura no encaixe para 9:16.
 *
 * O Pixabay não saiu: ele fica atrás, e é ele quem tem tag — então é lá
 * que os filtros de desfoque e de registro realmente funcionam. Dos dois
 * lados falta alguma coisa, e por isso os dois ficam.
 */

export type Candidato = {
  fonte: "pexels" | "pixabay";
  /** Único dentro da fonte. O par fonte+id é a chave de "já usei este". */
  id: string;
  url: string;
  /** Duração do CLIPE, não da cena. Serve para saber se precisa de loop. */
  duracao: number;
  largura: number;
  altura: number;
  /** Vazio quando a fonte não diz nada — o Pexels nunca diz. */
  tags: string;
  autor: string | null;
  pagina: string | null;
};

export type ClipeEscolhido = {
  url: string;
  duracao: number;
  /** O conceito buscado. Útil para entender um render depois do fato. */
  termo: string;
  fonte: "pexels" | "pixabay";
  /** Verdadeiro quando o clipe atravessa o render sem perder largura. */
  emPe: boolean;
  /**
   * O crédito. A licença do Pexels EXIGE link visível para o acervo e,
   * quando possível, para o autor. O app ainda não exibe nenhum dos
   * dois: é dívida anotada, não decisão.
   */
  autor: string | null;
  pagina: string | null;
};

export type ChavesDoAcervo = {
  pixabay?: string | null;
  pexels?: string | null;
};

/**
 * Marcas de clipe filmado fora de foco de propósito.
 *
 * O acervo vende "placa de fundo": material desfocado para ficar ATRÁS
 * de texto, nunca para ser olhado. Como b-roll de tela cheia vira
 * borrão. O clipe que estragou um reel inteiro está no Pixabay como
 * "meeting, conference, talk, blur, bokeh" — ele se declara.
 */
const MARCAS_DESFOCADAS = [
  "blur", "bokeh", "defocus", "out of focus",
  "desfoc", "fora de foco", "borrad", "borrao", "borrão",
];

/**
 * Marcas de material que não é filmagem de coisa nenhuma.
 *
 * Todos os exemplos saíram de buscas de verdade das listas de
 * `vocabulario.ts`:
 *
 *     customer service -> woman-phone-games-business-casual
 *     supermarket      -> cartoon-3d-shop-shopping-commerce
 *     call center      -> youtube-subscribe-like-share
 *     call center      -> phone-call-horror-london-rain
 *     shop             -> ai-generated-pet-shop-aquarium-fish
 *
 * O primeiro foi o que ele reclamou: uma moça sorrindo com o celular
 * contra fundo amarelo de estúdio, numa cena sobre ninguém responder o
 * cliente. Ele casa com "customer service" por tag — traz `customer`,
 * `service`, `retail`, `shop` — mas traz também `games`, `cheerful` e
 * `casual`, e é isso que está filmado.
 */
const MARCAS_FORA_DE_REGISTRO = [
  "games", "gaming", "cartoon", "anime", "manga",
  "3d", "animation", "animated",
  "ai generated", "ai-generated", "generative",
  "greenscreen", "green screen", "chroma",
  "youtube", "subscribe",
  "horror", "zombie",
];

/*
 * Ficaram de fora três marcas que eu tinha escrito e que são armadilha
 * de comparação por trecho: "render" casa com VENDER, "logo" com
 * CATÁLOGO, "intro" com INTRODUÇÃO. Desenho 3D já é pego por "3d",
 * "animation" e "cartoon". Marca que derruba clipe bom custa mais do que
 * a que deixa passar um ruim, porque o descarte não tem reserva.
 */

export function marcadoComoDesfocado(tags: string): boolean {
  const t = tags.toLowerCase();
  return MARCAS_DESFOCADAS.some((marca) => t.includes(marca));
}

export function foraDeRegistro(tags: string): boolean {
  const t = tags.toLowerCase();
  return MARCAS_FORA_DE_REGISTRO.some((marca) => t.includes(marca));
}

export function estaEmPe(c: Candidato): boolean {
  return c.altura > c.largura;
}

/**
 * Os candidatos dos dois acervos para um conceito, na ordem de preferência.
 *
 * Pexels na frente porque vem em pé. Dentro do Pixabay, o que por acaso
 * estiver em pé também sobe — a API dele não tem filtro de orientação,
 * mas devolve largura e altura de cada rendição, e isso basta.
 */
async function candidatos(
  chaves: ChavesDoAcervo,
  termo: string,
): Promise<Candidato[]> {
  const [doPexels, doPixabay] = await Promise.all([
    chaves.pexels ? candidatosDoPexels(chaves.pexels, termo) : [],
    chaves.pixabay ? candidatosDoPixabay(chaves.pixabay, termo) : [],
  ]);

  const emPePrimeiro = [...doPixabay].sort(
    (a, b) => Number(estaEmPe(b)) - Number(estaEmPe(a)),
  );
  return [...doPexels, ...emPePrimeiro];
}

export async function clipesDasCenas(
  chaves: ChavesDoAcervo,
  cenas: Cena[],
  vocabulario: VocabularioId | null,
): Promise<(ClipeEscolhido | null)[]> {
  const conceitos = conceitosDo(vocabulario);
  const usados = new Set<string>();
  /*
   * Assunto já mostrado. `usados` garante clipe diferente, o que não é a
   * mesma coisa: dois call centers diferentes ainda são duas cenas de
   * call center. Enquanto houver conceito novo, usa o novo.
   */
  const assuntos = new Set<string>();
  const escolhidos: (ClipeEscolhido | null)[] = [];
  let proximo = 0;

  const montar = (c: Candidato, termo: string): ClipeEscolhido => {
    usados.add(`${c.fonte}:${c.id}`);
    return {
      url: c.url,
      duracao: c.duracao,
      termo,
      fonte: c.fonte,
      emPe: estaEmPe(c),
      autor: c.autor,
      pagina: c.pagina,
    };
  };

  /*
   * Dois pesos, de propósito.
   *
   * **Fora de registro é descarte.** Desenho 3D, botão do YouTube, moça
   * jogando no celular contra fundo de estúdio: não é b-roll ruim, é não
   * ser footage. Nunca entra, nem como última opção — e devolver `null`
   * não custa a cena, porque quem chama pede o próximo conceito.
   *
   * **Desfocado é rebaixado.** Clipe certo mal filmado ainda é do
   * assunto certo, então fica de reserva e entra se nada melhor servir.
   *
   * Clipe do Pexels chega com `tags` vazio e passa pelos dois sem ser
   * olhado. É o preço de vir em pé, e está dito em `pexels.ts`.
   */
  const pegar = (lista: Candidato[], termo: string): ClipeEscolhido | null => {
    let reserva: Candidato | null = null;

    for (const c of lista) {
      if (usados.has(`${c.fonte}:${c.id}`)) continue;
      if (foraDeRegistro(c.tags)) continue;

      if (marcadoComoDesfocado(c.tags)) {
        reserva ??= c;
        continue;
      }
      return montar(c, termo);
    }

    return reserva ? montar(reserva, termo) : null;
  };

  for (const cena of cenas) {
    const texto = cena.palavras.map((p) => p.texto).join(" ");
    const daFrase = conceitoDaFrase(texto);

    let escolhido = daFrase
      ? pegar(await candidatos(chaves, daFrase), daFrase)
      : null;
    if (escolhido) assuntos.add(daFrase!);

    /*
     * Duas voltas no vocabulário. A primeira pula assunto já mostrado; a
     * segunda aceita repetir, porque aí os acervos já deram o que tinham
     * e um segundo clipe do mesmo assunto ainda corta — herdar não.
     */
    for (let volta = 0; !escolhido && volta < conceitos.length * 2; volta++) {
      const conceito = conceitos[proximo % conceitos.length];
      proximo++;
      if (volta < conceitos.length && assuntos.has(conceito)) continue;

      escolhido = pegar(await candidatos(chaves, conceito), conceito);
      if (escolhido) assuntos.add(conceito);
    }

    escolhidos.push(escolhido);
  }

  return escolhidos;
}
