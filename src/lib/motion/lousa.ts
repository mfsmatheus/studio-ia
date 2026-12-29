/*
 * A LOUSA QUE ACUMULA
 *
 * O motor nasceu trocando de desenho a cada cena: entra um pictograma,
 * sai o anterior. Nove cenas davam nove desenhos soltos. As referencias
 * que o Matheus trouxe em 29/12 fazem o contrario — uma lousa recebe uma
 * linha por vez e NADA sai dela. No fim do video a tela inteira e o
 * raciocinio montado, e o espectador ve a conta fechando.
 *
 * Esse arquivo responde a uma pergunta so: dado o roteiro, QUE LINHAS a
 * lousa recebe e QUANDO. Desenhar e com a composicao.
 *
 * A regra que define tudo: linha so nasce de cena que tem NUMERO ou
 * MOVIMENTO. "A espera media e de 12 horas" vira linha. "Salva esse
 * video pra montar o seu" nao vira. Sem esse filtro a lousa viraria a
 * legenda duplicada, que e o defeito oposto e igualmente ruim.
 *
 * Nada aqui inventa texto. A linha e o que foi dito, encurtado. Compor
 * frase nova a partir da narracao e trabalho de modelo de linguagem
 * (Fase 3 do plano), e ate la um heuristico escrevendo portugues sozinho
 * erra feio e em publico.
 */

import type { Cena } from "./composicao";

export type LinhaDaLousa = {
  /** 1, 2, 3… como aparece na lousa. */
  ordem: number;
  /** Quando a linha entra, em segundos. */
  inicio: number;
  /** O que foi dito, encurtado. */
  texto: string;
  /** O pedaco que vai na cor de destaque, sempre contido em `texto`. */
  destaque: string | null;
};

/*
 * Quantas linhas cabem antes de a lousa virar parede de texto.
 *
 * Quatro nao e gosto: e o que as duas referencias usam, as duas, e e o
 * que cabe na faixa do desenho (420–1200) com corpo legivel em vertical.
 * Candidata que chega depois da quarta e descartada — rolar a lousa
 * esconderia justamente a conta que o fecho retoma.
 */
const TETO_DE_LINHAS = 4;

/*
 * Teto de caracteres por linha. Acima disso o corpo teria de encolher
 * tanto que o celular na mao perde. Medido no mesmo lugar onde o audit
 * de zona segura reprova: 1080 de largura menos as bordas da lousa.
 */
const TETO_DE_TEXTO = 38;

/* Numero com unidade de tempo: "12 horas", "3 meses", "2 minutos". */
const TEMPO = /\b(\d+)\s+(segundos?|minutos?|horas?|dias?|semanas?|meses|mes|anos?)\b/;

/* Proporcao falada: "8 em cada 10". */
const PROPORCAO = /\b(\d+)\s+em\s+cada\s+(\d+)\b/;

/* Dinheiro: "R$ 1.200", "1200 reais". */
const DINHEIRO = /\b(r\$\s?[\d.,]+|[\d.,]+\s+reais)\b/i;

/* Porcentagem: "40%", "40 por cento". */
const PORCENTO = /\b(\d+\s?%|\d+\s+por\s+cento)\b/;

/*
 * Movimento sem numero: "cai pela metade", "dobra", "triplica".
 *
 * Esse grupo existe porque a frase mais importante de um reel costuma
 * ser exatamente a que NAO tem digito — o resultado. Deixar de fora
 * daria lousa so de diagnostico, sem desfecho.
 */
const MOVIMENTO =
  /\b((?:cai|caiu|despenca|despencou|reduz|reduziu|cresce|cresceu)\s+(?:pela|a|para)\s+\w+|dobr\w+|tripl\w+|duplic\w+|zera\w*|pela metade|em dobro)\b/;

const ORDEM_DOS_TESTES = [PROPORCAO, DINHEIRO, PORCENTO, TEMPO, MOVIMENTO];

/*
 * Palavras de entrada que nao informam nada e so comem largura. Cortar
 * do comeco deixa a linha abrir no que importa, como na referencia:
 * "aluguel + condominio", nao "o valor do aluguel mais o condominio".
 */
const ABERTURA_VAZIA =
  /^(e |mas |entao |ai |ou seja |na verdade |olha |olha so |veja |repara |sabe |tipo |assim |agora |hoje |com |quando |porque |pois |ja )/i;

/*
 * Onde uma oracao acaba.
 *
 * Cortar por contagem de caractere produziu, no primeiro teste,
 * "8 em cada 10 desistem quando ninguem" — para no meio da subordinada e
 * fica com cara de bug. A referencia nunca faz isso: cada linha dela e
 * uma unidade fechada ("aluguel + condominio   R$ 1.200").
 *
 * Entao a linha e a ORACAO que contem o destaque, nao a frase inteira
 * aparada. O teto de caracteres continua existindo como ultimo recurso,
 * para oracao longa demais.
 */
const FIM_DE_ORACAO =
  /\s*(?:,|;|\s(?:quando|porque|pois|que|se|caso|enquanto|embora|mas|e ja|entao)\s)/i;

function oracaoComDestaque(frase: string, destaque: string | null): string {
  if (!destaque) return frase;
  const pedacos = frase.split(FIM_DE_ORACAO).map((p) => p.trim()).filter(Boolean);
  const dono = pedacos.find((p) => p.includes(destaque));
  /*
   * Quando o destaque cai exatamente na emenda de duas oracoes, nenhum
   * pedaco o contem inteiro. Ai a frase inteira volta, e o teto de
   * caracteres resolve — pior linha possivel, mas nunca linha sem o
   * numero, que e o unico resultado inaceitavel.
   */
  return dono ?? frase;
}

function limpar(texto: string): string {
  return texto
    .replace(/\s+/g, " ")
    .replace(/^[\s,;:.-]+/, "")
    .replace(/[\s,;:.]+$/, "")
    .trim();
}

/*
 * Encurta sem cortar palavra no meio e sem reticencias. Reticencias em
 * lousa parecem defeito de render, nao escolha; a linha so para antes.
 */
function encurtar(texto: string, teto: number): string {
  if (texto.length <= teto) return texto;
  const corte = texto.slice(0, teto + 1);
  const ultimo = corte.lastIndexOf(" ");
  return limpar(ultimo > teto * 0.5 ? corte.slice(0, ultimo) : corte.slice(0, teto));
}

/*
 * O trecho que merece a cor de destaque. Devolve o texto EXATO como
 * aparece na frase (nao o normalizado), porque a composicao vai
 * procura-lo dentro da linha para pintar — se divergir por um acento,
 * nada e pintado e a linha sai toda na cor neutra, sem erro nenhum
 * aparecendo. Ja aconteceu com a legenda, em outubro.
 */
function acharDestaque(frase: string): string | null {
  for (const teste of ORDEM_DOS_TESTES) {
    const achado = frase.match(teste);
    if (achado) return achado[0].trim();
  }
  return null;
}

function temSubstancia(frase: string): boolean {
  return ORDEM_DOS_TESTES.some((teste) => teste.test(frase));
}

/**
 * Decide quais cenas viram linha na lousa, em ordem de tempo.
 *
 * Devolve lista vazia quando o roteiro nao tem numero nem movimento
 * nenhum — e nesse caso a composicao nao desenha lousa alguma, que e o
 * comportamento certo: lousa vazia e pior que lousa nenhuma.
 */
export function linhasDaLousa(cenas: Cena[]): LinhaDaLousa[] {
  const linhas: LinhaDaLousa[] = [];

  for (const cena of cenas) {
    if (linhas.length >= TETO_DE_LINHAS) break;

    const frase = limpar(cena.palavras.map((p) => p.texto).join(" "));
    if (!frase || !temSubstancia(frase)) continue;

    const semAbertura = limpar(frase.replace(ABERTURA_VAZIA, ""));
    const destaque = acharDestaque(semAbertura);

    /*
     * Encurtar pode comer o destaque, e linha com o numero cortado fora
     * e exatamente o oposto do que a lousa serve para fazer. Entao o
     * texto so e aceito se ainda contiver o destaque; senao a linha
     * comeca no destaque.
     */
    let texto = encurtar(oracaoComDestaque(semAbertura, destaque), TETO_DE_TEXTO);
    if (destaque && !texto.includes(destaque)) {
      const dai = semAbertura.slice(semAbertura.indexOf(destaque));
      texto = encurtar(limpar(dai), TETO_DE_TEXTO);
    }

    if (!texto) continue;

    linhas.push({
      ordem: linhas.length + 1,
      inicio: cena.inicio,
      texto,
      destaque: destaque && texto.includes(destaque) ? destaque : null,
    });
  }

  return linhas;
}
