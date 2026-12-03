/**
 * Fatia o roteiro em cenas com tempo, a partir do alinhamento que a
 * ElevenLabs devolve junto com o áudio.
 *
 * O endpoint `/with-timestamps` entrega um tempo de início por caractere
 * do texto falado. Daí saem as palavras, e das palavras saem as cenas —
 * uma por frase. É isso que faz o texto na tela bater com a voz em vez de
 * ser estimado por média de leitura.
 */

import type { Cena, Palavra } from "./composicao";

/** O que a ElevenLabs devolve em `alignment` (TTS with-timestamps). */
export type Alinhamento = {
  characters: string[];
  character_start_times_seconds: number[];
};

/** O que o endpoint /v1/forced-alignment devolve em `words`. */
export type PalavraAlinhada = { text: string; start: number; end?: number };

/**
 * Converte a lista de palavras do alinhamento forçado.
 *
 * É o caminho preferido: ele já entrega palavra por palavra, enquanto o
 * with-timestamps entrega caractere por caractere e exige remontar as
 * palavras. E o alinhamento forçado roda sobre a narração que já existe,
 * sem refazer a síntese.
 */
export function palavrasDoAlinhamentoForcado(palavras: PalavraAlinhada[]): Palavra[] {
  return palavras
    .map((p) => ({ texto: p.text.trim(), inicio: p.start }))
    .filter((p) => p.texto.length > 0);
}

/** Até onde uma cena pode esticar antes de virar parede de texto. */
const MAX_PALAVRAS_POR_CENA = 12;
const MAX_SEGUNDOS_POR_CENA = 5;

/** Vertical pede corte rápido: uma cena curta demais some antes de ser lida. */
const MIN_SEGUNDOS_POR_CENA = 1.2;

/** Palavras que não podem fechar uma cena: pedem a seguinte. */
const LIGACOES = new Set([
  "o", "a", "os", "as", "um", "uma", "uns", "umas",
  "de", "do", "da", "dos", "das", "em", "no", "na", "nos", "nas",
  "ao", "aos", "à", "às", "pelo", "pela", "por", "para", "pra",
  "com", "sem", "sob", "sobre", "entre", "e", "ou", "que", "se",
  "seu", "sua", "seus", "suas", "meu", "minha", "esse", "essa",
  "este", "esta", "aquele", "aquela", "mais", "muito", "cada",
  /*
   * Com acento mesmo: a comparação aqui é feita no texto original, não
   * no normalizado. Num roteiro que dizia "...sem ler a cláusula de
   * reajuste é erro caro", a cena terminava em "é" e a seguinte abria
   * com "erro caro." — lê como legenda quebrada no meio do pensamento.
   */
  "é", "mas", "porque", "quando", "como", "até", "já", "nem", "não",
]);

/**
 * Agrupa os caracteres alinhados em palavras, cada uma com o segundo do
 * seu primeiro caractere.
 */
export function palavrasDoAlinhamento(alinhamento: Alinhamento): Palavra[] {
  const { characters, character_start_times_seconds: tempos } = alinhamento;
  const palavras: Palavra[] = [];

  let atual = "";
  let inicio = 0;

  for (let i = 0; i < characters.length; i += 1) {
    const caractere = characters[i];
    const tempo = tempos[i] ?? inicio;

    if (/\s/.test(caractere)) {
      if (atual) palavras.push({ texto: atual, inicio });
      atual = "";
      continue;
    }

    if (!atual) inicio = tempo;
    atual += caractere;
  }

  if (atual) palavras.push({ texto: atual, inicio });

  return palavras;
}

/** Fim de frase: o ponto natural de corte entre cenas. */
function fechaFrase(palavra: string): boolean {
  return /[.!?:…]$/.test(palavra);
}

/**
 * Quebra as palavras em cenas. Corta no fim de frase, e também quando a
 * cena já ficou longa demais — uma frase de 40 palavras não cabe na tela
 * nem é lida a tempo.
 */
export function cenasDasPalavras(palavras: Palavra[], duracao: number): Cena[] {
  if (palavras.length === 0) return [];

  const cenas: Cena[] = [];
  let bloco: Palavra[] = [];

  const fecharBloco = (fim: number) => {
    if (bloco.length === 0) return;
    cenas.push({ palavras: bloco, inicio: bloco[0].inicio, fim });
    bloco = [];
  };

  palavras.forEach((palavra, i) => {
    bloco.push(palavra);

    const proxima = palavras[i + 1];
    const fim = proxima ? proxima.inicio : duracao;
    const duracaoDoBloco = fim - bloco[0].inicio;

    /*
     * "7 em cada 10 adultos" não pode cair em duas cenas: o número fica
     * numa tela e a unidade na seguinte, e o dado vira enigma. Enquanto a
     * próxima palavra tiver dígito, o corte espera — com um teto, senão
     * um roteiro cheio de números viraria uma cena só.
     */
    const numeroPendurado =
      proxima !== undefined &&
      !fechaFrase(palavra.texto) &&
      bloco.length < MAX_PALAVRAS_POR_CENA + 4 &&
      // Dígito à frente, ou dígito agora: no segundo caso falta a unidade
      // ("10" sem "adultos" não é um dado, é um algarismo solto).
      (/\d/.test(proxima.texto) ||
        /\d/.test(palavra.texto) ||
        // Cortar depois de artigo ou preposição deixa a palavra pendurada
        // no fim de uma tela e o substantivo na outra.
        LIGACOES.has(palavra.texto.toLowerCase()));

    /*
     * Cheio não basta para cortar: tem que ser num lugar onde a frase
     * respira. Cortar no décimo segundo dado o que der produzia telas
     * como "...sem ler a cláusula de reajuste é erro" seguida de "caro.
     * O reajuste anual..." — o pensamento partido no meio.
     *
     * Então, quando a cena enche, o corte espera a próxima vírgula ou
     * ponto. O teto de transbordo existe para uma frase longa sem
     * pontuação nenhuma não virar uma cena de vinte palavras.
     */
    const paradaNatural = fechaFrase(palavra.texto) || /[,;:—]$/.test(palavra.texto);

    const cheio =
      bloco.length >= MAX_PALAVRAS_POR_CENA || duracaoDoBloco >= MAX_SEGUNDOS_POR_CENA;

    const transbordou =
      bloco.length >= MAX_PALAVRAS_POR_CENA + 5 ||
      duracaoDoBloco >= MAX_SEGUNDOS_POR_CENA + 1.5;

    const cortar =
      !proxima ||
      (!numeroPendurado &&
        (fechaFrase(palavra.texto) || (cheio && paradaNatural) || transbordou) &&
        duracaoDoBloco >= MIN_SEGUNDOS_POR_CENA);

    if (cortar) fecharBloco(fim);
  });

  fecharBloco(duracao);

  /*
   * A última cena costuma sair órfã — o fim do roteiro raramente cai num
   * múltiplo do corte, e sobra "avaliação." sozinha por meio segundo. Ela
   * volta para a cena anterior.
   */
  if (cenas.length > 1) {
    const ultima = cenas[cenas.length - 1];
    if (ultima.fim - ultima.inicio < MIN_SEGUNDOS_POR_CENA) {
      const anterior = cenas[cenas.length - 2];
      anterior.palavras = [...anterior.palavras, ...ultima.palavras];
      anterior.fim = ultima.fim;
      cenas.pop();
    }
  }

  /*
   * As cenas são encostadas umas nas outras: o fim de uma é o início da
   * seguinte. Um buraco entre elas deixaria o quadro sem nada no meio da
   * narração.
   */
  return cenas.map((cena, i) => ({
    ...cena,
    inicio: i === 0 ? 0 : cena.inicio,
    fim: cenas[i + 1] ? cenas[i + 1].inicio : duracao,
  }));
}

export function cenasDoAlinhamento(alinhamento: Alinhamento, duracao: number): Cena[] {
  return cenasDasPalavras(palavrasDoAlinhamento(alinhamento), duracao);
}
