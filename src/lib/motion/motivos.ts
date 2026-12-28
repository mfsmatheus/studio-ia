/**
 * Banco de motivos visuais do formato motion.
 *
 * A ideia que faz um conjunto fechado cobrir assunto aberto: o motivo não
 * é escolhido pelo TEMA da frase, é escolhido pela FORMA da afirmação.
 * "7 em cada 10 adultos" pede uma proporção, seja de dentista, advogado
 * ou contador. "15 dias" pede uma linha de tempo. "não é normal" pede um
 * alerta. São uns poucos formatos de argumento, e eles se repetem em todo
 * nicho — diferente de um banco por assunto, que nunca fecha.
 *
 * Cada motivo é SVG desenhado aqui e animado pela timeline: custo zero por
 * vídeo, nada de API, nada de licença de terceiro.
 *
 * Ilustração específica de assunto (o coração, o dente, a planta do
 * imóvel) é outra camada, que entra como imagem por cima disto.
 */

import type { Cena } from "./composicao";
import { ICONES, type Icone } from "./icones";

export type Motivo = {
  id: string;
  /** SVG do motivo. `p` é o prefixo de id, único por cena. */
  marcacao: (p: string, dados: DadosMotivo) => string;
  /** Tweens GSAP. `inicio` e `duracao` delimitam a janela da cena. */
  tweens: (p: string, inicio: number, duracao: number, dados: DadosMotivo) => string;
};

/** O que a frase entregou para o motivo desenhar. */
export type DadosMotivo = {
  /** Proporção: quantos de quantos. */
  parte?: number;
  todo?: number;
  /** Rótulos curtos, quando o motivo mostra texto. */
  rotulos?: string[];
  /** O assunto da cena, quando alguma palavra tem desenho. */
  icone?: Icone;
  /**
   * Qual arranjo o motivo usa, quando ele tem mais de um.
   *
   * Sai de um hash da frase, nao de um contador, porque o render precisa
   * ser funcao pura da entrada: a mesma frase tem que dar o mesmo
   * desenho em toda geracao. Duas frases seguidas que caem no mesmo
   * motivo quase sempre caem em arranjos diferentes, que e o ponto.
   */
  variante?: number;
};

/*
 * O espaço de desenho dos motivos. São coordenadas do viewBox, não pixels
 * do quadro: cada motivo desenha aqui dentro e a composição decide de que
 * tamanho isso aparece. Manter os dois separados é o que permitiu crescer
 * a figura sem reescrever motivo nenhum.
 */
export const MOTIVO_LARGURA = 660;
/*
 * Até onde TEXTO pode descer dentro da área do motivo.
 *
 * Medido com o audit de layout do HyperFrames, não estimado: um bloco de
 * texto que termina em y=1210 do quadro passa, e um que termina em 1250
 * é apontado como fora da zona segura no Reels e no Shorts — é onde a
 * legenda do app entra. Convertido para o viewBox (a caixa de 535px de
 * altura começa em y=960 do quadro), 1200 do quadro são 188 daqui.
 *
 * Forma não tem esse teto: círculo, barra e retângulo seguem até o fim
 * da caixa, e é isso que preenche o terço de baixo do quadro. Só palavra
 * precisa parar aqui.
 */
/*
 * 620 desde 21/12, ou seja: não há mais teto, é a altura inteira do
 * viewBox.
 *
 * Havia teto porque a figura morava em y=960..1700 do quadro e palavra
 * abaixo de y=1200 fica debaixo da legenda do app. Na reforma ela passou
 * a morar em y=280..1180: o ponto mais baixo do desenho é 1180, acima do
 * limite, então palavra dentro do motivo pode ir até o fim da caixa.
 */
export const MOTIVO_TEXTO_BASE = 620;
/*
 * Houve aqui um `MOTIVO_TEXTO_DIREITA = 496`, teto para a direita por
 * causa do trilho de botões do TikTok, que come x>780 do quadro abaixo
 * de y=840. Saiu em 22/12 sem deixar nada no lugar, e de propósito: o
 * teto valia para PALAVRA, mas a lista e a comparação o aplicavam à
 * figura inteira, e as duas põem o texto no alto ou à esquerda, longe
 * do trilho. O resultado, medido no render, era um quarto do quadro de
 * fundo. Quem tiver de novo um rótulo descendo abaixo de y=840 do
 * quadro: o limite é 496 deste viewBox, e a conta está nos comentários
 * da comparação.
 */
export const MOTIVO_ALTURA = 620;

/*
 * E aqui o retângulo que ela ocupa no quadro de 1080×1920.
 *
 * Antes era 660×420 em x=120 — do tamanho do viewBox, e recuado à
 * esquerda para fugir do trilho de botões do TikTok, que a partir de
 * x=780 come a direita da banda y=840..1260. O preço era alto: a figura
 * ficava 90px fora do eixo do texto, que é centralizado, e o quadro
 * inteiro parecia torto. Pior, ela sobrava pequena — 13% da área do
 * vídeo, boiando num terço inferior preto.
 *
 * Agora ela é centralizada de verdade e desce: 840×535 a partir de
 * y=960. O canto superior direito (x>780 até y=1260) ainda cai sob o
 * trilho, mas ali é margem do desenho, não conteúdo — os motivos
 * desenham com folga nas bordas. Em troca, a figura dobra de área e
 * fecha o vão entre o texto e o horizonte.
 */
export const MOTIVO_CAIXA_LARGURA = 960;
/*
 * 740 e nao 535 desde 21/12.
 *
 * Medido quadro a quadro: com 535 a tinta da cena acabava em y=1255..1418
 * e os ultimos 425px do quadro (22%) nao recebiam nada. A caixa nao podia
 * crescer de largura — 840 ja e a zona segura inteira — entao cresceu de
 * altura, junto com o viewBox, para a ESCALA nao mudar.
 *
 * Nem todo motivo ganha com isso, e isso esta certo:
 * - assunto e comparacao DESENHAM maior, e sao a maioria das cenas;
 * - proporcao nao muda de tamanho (o raio vem da largura, 5 bolas em 660)
 *   e so desce;
 * - lista nao muda nada, de proposito: as barras dela carregam TEXTO, e
 *   texto para em MOTIVO_TEXTO_BASE porque abaixo de y=1200 a legenda do
 *   app cobre. Forma desce, palavra nao.
 */
export const MOTIVO_CAIXA_ALTURA = 780;
export const MOTIVO_X = (1080 - MOTIVO_CAIXA_LARGURA) / 2;
/*
 * 280 desde 21/12: o desenho subiu para o MEIO do quadro.
 *
 * É a reforma contra as três referências. Nelas a legenda é pequena e
 * mora embaixo (65–73% da altura) e o meio inteiro é do desenho. Aqui
 * era o contrário: a frase ocupava o terço de cima e a figura ficava
 * espremida no que sobrava, com 840 de largura. Agora são 960×900 em
 * y=280..1180.
 */
export const MOTIVO_TOPO = 420;

/*
 * As cores vêm do look escolhido para o vídeo (./looks), por variável CSS
 * declarada no :root da composição. Ficavam cravadas aqui, duplicando a
 * paleta que composicao.ts já tinha — trocar uma e esquecer a outra dava
 * vídeo com texto de uma cor e desenho de outra.
 *
 * Elas entram por `style=`, não por atributo: o Chrome não resolve var()
 * em atributo de apresentação (fill="…"), só em propriedade CSS. O que
 * não é cor — fill="none", opacity, stroke-width — segue como atributo.
 */
const DESTAQUE = "var(--destaque)";
const CLARO = "var(--texto)";

/*
 * O PESO DO TRACO.
 *
 * 23/12, depois de medir o primeiro video de producao. A reclamacao era
 * que nao tinha vindo no padrao de referencia, e a medicao deu razao a
 * ela: na faixa do desenho havia 3,1% de tinta, contra 6,7% do meu
 * proprio teste — e mesmo esse 6,7% e pouco.
 *
 * A causa nao era tamanho, era PESO. As superficies saiam com
 * fill-opacity de 0.05 a 0.2, ou seja, praticamente invisiveis: o
 * motivo `alerta` desenha um disco de raio 158, metade da altura util,
 * em opacidade 0.14 — o olho so ve o icone no meio dele. O desenho era
 * contorno fino sobre fundo, e a referencia e superficie.
 *
 * Por que multiplicador e nao valor novo: os oito valores de
 * preenchimento e as oito espessuras nao sao aleatorios, sao uma escala
 * — o disco do alerta e mais apagado que o cartao da lista de
 * proposito. Trocar um por um apagaria essa escala e viraria oito
 * decisoes de gosto. O multiplicador preserva a razao entre eles e
 * deixa UM botao para calibrar contra a regua de tinta.
 *
 * O teto existe porque passar de ~0.55 o texto que cai em cima da
 * superficie comeca a reprovar no audit de contraste.
 */
/*
 * UMA SUPERFICIE FICA FORA DA ESCALA: o chip do contador, no `tempo`.
 *
 * Ela e a excecao que prova a regra, e custou dois erros meus ate eu
 * entender. O chip e destaque a 0.08 e tem o contador por cima TAMBEM
 * em destaque. Com 0.08 o chip e quase invisivel e o numero cai no
 * fundo limpo, entao o contraste e o do look, que ja e garantido.
 *
 * Multiplicado para 0.22, fundo e texto viraram a mesma cor em forca
 * diferente: o audit reprovou em 2.92:1 contra um piso de 3. Tentei
 * entao deixar o chip SOLIDO com o texto na cor do fundo, que e o que a
 * legenda faz na palavra destacada — e piorei, 1:1, porque mexi no
 * rotulo do OUTRO ramo do motivo. O numero que reprova se chama
 * #m2cp10 e nasce dentro de contadorEmPassos, nao do rotulo do trilho.
 *
 * A licao geral: o multiplicador so e seguro em superficie que NAO tem
 * texto da propria cor em cima. Onde tiver, ou o texto muda de cor
 * junto, ou a superficie fica de fora. Esta ficou de fora porque o
 * contador nao recebe cor por parametro, e dar um so para isto seria
 * mexer num desenho que ja funciona.
 */
const PESO_PREENCHIMENTO = 2.8;
const TETO_PREENCHIMENTO = 0.55;
const PESO_TRACO = 1.5;

/** Opacidade de preenchimento de uma superficie, a partir da escala antiga. */
function preencher(base: number): string {
  return Math.min(TETO_PREENCHIMENTO, base * PESO_PREENCHIMENTO).toFixed(2);
}

/*
 * Os tracos ja grossos (o corpo do boneco, 17; a linha do tempo, 10)
 * ficam fora: eles ja sao superficie, engrossar vira borrao.
 */
function engrossar(base: number): number {
  return base > 7 ? base : Math.round(base * PESO_TRACO * 10) / 10;
}


/** Arredonda para o SVG não carregar 14 casas decimais. */
function n(valor: number): string {
  return Number(valor.toFixed(2)).toString();
}

/* ------------------------------------------------------------------ */
/* Proporção — "7 em cada 10", "70%"                                   */
/* ------------------------------------------------------------------ */

/**
 * A grade das bolinhas. Vive fora do `marcacao` porque os tweens também
 * precisam do raio: eles animam o atributo `r`, não a escala.
 */
/**
 * Um boneco de pau, de pe no chao.
 *
 * Isto existe desde 22/12, e substituiu as bolinhas da proporcao. O
 * pedido foi direto: "eu quero que traga imagem do cliente, em vez de
 * bolinhas". A referencia que ele mandou junto e um reel inteiro feito
 * de bonecos de pau acesos sobre um chao com reflexo — e a diferenca
 * entre aquilo e o nosso nao era tecnica, era de vocabulario: circulo
 * nao e gente, e "7 em cada 10 CLIENTES" desenhado com circulo nao diz
 * que sao pessoas indo embora.
 *
 * As proporcoes saem todas de `altura`, para o boneco escalar inteiro
 * sem precisar de transform:
 *
 *   cabeca   raio 0,13 — centro em chao - 0,87
 *   tronco   de 0,74 a 0,40 acima do chao
 *   pernas   do fim do tronco ate o chao, abertas 0,16 para cada lado
 *   bracos   de 0,68 ate 0,46, abertos 0,17
 *
 * `aceso` e o que separa quem conta de quem e cenario. Aceso vai na cor
 * de destaque com brilho; apagado fica no traco claro a 26%. E assim
 * que a referencia dirige o olho: ela nao troca o desenho, ela acende
 * um dos bonecos que ja estavam la.
 */
function boneco(id: string, cx: number, chao: number, altura: number, aceso: boolean): string {
  const r = altura * 0.13;
  const cabeca = chao - altura + r;
  const ombro = chao - altura * 0.74;
  const quadril = chao - altura * 0.4;
  const braco = altura * 0.17;
  const perna = altura * 0.16;
  const traco = Math.max(3, altura * 0.075);
  const cor = aceso ? DESTAQUE : CLARO;

  /*
   * O brilho e metade do motivo de a referencia parecer produzida e o
   * nosso parecer clipart: la o boneco aceso tem halo e o apagado nao.
   * `drop-shadow` segue o traco (ao contrario de `box-shadow`, que
   * seguiria a caixa) e nao anima, entao o render e deterministico.
   *
   * O raio passa por `--halo`, que e o `brilho` do look. Sem isso o
   * campo mentia: ele dizia controlar os halos, valia para o cenario e
   * nao chegava aqui. O fallback 1 mantem o comportamento de antes para
   * qualquer composicao que nao declare a variavel.
   */
  const brilho = aceso
    ? `;filter:drop-shadow(0 0 calc(${n(altura * 0.06)}px * var(--halo, 1)) ${DESTAQUE})`
    : "";

  return `<g id="${id}" opacity="${aceso ? 1 : 0.26}" style="stroke:${cor};fill:none${brilho}" stroke-width="${n(
    traco,
  )}" stroke-linecap="round">
            <circle cx="${n(cx)}" cy="${n(cabeca)}" r="${n(r)}" />
            <path d="M${n(cx)} ${n(ombro)} V${n(quadril)}" />
            <path d="M${n(cx - braco)} ${n(chao - altura * 0.46)} L${n(cx)} ${n(
    chao - altura * 0.68,
  )} L${n(cx + braco)} ${n(chao - altura * 0.46)}" />
            <path d="M${n(cx - perna)} ${n(chao)} L${n(cx)} ${n(quadril)} L${n(
    cx + perna,
  )} ${n(chao)}" />
          </g>`;
}

/**
 * A fileira de gente da proporcao.
 *
 * Dez bonecos nao cabem numa linha so em 660 de viewBox — cinco por
 * linha, duas linhas, como as bolinhas ja faziam. A altura sai do menor
 * entre o passo horizontal e a linha, para o boneco nunca encostar no
 * vizinho nem estourar a faixa.
 */
function fileiraDeGente(todo: number) {
  const porLinha = todo > 6 ? Math.ceil(todo / 2) : todo;
  const linhas = Math.ceil(todo / porLinha);
  const passo = MOTIVO_LARGURA / porLinha;
  const alturaLinha = MOTIVO_ALTURA / linhas;
  const altura = Math.min(passo * 1.55, alturaLinha * 0.76);
  /* O chao de cada linha: o boneco fica de pe EM cima dele. */
  const chao = (i: number) =>
    (MOTIVO_ALTURA - alturaLinha * linhas) / 2 + alturaLinha * (i + 1) - alturaLinha * 0.12;

  return { porLinha, linhas, passo, altura, chao };
}

const proporcao: Motivo = {
  id: "proporcao",

  marcacao: (p, { parte = 7, todo = 10 }) => {
    const { porLinha, linhas, passo, altura, chao } = fileiraDeGente(todo);

    /*
     * O chao vem antes da gente no documento, para a gente ficar por
     * cima dele. Ele e o que faz a fileira ler como lugar em vez de
     * lista: na referencia e uma linha fina com reflexo, e o reflexo e
     * so a mesma linha mais apagada logo abaixo.
     */
    const chaos = Array.from({ length: linhas }, (_, l) => {
      const y = chao(l);
      return `<path d="M0 ${n(y)} H${n(MOTIVO_LARGURA)}" style="stroke:${CLARO};fill:none" stroke-width="${engrossar(2)}" opacity="0.2" />`;
    }).join("\n          ");

    const gente = Array.from({ length: todo }, (_, i) =>
      boneco(
        `${p}b${i}`,
        (i % porLinha) * passo + passo / 2,
        chao(Math.floor(i / porLinha)),
        altura,
        i < parte,
      ),
    ).join("\n          ");

    return `${chaos}\n          ${gente}`;
  },

  tweens: (p, inicio, duracao, { parte = 7, todo = 10 }) => {
    // As cheias acendem uma a uma, no ritmo da fala; as vazias já estão lá.
    const janela = Math.min(duracao * 0.55, 1.6);
    const passo = parte > 1 ? janela / parte : 0;
    const { altura } = fileiraDeGente(todo);

    return Array.from({ length: todo }, (_, i) => {
      if (i >= parte) {
        return `  tl.fromTo("#${p}b${i}", { opacity: 0 }, { opacity: 0.26, duration: 0.3, ease: "none", immediateRender: false }, ${(
          inicio + 0.1
        ).toFixed(3)});`;
      }

      /*
       * O boneco SOBE para o lugar: translacao pura, sem escala.
       *
       * A primeira tentativa foi `scaleY` com `svgOrigin` nos pes, para
       * ele crescer do chao. Renderizou com os bonecos acesos flutuando
       * uma altura inteira acima da linha do chao, enquanto os apagados
       * — que so tem tween de opacidade — ficavam no lugar certo. Ou
       * seja: a escala em si deslocava o grupo. Translacao nao tem
       * origem, entao nao ha o que errar, e e a mesma licao das
       * bolinhas antigas por outro caminho.
       */
      return `  tl.fromTo("#${p}b${i}", { opacity: 0, y: ${n(
        altura * 0.22,
      )} }, { opacity: 1, y: 0, duration: 0.38, ease: "back.out(1.6)", immediateRender: false }, ${(
        inicio +
        0.25 +
        i * passo
      ).toFixed(3)});`;
    })
      .join("\n")
;
  },
};

/*
 * "30 dias" -> { numero: 30, resto: " dias" }. Devolve null quando o
 * rótulo não começa com número, e aí ele é escrito de uma vez, sem subir.
 */
function contagem(rotulo: string): { numero: number; resto: string } | null {
  const achado = /^(\d[\d.]*)(.*)$/.exec(rotulo.trim());
  if (!achado) return null;
  const numero = Number(achado[1].replace(/\./g, ""));
  if (!Number.isFinite(numero) || numero <= 0) return null;
  return { numero, resto: achado[2] };
}

/* ------------------------------------------------------------------ */
/* Linha de tempo — "15 dias", "em 3 meses"                            */
/* ------------------------------------------------------------------ */

/** Unidades que um mostrador sabe mostrar. Dia nao cabe num relogio. */
const UNIDADE_DE_RELOGIO = /\b(segundos?|minutos?|horas?)\b/;

const RELOGIO_CENTRO_Y = 375;
/*
 * 235 desde 22/12, era 185. Medindo o alcance do desenho no quadro, o
 * mostrador ia de x=271 a x=809 de 1080 — metade da largura, enquanto a
 * gente da proporcao e as barras da lista vao de 61 a 1019. Num quadro
 * vertical isso e area vazia dos dois lados. Com 235 o mostrador ocupa
 * 198..880 e a altura vai de 140 a 610 do viewBox, dentro dos 620.
 */
const RELOGIO_RAIO = 235;

/** Quantas horas o rotulo vale, para girar os ponteiros. */
function emHoras(numero: number, resto: string): number {
  if (/\bsegundos?\b/.test(resto)) return numero / 3600;
  if (/\bminutos?\b/.test(resto)) return numero / 60;
  return numero;
}

/**
 * Um contador que sobe sem depender de callback nenhum.
 *
 * O contador antigo era um `onUpdate` reescrevendo o texto a cada
 * quadro, e o comentario dele dizia que o GSAP dispara o callback
 * tambem quando a linha do tempo e buscada. **Nao dispara.** Medido na
 * propria composicao:
 *
 *   tl.seek(9.4) .......... "0 horas"   <= o contador parado no zero
 *   tl.seek(9.4, false) ... "12 horas"
 *   tl.progress(...) ...... "12 horas"
 *
 * `seek()` tem `suppressEvents = true` por padrao, e quem busca a linha
 * do tempo sem passar o segundo argumento nunca ve o numero andar. Como
 * nao da para garantir daqui como o renderizador busca, a resposta e
 * nao depender disso: os valores sao DESENHADOS, um `<text>` para cada
 * degrau, e o que anima e a opacidade — propriedade comum, que todo
 * seek renderiza.
 *
 * Dez degraus e o teto porque "1.569" com um texto por unidade seriam
 * 1.570 elementos; com dez, o numero sobe de 157 em 157, que a essa
 * velocidade le igual.
 */
/*
 * "1 horas" apareceu num video gerado, aos 7s: o degrau 1 de um contador
 * que vai a 12 herdava o plural do rotulo. "meses" perde "es"; o resto
 * perde o "s" e pronto, porque as unidades do `UNIDADES_DE_TEMPO` sao
 * todas regulares.
 */
function singular(resto: string): string {
  if (/eses$/.test(resto)) return resto.replace(/eses$/, "es");
  return resto.replace(/s$/, "");
}

function contadorEmPassos(
  id: string,
  x: number,
  y: number,
  conta: { numero: number; resto: string },
  tamanho: number,
  inicio: number,
  corrida: number,
): { marcacao: string; tweens: string } {
  const passos = Math.max(1, Math.min(conta.numero, 10));
  const valores = Array.from({ length: passos + 1 }, (_, k) =>
    Math.round((conta.numero * k) / passos),
  );
  const quando = (k: number) => inicio + (corrida * k) / passos;

  const marcacao = valores
    .map(
      (v, k) =>
        `<text id="${id}p${k}" x="${n(x)}" y="${n(
          y,
        )}" style="fill:${DESTAQUE}" font-size="${n(
          tamanho,
        )}" font-weight="800" text-anchor="middle" opacity="0">${v.toLocaleString(
          "pt-BR",
        )}${v === 1 ? singular(conta.resto) : conta.resto}</text>`,
    )
    .join("\n          ");

  const tweens = valores
    .flatMap((_, k) => {
      const linhas = [
        `  tl.fromTo("#${id}p${k}", { opacity: 0 }, { opacity: 1, duration: 0.01, ease: "steps(1)", immediateRender: false }, ${quando(
          k,
        ).toFixed(3)});`,
      ];
      if (k < valores.length - 1) {
        linhas.push(
          `  tl.to("#${id}p${k}", { opacity: 0, duration: 0.01, ease: "steps(1)" }, ${quando(
            k + 1,
          ).toFixed(3)});`,
        );
      }
      return linhas;
    })
    .join("\n");

  return { marcacao, tweens };
}

/**
 * Um ponteiro que gira em volta do proprio eixo, sem `svgOrigin`.
 *
 * Esta e a terceira vez que a origem de transform morde neste arquivo,
 * e na terceira ela foi MEDIDA em vez de adivinhada. Rodando o mesmo
 * `rotation: -25` no ponteiro, lendo a matriz que sai:
 *
 *   padrao .................. matrix(...,  49.9, -78.3)
 *   transformOrigin 0px 0px . matrix(...,  49.9, -78.3)
 *   svgOrigin "330 370" ..... matrix(..., -125.5, 174.1)
 *   transformOrigin 50% 50% . matrix(...,    0,     0)   <= rotacao pura
 *
 * Ou seja: o padrao do GSAP aqui gira em volta do CANTO da bbox, nao do
 * centro. Era isso que deslocava o boneco uma altura inteira quando a
 * entrada dele era `scaleY` (ele escalava a partir do canto de cima), e
 * e por isso que `svgOrigin` tambem errou la: o ponto e lido no espaco
 * da raiz, e estes ponteiros moram dentro de um grupo ja transladado.
 *
 * Entao: `transformOrigin: "50% 50%"` SEMPRE, explicito, mais um
 * CIRCULO INVISIVEL centrado no eixo dentro do grupo que gira.
 * `getBBox` e geometria, nao pintura, entao o circulo entra na conta
 * sem fill nem stroke e deixa a bbox simetrica — com isso "50% 50%"
 * cai exatamente no eixo do ponteiro.
 */
function ponteiro(id: string, comprimento: number, espessura: number): string {
  return `<g id="${id}">
              <circle cx="0" cy="0" r="${n(comprimento)}" fill="none" stroke="none" />
              <path d="M0 0 V${n(-comprimento)}" style="stroke:${DESTAQUE};fill:none" stroke-width="${n(
                espessura,
              )}" stroke-linecap="round" />
            </g>`;
}

/**
 * O mostrador: aro, marcas e dois ponteiros.
 *
 * E o desenho que a referencia usa como momento principal — o relogio
 * de parede andando de 09:00 para 15:27 — e o que estava aqui no lugar
 * dele era um trilho de 10px de espessura numa faixa de 80 pontos
 * dentro de uma area de 620. O trilho nao estava errado, estava
 * pequeno: ele foi desenhado para a area antiga, de 420, e nunca foi
 * refeito quando ela virou 620.
 */
function mostrador(p: string): string {
  const marcas = Array.from({ length: 12 }, (_, i) => {
    const ang = (i * Math.PI) / 6;
    const quarto = i % 3 === 0;
    // Proporcionais ao raio: com recuos fixos, crescer o mostrador deixava
    // as marcas curtas demais para o aro.
    const de = RELOGIO_RAIO * (quarto ? 0.75 : 0.835);
    const ate = RELOGIO_RAIO * 0.925;
    return `<path d="M${n(Math.sin(ang) * de)} ${n(-Math.cos(ang) * de)} L${n(
      Math.sin(ang) * ate,
    )} ${n(-Math.cos(ang) * ate)}" style="stroke:${CLARO};fill:none" stroke-width="${
      quarto ? 11 : 6
    }" stroke-linecap="round" opacity="${quarto ? 0.5 : 0.28}" />`;
  }).join("\n              ");

  /*
   * O `translate` fica no PAI, e o grupo que o GSAP anima nao tem
   * transform nenhum seu. Com o translate no proprio elemento animado,
   * o tween da entrada reescrevia o atributo inteiro e devolvia
   * `matrix(1,0,0,1,311.5,351.5)` no lugar de `translate(330 370)` — o
   * mostrador nascia 18,5 pontos fora do lugar e ficava la.
   *
   * Mesmo com o translate no pai, a entrada em ESCALA ainda deixava
   * -18,5 (= -0,1 x 185, o raio): com `scale` o GSAP continuou medindo
   * a origem pelo canto da bbox, mesmo com `transformOrigin: "50% 50%"`
   * declarado — ao contrario de `rotation`, que obedece. Entao a
   * entrada aqui e translacao, como a do boneco e a da legenda. Escala
   * em SVG, neste arquivo, ja custou tres depuracoes: nao use.
   */
  return `<g transform="translate(${n(MOTIVO_LARGURA / 2)} ${n(RELOGIO_CENTRO_Y)})">
            <g id="${p}mostrador" opacity="0">
              <circle cx="0" cy="0" r="${n(
                RELOGIO_RAIO,
              )}" style="fill:${DESTAQUE};stroke:${DESTAQUE}" fill-opacity="${preencher(0.05)}" stroke-width="${engrossar(7)}" stroke-opacity="0.55" />
              ${marcas}
              ${ponteiro(`${p}hora`, RELOGIO_RAIO * 0.52, 19)}
              ${ponteiro(`${p}minuto`, RELOGIO_RAIO * 0.82, 13)}
              <circle cx="0" cy="0" r="17" style="fill:${DESTAQUE}" />
            </g>
          </g>`;
}

const tempo: Motivo = {
  id: "tempo",

  marcacao: (p, { rotulos = [] }) => {
    const rotulo = rotulos[0] ?? "";
    const conta = contagem(rotulo);
    const comRelogio = Boolean(conta && UNIDADE_DE_RELOGIO.test(conta.resto));

    /*
     * Com relogio o rotulo vira MOSTRADOR DIGITAL em cima, numa caixa,
     * como na referencia: o numero correndo ali e o relogio andando
     * embaixo dizem a mesma coisa de dois jeitos ao mesmo tempo.
     */
    if (comRelogio) {
      return `<rect x="${n((MOTIVO_LARGURA - 340) / 2)}" y="0" width="340" height="96" rx="26"
            style="fill:${DESTAQUE};stroke:${DESTAQUE}" fill-opacity="0.08" stroke-width="${engrossar(3)}" stroke-opacity="0.5" opacity="0" id="${p}caixa" />
          <g id="${p}rot">${
            contadorEmPassos(`${p}c`, MOTIVO_LARGURA / 2, 66, conta!, 62, 0, 1).marcacao
          }</g>
          ${mostrador(p)}`;
    }

    const y = MOTIVO_ALTURA / 2;

    return `<line x1="0" y1="${n(y)}" x2="${n(MOTIVO_LARGURA)}" y2="${n(
      y,
    )}" style="stroke:${CLARO}" stroke-width="${engrossar(4)}" opacity="0.2" stroke-linecap="round" />
          <line id="${p}trilho" x1="0" y1="${n(y)}" x2="${n(MOTIVO_LARGURA)}" y2="${n(
            y,
          )}" style="stroke:${DESTAQUE}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${n(
            MOTIVO_LARGURA,
          )}" stroke-dashoffset="${n(MOTIVO_LARGURA)}" />
          <circle id="${p}ponta" cx="0" cy="${n(y)}" r="22" style="fill:${DESTAQUE}" />
          ${
            rotulo
              ? `<text id="${p}rot" x="${n(MOTIVO_LARGURA / 2)}" y="${n(
                  y - 60,
                )}" style="fill:${DESTAQUE}" font-size="72" font-weight="800" text-anchor="middle">${
                  contagem(rotulo) ? `0${contagem(rotulo)!.resto}` : rotulo
                }</text>`
              : ""
          }`;
  },

  tweens: (p, inicio, duracao, { rotulos = [] }) => {
    /*
     * A corrida fecha bem antes do corte, não em cima dele. Medido num
     * render: com 80% da cena o contador chegava a 60 a 0,4s do fim e o
     * número final — que é o que a pessoa precisa ler — passava voando.
     * O trilho e a ponta andam na mesma conta, senão o número fecharia
     * com a bolinha ainda no meio do caminho.
     */
    const corrida = Math.min(duracao * 0.6, 1.8);
    const conta0 = contagem(rotulos[0] ?? "");
    const comRelogio = Boolean(conta0 && UNIDADE_DE_RELOGIO.test(conta0.resto));

    const linhas: string[] = comRelogio
      ? (() => {
          const horas = emHoras(conta0!.numero, conta0!.resto);
          /*
           * O ponteiro dos minutos da uma volta por hora e o das horas
           * uma volta por doze. Doze voltas em um segundo e meio viram
           * borrao, e e justamente isso que a referencia faz: o tempo
           * passando rapido demais e o que a frase esta dizendo. O teto
           * de doze voltas existe so para "48 horas" nao virar ruido.
           */
          const grausMinuto = Math.min(horas * 360, 4320);
          const grausHora = (horas / 12) * 360;

          return [
            `  tl.fromTo("#${p}caixa", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.36, ease: "power2.out", immediateRender: false }, ${(
              inicio + 0.1
            ).toFixed(3)});`,
            `  tl.fromTo("#${p}mostrador", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.44, ease: "back.out(1.4)", immediateRender: false }, ${(
              inicio + 0.16
            ).toFixed(3)});`,
            `  tl.fromTo("#${p}minuto", { rotation: 0 }, { rotation: ${n(
              grausMinuto,
            )}, duration: ${corrida.toFixed(
              3,
            )}, ease: "power1.inOut", transformOrigin: "50% 50%", immediateRender: false }, ${(
              inicio + 0.3
            ).toFixed(3)});`,
            `  tl.fromTo("#${p}hora", { rotation: 0 }, { rotation: ${n(
              grausHora,
            )}, duration: ${corrida.toFixed(
              3,
            )}, ease: "power1.inOut", transformOrigin: "50% 50%", immediateRender: false }, ${(
              inicio + 0.3
            ).toFixed(3)});`,
          ];
        })()
      : [
      // strokeDashoffset, não drawSVG: o DrawSVGPlugin é do clube pago do
      // GSAP e não vem no pacote livre que a composição carrega.
      `  tl.fromTo("#${p}trilho", { strokeDashoffset: ${n(
        MOTIVO_LARGURA,
      )} }, { strokeDashoffset: 0, duration: ${corrida.toFixed(
        3,
      )}, ease: "power1.inOut", immediateRender: false }, ${(inicio + 0.2).toFixed(3)});`,
      `  tl.fromTo("#${p}ponta", { x: 0 }, { x: ${n(
        MOTIVO_LARGURA,
      )}, duration: ${corrida.toFixed(3)}, ease: "power1.inOut", immediateRender: false }, ${(
        inicio + 0.2
      ).toFixed(3)});`,
        ];

    if (rotulos[0]) {
      linhas.push(
        `  tl.fromTo("#${p}rot", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out", immediateRender: false }, ${(
          inicio + 0.3
        ).toFixed(3)});`,
      );

      /*
       * O número sobe de zero junto com o trilho. O texto é reescrito a
       * cada quadro por onUpdate — GSAP dispara o callback também quando a
       * linha do tempo é buscada, que é como o render anda.
       */
      const conta = contagem(rotulos[0]);
      if (conta && comRelogio) {
        linhas.push(
          contadorEmPassos(`${p}c`, 0, 0, conta, 62, inicio + 0.3, corrida).tweens,
        );
      } else if (conta) {
        linhas.push(
          `  { const alvo${p} = { v: 0 }; tl.to(alvo${p}, { v: ${conta.numero}, duration: ${corrida.toFixed(
            3,
          )}, ease: "power1.out", immediateRender: false, onUpdate: () => { const e = document.getElementById("${p}rot"); if (e) e.textContent = Math.round(alvo${p}.v).toLocaleString("pt-BR") + ${JSON.stringify(
            conta.resto,
          )}; } }, ${(inicio + 0.3).toFixed(3)}); }`,
        );
      }
    }

    return linhas.join("\n");
  },
};

/* ------------------------------------------------------------------ */
/* Crescimento ou queda — "dobra", "cai pela metade"                   */
/* ------------------------------------------------------------------ */

const barras: Motivo = {
  id: "barras",

  marcacao: (p) => {
    const quantas = 5;
    const vao = 26;
    const largura = (MOTIVO_LARGURA - vao * (quantas - 1)) / quantas;

    return Array.from({ length: quantas }, (_, i) => {
      const x = i * (largura + vao);
      const forte = i === quantas - 1;

      /*
       * A barra nasce deitada no chão — altura 0, encostada na base — e é
       * o tween que a levanta. Guardar a altura final aqui, como era
       * antes, fazia as cinco barras aparecerem inteiras nos 0,2s entre o
       * começo da cena e o começo do tween, e só então desabarem para
       * crescer de novo. A altura de cada uma está no tween.
       */
      return `<rect id="${p}r${i}" x="${n(x)}" y="${n(MOTIVO_ALTURA)}" width="${n(
        largura,
      )}" height="0" rx="12" style="fill:${forte ? DESTAQUE : CLARO}" opacity="${
        forte ? 1 : 0.22
      }" />`;
    }).join("\n          ");
  },

  tweens: (p, inicio, duracao) => {
    const quantas = 5;
    const janela = Math.min(duracao * 0.6, 1.8);

    return Array.from({ length: quantas }, (_, i) => {
      const altura = MOTIVO_ALTURA * (0.26 + i * 0.17);
      const y = MOTIVO_ALTURA - altura;

      /*
       * `attr`, não `scaleY`. O scaleY com transformOrigin em porcentagem
       * jogava a barra inteira para cima da própria altura — o gráfico
       * subia por cima do texto. É a mesma armadilha das bolinhas da
       * proporção, e ela só ficou visível quando a caixa do motivo deixou
       * de ser 1:1 com o viewBox: enquanto 660×420 de desenho ocupavam
       * 660×420 de tela, o erro de unidade dava zero.
       *
       * Mexer em y e height não envolve transform nenhum: a barra cresce
       * do chão para cima porque a base fica parada em MOTIVO_ALTURA.
       */
      return `  tl.fromTo("#${p}r${i}", { attr: { y: ${n(MOTIVO_ALTURA)}, height: 0 } }, { attr: { y: ${n(
        y,
      )}, height: ${n(
        altura,
      )} }, duration: 0.42, ease: "power3.out", immediateRender: false }, ${(
        inicio + 0.2 + (i * janela) / quantas
      ).toFixed(3)});`;
    })
      .join("\n")
;
  },
};

/* ------------------------------------------------------------------ */
/* Etapas — "primeiro", "depois", "o passo seguinte"                   */
/* ------------------------------------------------------------------ */

const RAIO_ETAPA = 42;

const etapas: Motivo = {
  id: "etapas",

  marcacao: (p) => {
    const quantas = 3;
    const y = MOTIVO_ALTURA / 2;
    const passo = MOTIVO_LARGURA / quantas;
    const raio = RAIO_ETAPA;

    return Array.from({ length: quantas }, (_, i) => {
      const cx = passo * i + passo / 2;
      const linha =
        i < quantas - 1
          ? `<line id="${p}l${i}" x1="${n(cx + raio)}" y1="${n(y)}" x2="${n(
              cx + passo - raio,
            )}" y2="${n(y)}" style="stroke:${DESTAQUE}" stroke-width="${engrossar(4)}" opacity="0.4" />`
          : "";
      return `<circle id="${p}c${i}" cx="${n(cx)}" cy="${n(y)}" r="${n(
        raio,
      )}" fill="none" style="stroke:${DESTAQUE}" stroke-width="${engrossar(5)}" />
          <text id="${p}t${i}" x="${n(cx)}" y="${n(
            y + 16,
          )}" style="fill:${CLARO}" font-size="44" font-weight="800" text-anchor="middle">${i + 1}</text>
          ${linha}`;
    }).join("\n          ");
  },

  tweens: (p, inicio, duracao) => {
    const quantas = 3;
    const janela = Math.min(duracao * 0.6, 1.8);
    const linhas: string[] = [];

    for (let i = 0; i < quantas; i += 1) {
      const quando = inicio + 0.2 + (i * janela) / quantas;
      linhas.push(
        // Pelo raio, não por escala: ver a nota em `proporcao`.
        `  tl.fromTo("#${p}c${i}", { attr: { r: ${n(
          RAIO_ETAPA * 0.4,
        )} }, opacity: 0 }, { attr: { r: ${n(
          RAIO_ETAPA,
        )} }, opacity: 1, duration: 0.36, ease: "back.out(2)", immediateRender: false }, ${quando.toFixed(
          3,
        )});`,
      );
      linhas.push(
        `  tl.fromTo("#${p}t${i}", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none", immediateRender: false }, ${(
          quando + 0.1
        ).toFixed(3)});`,
      );
    }

    return linhas.filter(Boolean).join("\n");
  },
};

/* ------------------------------------------------------------------ */
/* Alerta — "não é normal", "o risco", "cuidado"                       */
/* ------------------------------------------------------------------ */

/*
 * O alerta precisa ter presença: com raio 92 o "!" saía do tamanho de um
 * ícone num quadro de 1080 de largura, e o disco atrás dele, a 14% de
 * opacidade, simplesmente não aparecia. A onda abre até 1,55× o raio
 * para não estourar a altura da área do motivo.
 */
/*
 * O teto dos dois números juntos é a meia-altura da área do motivo, 210:
 * é até onde a onda pode abrir sem ser cortada. Antes o raio era 128 com
 * a onda a 1,55× (198), e sobrava folga de ar e faltava disco — do lado
 * de uma cena com ícone solto de 360 de lado, o alerta parecia a figura
 * pequena da série. Com a onda abrindo menos, o disco cresce 23% e o
 * conjunto continua cabendo: 158 × 1,32 = 208,6.
 */
const RAIO_ALERTA = 158;
const ABERTURA_ONDA = 1.32;

/** Lado do ícone de assunto quando ele vai para dentro do disco. */
const LADO_ALERTA = 180;

const alerta: Motivo = {
  id: "alerta",

  marcacao: (p, { icone }) => {
    const cx = MOTIVO_LARGURA / 2;
    const cy = MOTIVO_ALTURA / 2;

    /*
     * Quando a frase diz de que ASSUNTO se trata, o desenho dele vai para
     * dentro do disco, no lugar do "!". O alerta continua sendo o alerta
     * — anel pulsando, disco aceso —, mas em vez de um ponto de exclamação
     * genérico o espectador vê um dente, uma chave, um contrato. É a
     * diferença entre "cuidado com alguma coisa" e "cuidado com isto".
     */
    const miolo = icone
      ? `<g id="${p}assunto">${desenharIcone(
          icone,
          cx - LADO_ALERTA / 2,
          cy - LADO_ALERTA / 2,
          LADO_ALERTA,
        )}</g>`
      : `<path id="${p}sinal" d="M ${n(cx)} ${n(cy - 64)} L ${n(cx)} ${n(
          cy + 11,
        )}" style="stroke:${DESTAQUE}" stroke-width="17" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
          <circle id="${p}ponto" cx="${n(cx)}" cy="${n(cy + 56)}" r="11" style="fill:${DESTAQUE}" />`;

    return `<circle id="${p}onda2" cx="${n(cx)}" cy="${n(cy)}" r="${RAIO_ALERTA}" fill="none" style="stroke:${DESTAQUE}" stroke-width="${engrossar(3)}" opacity="0" />
          <circle id="${p}onda1" cx="${n(cx)}" cy="${n(cy)}" r="${RAIO_ALERTA}" fill="none" style="stroke:${DESTAQUE}" stroke-width="${engrossar(3)}" opacity="0" />
          <circle id="${p}disco" cx="${n(cx)}" cy="${n(cy)}" r="${RAIO_ALERTA}" style="fill:${DESTAQUE}" opacity="0.14" />
          ${miolo}`;
  },

  tweens: (p, inicio, duracao, { icone }) => {
    const linhas = [
      /*
       * Pelo raio, não por escala: ver a nota em `proporcao`.
       *
       * E começa um pouco depois do início da cena, não nele: com o tween
       * exatamente em t=inicio, o primeiro quadro da cena já é o estado
       * "de" (disco invisível) — e quando a cena é a primeira, esse quadro
       * é a miniatura do vídeo no feed, que sairia com o "!" solto.
       */
      `  tl.fromTo("#${p}disco", { attr: { r: ${n(
        RAIO_ALERTA * 0.6,
      )} }, opacity: 0 }, { attr: { r: ${RAIO_ALERTA} }, opacity: 0.14, duration: 0.4, ease: "back.out(1.6)", immediateRender: false }, ${(
        inicio + 0.05
      ).toFixed(3)});`,
    ];

    // O miolo do disco: o assunto se desenhando, ou o "!" de sempre.
    if (icone) {
      linhas.push(desenharTraco(`#${p}assunto`, inicio + 0.2, duracao));
    } else {
      linhas.push(
        // Traço que se desenha de cima para baixo, não scaleY: escala com
        // origem em porcentagem sobre SVG desloca o elemento.
        `  tl.fromTo("#${p}sinal", { strokeDashoffset: 100, opacity: 0 }, { strokeDashoffset: 0, opacity: 1, duration: 0.3, ease: "power3.out", immediateRender: false }, ${(
          inicio + 0.18
        ).toFixed(3)});`,
        `  tl.fromTo("#${p}ponto", { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none", immediateRender: false }, ${(
          inicio + 0.42
        ).toFixed(3)});`,
      );
    }

    /*
     * Duas ondas defasadas em vez de repeat: -1. Repetição infinita é
     * proibida — o render busca frame a frame e uma animação sem fim não
     * tem estado definido em cada instante.
     */
    const ondas = Math.max(1, Math.min(Math.floor(duracao / 1.3), 3));
    for (let i = 0; i < ondas; i += 1) {
      const quando = inicio + 0.3 + i * 1.3;
      linhas.push(
        `  tl.fromTo("#${p}onda${(i % 2) + 1}", { attr: { r: ${n(
          RAIO_ALERTA * 0.8,
        )} }, opacity: 0.55 }, { attr: { r: ${n(
          RAIO_ALERTA * ABERTURA_ONDA,
        )} }, opacity: 0, duration: 1.2, ease: "power2.out", immediateRender: false }, ${quando.toFixed(
          3,
        )});`,
      );
    }

    return linhas.join("\n");
  },
};

/* ------------------------------------------------------------------ */
/* Rótulos dentro do desenho                                           */
/* ------------------------------------------------------------------ */

/*
 * Palavra da frase virando rótulo de figura. Vale a pena separar porque
 * caixa vazia não diz nada: a comparação desenhava dois retângulos e uma
 * seta, e quem assistia não sabia o que estava sendo comparado.
 */
function primeirasPalavras(trecho: string, quantas: number): string {
  return trecho
    .trim()
    .split(/\s+/)
    .slice(0, quantas)
    .join(" ")
    .replace(/^[^\p{L}\d]+|[.,;:!?]+$/gu, "");
}

/** Quebra o rótulo em no máximo duas linhas, sem cortar palavra. */
function emDuasLinhas(rotulo: string, porLinha: number): string[] {
  const palavras = rotulo.split(/\s+/).filter(Boolean);
  const linhas: string[] = [];
  for (const palavra of palavras) {
    const atual = linhas[linhas.length - 1];
    if (atual && (atual + " " + palavra).length <= porLinha) {
      linhas[linhas.length - 1] = atual + " " + palavra;
    } else {
      linhas.push(palavra);
    }
  }
  return linhas.slice(0, 2);
}

/** Texto do roteiro indo para dentro de SVG: `<` e `&` precisam virar entidade. */
function seguro(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function maiuscularInicial(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/* ------------------------------------------------------------------ */
/* Comparação — "antes e depois", "em vez de"                          */
/* ------------------------------------------------------------------ */

const comparacao: Motivo = {
  id: "comparacao",

  marcacao: (p, dados) => {
    /*
     * As caixas usam a largura INTEIRA. Até 22/12 paravam em 496 para
     * manter o rótulo da direita fora do trilho de botões do TikTok, e
     * medindo o render ficou claro que essa troca estava errada por dois
     * motivos.
     *
     * O primeiro é geométrico: o trilho come x>780 do quadro **abaixo de
     * y=840**, e o rótulo mora no ALTO do cartão — em y=434..492 do
     * quadro, 350 pontos acima da faixa que o app cobre. O cap protegia
     * de um trilho que não chega onde o texto está. O que descia até lá
     * era só a forma do cartão, como já acontece com a gente da proporção.
     *
     * O segundo foi medido no vídeo gerado: o pixel mais claro da faixa
     * direita (290px) era 143 de 255, contra 232 no resto. Um quarto do
     * quadro era fundo. Área vazia não se justifica por "o app cobre".
     *
     * De quebra isso conserta um estouro: com 220 de largura, "Automatize
     * a" a 36px encostava nas duas bordas do cartão.
     */
    const largura = (MOTIVO_LARGURA - 56) / 2;
    const altura = MOTIVO_ALTURA * 0.78;
    const y = (MOTIVO_ALTURA - altura) / 2;

    /*
     * As caixas levam o texto que a frase comparou. Sem isso o motivo era
     * dois retangulos vazios ligados por um tracinho: desenho que nao
     * dizia o que estava de um lado nem do outro, a cena mais pobre do
     * video. Quando a frase nao entrega os dois lados (gatilhos como
     * "enquanto", "diferente"), as caixas seguem vazias.
     */
    const rotular = (rotulo: string | undefined, centro: number, cor: string, id: string) => {
      if (!rotulo) return "";
      /*
       * PENDENTE: o rotulo da direita ainda e reprovado no "YouTube
       * Shorts (right edge)" — e so nele, e so neste motivo. Tentei
       * baixar de 14 para 11 caracteres por linha e NAO resolveu: o
       * limite do Shorts e mais apertado que isso. O caminho que falta
       * nao e estreitar o texto, e recuar as duas caixas para dentro do
       * viewBox, o que mexe na composicao do motivo inteiro.
       */
      const linhas = emDuasLinhas(rotulo, 14);
      /*
       * O corpo cede antes da borda. A 36px cada caractere come uns 19
       * pontos, entao 14 deles sao 266 num cartao de 302 — passa raspando.
       * Acima disso encolhe em vez de estourar.
       */
      const maior = linhas.reduce((m, linha) => Math.max(m, linha.length), 0);
      const corpoRotulo = maior > 13 ? 30 : maior > 11 ? 34 : 38;

      /*
       * O rótulo fica no ALTO da caixa, não no meio dela. Centralizado, a
       * segunda linha caía em y=1250 do quadro, debaixo da legenda do
       * app. No alto ele funciona como título do cartão, e o retângulo
       * inteiro continua sendo a massa que preenche o quadro embaixo.
       */
      return `<text id="${id}" x="${n(centro)}" text-anchor="middle"
            style="fill:${cor}" font-size="${n(corpoRotulo)}" font-weight="700"
            dominant-baseline="middle" opacity="0">${linhas
              .map(
                (linha, i) =>
                  `<tspan x="${n(centro)}" y="${n(
                    y + corpoRotulo + 8 + i * (corpoRotulo + 6),
                  )}">${seguro(linha)}</tspan>`,
              )
              .join("")}</text>`;
    };

    return `<rect id="${p}esq" x="0" y="${n(y)}" width="${n(largura)}" height="${n(
      altura,
    )}" rx="20" fill="none" style="stroke:${CLARO}" stroke-width="${engrossar(4)}" opacity="0.3" />
          <!--
            fill-opacity, não opacity: o tween de entrada leva o opacity do
            elemento a 1, e com o preenchimento preso nele o retângulo
            terminava como um bloco laranja maciço no meio do quadro. A
            transparência do preenchimento tem que viver fora do que é
            animado.
          -->
          <rect id="${p}dir" x="${n(largura + 56)}" y="${n(y)}" width="${n(largura)}" height="${n(
            altura,
          )}" rx="20" style="fill:${DESTAQUE};stroke:${DESTAQUE}" fill-opacity="${preencher(0.18)}" stroke-width="${engrossar(4)}" />
          <path id="${p}seta" d="M ${n(largura + 10)} ${n(MOTIVO_ALTURA / 2)} L ${n(
            largura + 44,
          )} ${n(
            MOTIVO_ALTURA / 2,
          )}" style="stroke:${DESTAQUE}" stroke-width="${engrossar(6)}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
          ${rotular(dados.rotulos?.[0], largura / 2, CLARO, `${p}esqrot`)}
          ${rotular(dados.rotulos?.[1], largura + 56 + largura / 2, DESTAQUE, `${p}dirrot`)}`;
  },

  tweens: (p, inicio, duracao, dados) =>
    [
      `  tl.fromTo("#${p}esq", { opacity: 0, x: -24 }, { opacity: 0.3, x: 0, duration: 0.4, ease: "power2.out", immediateRender: false }, ${inicio.toFixed(
        3,
      )});`,
      // Rotulo em tween proprio: o da caixa esquerda para em 0.3, e texto
      // a 30% de opacidade sobre fundo escuro nao se le.
      dados.rotulos?.[0]
        ? `  tl.fromTo("#${p}esqrot", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.4, ease: "power2.out", immediateRender: false }, ${inicio.toFixed(
            3,
          )});`
        : "",
      // Mesma razão das barras e do "!": traço que se desenha, sem escala.
      `  tl.fromTo("#${p}seta", { opacity: 0, strokeDashoffset: 100 }, { opacity: 1, strokeDashoffset: 0, duration: 0.3, ease: "power2.out", immediateRender: false }, ${(
        inicio + 0.35
      ).toFixed(3)});`,
      `  tl.fromTo("#${p}dir", { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: 0.42, ease: "back.out(1.4)", immediateRender: false }, ${(
        inicio + 0.5
      ).toFixed(3)});`,
      dados.rotulos?.[1]
        ? `  tl.fromTo("#${p}dirrot", { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: 0.42, ease: "back.out(1.4)", immediateRender: false }, ${(
            inicio + 0.5
          ).toFixed(3)});`
        : "",
    ]
      .filter(Boolean)
      .join("\n"),
};

/* ------------------------------------------------------------------ */
/* Lista — a frase enumera coisas ("A, B e C")                         */
/* ------------------------------------------------------------------ */

/*
 * A enumeração é uma FORMA de afirmação como as outras, e era a que
 * faltava. "Ela mostra penhora, usufruto e inventário" não dispara
 * proporção, tempo, barras, etapas, comparação nem alerta, e nenhuma das
 * palavras tem ícone — a cena caía em repouso e ficava só com texto, com
 * os dois terços de baixo do quadro vazios. Em vídeo vertical isso é
 * quadro desperdiçado.
 *
 * O desenho não é ornamento: as linhas SÃO os itens que a frase disse,
 * uma por uma, entrando na ordem em que são faladas.
 */
/*
 * CHAT: a conversa que trava.
 *
 * Buraco de verdade no vocabulario. Nada aqui desenhava "o cliente
 * manda mensagem e ninguem responde", que e metade dos reels de
 * software e atendimento — essas cenas caiam no `foco`, que e o
 * fundo do poco da fila.
 *
 * Os tempos sao do registry, nao inventados: procurei antes de
 * desenhar, como manda a skill, e o componente `chat-message` entra em
 * `scale 0.75 -> 1` com `power2.out` em 0.12s, crescendo do canto de
 * quem mandou. O BLOCO nao da para instalar — ele e composicao HTML com
 * timeline propria, e aqui motivo e string de SVG dentro de um viewBox
 * de 660x620 — mas o numero serve igual.
 *
 * Os baloes NAO tem texto de verdade, e isso e escolha. A casa desenha
 * pictograma (boneco de palito, barra), nao print de aplicativo: tracos
 * dentro do balao leem como mensagem na hora, nao precisam de extracao
 * de texto, e nao arrastam nome de ninguem para dentro do video.
 *
 * O terceiro balao e de reticencias — o "digitando" que nunca vira
 * resposta. E a batida que fecha a ideia.
 */
const chat: Motivo = {
  id: "chat",

  marcacao: (p) => {
    /*
  * 150 e 40, nao 112 e 36: no primeiro snapshot os tres baloes ocupavam
  * 408 de 620 do viewBox e sobrava folga igual em cima e embaixo. Area
  * vazia dentro do proprio desenho e o mesmo defeito que a moldura das
  * pontas existe para corrigir, so que um nivel abaixo.
  */
    const altura = 150;
    const folga = 40;
    const largura = 430;
    const topo = (MOTIVO_ALTURA - (altura * 3 + folga * 2)) / 2;
    const raio = 34;

    /* Tracos de mensagem: largura variada, senao lê como tabela. */
    const tracos = (x: number, y: number, larguras: number[]) =>
      larguras
        .map(
          (w, i) =>
            `<rect x="${n(x + 38)}" y="${n(y + 46 + i * 36)}" width="${n(w)}" height="${n(
              16,
            )}" rx="8" style="fill:${CLARO}" opacity="0.45" />`,
        )
        .join("");

    const balao = (
      id: string,
      y: number,
      direita: boolean,
      dentro: string,
      meu: boolean,
    ) => {
      const x = direita ? MOTIVO_LARGURA - largura : 0;
      /* A ponta sai do canto de baixo do lado de quem mandou. */
      const pontaX = direita ? x + largura - raio : x + raio;
      const sentido = direita ? 1 : -1;
      const estilo = meu
        ? `fill:${DESTAQUE};stroke:${DESTAQUE}`
        : `fill:${CLARO};stroke:${CLARO}`;
      const alfa = meu ? 0.2 : 0.1;

      return `<g id="${id}" opacity="0">
            <rect x="${n(x)}" y="${n(y)}" width="${n(largura)}" height="${n(
              altura,
            )}" rx="${n(raio)}" style="${estilo}" fill-opacity="${preencher(alfa)}" stroke-width="${engrossar(3)}" />
            <path d="M ${n(pontaX)} ${n(y + altura - 4)} l ${n(sentido * 30)} ${n(
              30,
            )} l ${n(sentido * -30)} ${n(-12)} z" style="${estilo}" fill-opacity="${preencher(alfa)}" stroke-width="${engrossar(3)}" stroke-linejoin="round" />
            ${dentro}
          </g>`;
    };

    const pontos = (x: number, y: number) =>
      [0, 1, 2]
        .map(
          (i) =>
            `<circle id="${p}pt${i}" cx="${n(x + 56 + i * 44)}" cy="${n(
              y + altura / 2,
            )}" r="13" style="fill:${CLARO}" opacity="0.55" />`,
        )
        .join("");

    const y0 = topo;
    const y1 = topo + altura + folga;
    const y2 = topo + (altura + folga) * 2;

    return `${balao(`${p}b0`, y0, false, tracos(0, y0, [290, 210]), false)}
          ${balao(`${p}b1`, y1, true, tracos(MOTIVO_LARGURA - largura, y1, [250, 300]), true)}
          ${balao(`${p}b2`, y2, false, pontos(0, y2), false)}`;
  },

  tweens: (p, inicio, duracao) => {
    /*
     * Tres baloes tem que caber na cena sem comer a frase inteira: o
     * passo encolhe junto com a cena, como na lista.
     */
    const passo = Math.min(0.5, (duracao * 0.5) / 3);
    const linhas = [0, 1, 2].map((i) => {
      /* Cresce do canto de quem mandou: o 1 e meu, vai da direita. */
      const origem = i === 1 ? '"100% 100%"' : '"0% 100%"';
      return `  tl.fromTo("#${p}b${i}", { opacity: 0, scale: 0.75, transformOrigin: ${origem} }, { opacity: 1, scale: 1, duration: 0.26, ease: "back.out(1.6)", immediateRender: false }, ${(
        inicio +
        i * passo
      ).toFixed(3)});`;
    });

    /*
     * As reticencias entram UMA A UMA depois do balao, que e o que faz
     * ler como "digitando". Sem repeat infinito de proposito: sob
     * `seek()` o estado tem que estar definido em todo instante, e um
     * yoyo eterno e exatamente o tipo de coisa que sai diferente no
     * render e no preview.
     */
    const dots = [0, 1, 2].map(
      (i) =>
        `  tl.fromTo("#${p}pt${i}", { opacity: 0.12 }, { opacity: 0.7, duration: 0.3, ease: "power1.inOut", immediateRender: false }, ${(
          inicio +
          passo * 2 +
          0.3 +
          i * 0.22
        ).toFixed(3)});`,
    );

    return [...linhas, ...dots].join("\n");
  },
};

/*
 * CONEXAO: uma coisa que alimenta duas.
 *
 * O outro buraco. "Conecta", "integra", "automatiza", "manda para" nao
 * tinham desenho nenhum — e sao o verbo central de qualquer reel de
 * automacao.
 *
 * Nao e `etapas`: etapa e sequencia no TEMPO, uma depois da outra.
 * Aqui as duas pontas acontecem juntas, e o que a figura diz e o
 * espalhamento, nao a ordem.
 *
 * O leque (uma origem, dois destinos) em vez de A->B simples porque
 * A->B deixa a metade de cima e a de baixo do viewBox vazias, e vazio
 * em video vertical e justamente o que estamos corrigindo.
 *
 * As curvas usam `pathLength="100"`: o traco desenha com dasharray de
 * 100 e offset de 100 a 0, sem eu ter que adivinhar o comprimento real
 * de cada curva. Se o numero chutado fosse maior que o comprimento, a
 * linha ficaria parada um tempo antes de comecar a aparecer.
 */
const conexao: Motivo = {
  id: "conexao",

  marcacao: (p) => {
    const cx = 210;
    const cy = 150;
    const meio = MOTIVO_ALTURA / 2;

    const no = (id: string, x: number, y: number, aceso: boolean) => {
      const estilo = aceso
        ? `fill:${DESTAQUE};stroke:${DESTAQUE}`
        : `fill:${CLARO};stroke:${CLARO}`;
      return `<g id="${id}" opacity="0">
            <rect x="${n(x)}" y="${n(y)}" width="${n(cx)}" height="${n(
              cy,
            )}" rx="26" style="${estilo}" fill-opacity="${preencher(aceso ? 0.2 : 0.1)}" stroke-width="${engrossar(3)}" />
            <circle cx="${n(x + 46)}" cy="${n(y + 48)}" r="16" style="fill:${
              aceso ? DESTAQUE : CLARO
            }" opacity="0.8" />
            <rect x="${n(x + 76)}" y="${n(y + 40)}" width="${n(92)}" height="${n(
              16,
            )}" rx="8" style="fill:${CLARO}" opacity="0.4" />
            <rect x="${n(x + 46)}" y="${n(y + 86)}" width="${n(122)}" height="${n(
              16,
            )}" rx="8" style="fill:${CLARO}" opacity="0.4" />
          </g>`;
    };

    const origemX = cx;
    const origemY = meio;
    const destinoX = MOTIVO_LARGURA - cx;
    const altoY = 90 + cy / 2;
    const baixoY = MOTIVO_ALTURA - 90 - cy / 2;

    const curva = (id: string, paraY: number) =>
      `<path id="${id}" pathLength="100" d="M ${n(origemX)} ${n(origemY)} C ${n(
        origemX + 120,
      )} ${n(origemY)}, ${n(destinoX - 120)} ${n(paraY)}, ${n(destinoX)} ${n(paraY)}"
            fill="none" style="stroke:${DESTAQUE}" stroke-width="${engrossar(5)}" stroke-linecap="round"
            stroke-dasharray="100" stroke-dashoffset="100" />`;

    return `${curva(`${p}c0`, altoY)}
          ${curva(`${p}c1`, baixoY)}
          ${no(`${p}n0`, 0, meio - cy / 2, true)}
          ${no(`${p}n1`, destinoX, 90, false)}
          ${no(`${p}n2`, destinoX, MOTIVO_ALTURA - 90 - cy, false)}`;
  },

  tweens: (p, inicio, duracao) => {
    const passo = Math.min(0.42, (duracao * 0.5) / 3);

    return [
      `  tl.fromTo("#${p}n0", { opacity: 0, scale: 0.8, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.6)", immediateRender: false }, ${inicio.toFixed(
        3,
      )});`,
      `  tl.fromTo("#${p}c0", { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 0.42, ease: "power2.out", immediateRender: false }, ${(
        inicio + passo
      ).toFixed(3)});`,
      `  tl.fromTo("#${p}n1", { opacity: 0, scale: 0.8, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.6)", immediateRender: false }, ${(
        inicio +
        passo +
        0.3
      ).toFixed(3)});`,
      `  tl.fromTo("#${p}c1", { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 0.42, ease: "power2.out", immediateRender: false }, ${(
        inicio +
        passo * 2
      ).toFixed(3)});`,
      `  tl.fromTo("#${p}n2", { opacity: 0, scale: 0.8, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.6)", immediateRender: false }, ${(
        inicio +
        passo * 2 +
        0.3
      ).toFixed(3)});`,
    ].join("\n");
  },
};

const lista: Motivo = {
  id: "lista",

  marcacao: (p, dados) => {
    const itens = dados.rotulos ?? [];
    /*
     * Cada item é uma BARRA que atravessa a largura útil, não uma
     * palavrinha solta. Com marcador e texto só, a lista ficava encostada
     * na esquerda e a metade direita do quadro ficava vazia — o mesmo
     * defeito que esta cena existe para corrigir. A barra ocupa a
     * largura, e as três empilhadas viram um bloco.
     *
     * Duas medidas mudaram em 22/12, as duas lendo o render.
     *
     * A LARGURA passou de 496 para a inteira, 660, pela mesma razão da
     * comparação: o trilho do TikTok come x>780 do quadro abaixo de
     * y=840, e o texto do item mora em x=74 do viewBox, encostado à
     * esquerda — quem descia até o trilho era só a barra, que é forma. O
     * pixel mais claro da faixa direita era 98 de 255 contra 224 no
     * resto: um quarto do quadro era fundo.
     *
     * A ALTURA deixou de ser esticada. O passo era
     * `(608 - 40) / (n - 1)`, ou seja: espalhar os itens dos extremos da
     * área, com a barra travada em 52. Com três itens isso dava 52 de
     * barra e 232 de buraco entre uma e outra — três tracinhos boiando
     * em 568 pontos. Agora a barra ENGORDA até 150 e a pilha inteira é
     * centrada na área, com folga fixa entre as barras.
     */
    const margem = 30;
    const folga = 40;
    const util = MOTIVO_ALTURA - margem * 2;
    const alturaBarra = Math.max(
      72,
      Math.min(150, (util - folga * (itens.length - 1)) / Math.max(1, itens.length)),
    );
    const passo = alturaBarra + folga;
    const pilha = alturaBarra * itens.length + folga * Math.max(0, itens.length - 1);
    const topo = (MOTIVO_ALTURA - pilha) / 2 + alturaBarra / 2;
    /*
     * O corpo sai da altura da barra agora que ela e que manda. O piso de
     * 26 do viewBox vira 38px no quadro, acima do piso de tipo do `check`
     * (28px, o que um celular lê).
     */
    const corpo = Math.max(26, Math.min(40, alturaBarra * 0.32));
    const lado = Math.min(30, alturaBarra * 0.26);

    return itens
      .map((item, i) => {
        const y = topo + passo * i;

        return `<g id="${p}item${i}" opacity="0">
            <rect x="0" y="${n(y - alturaBarra / 2)}" width="${n(
              MOTIVO_LARGURA,
            )}" height="${n(alturaBarra)}" rx="${n(Math.min(alturaBarra / 3, 40))}"
              style="fill:${DESTAQUE};stroke:${DESTAQUE}" fill-opacity="${preencher(0.14)}" stroke-width="${engrossar(3)}" />
            <rect x="${n(lado)}" y="${n(y - lado / 2)}" width="${n(lado)}" height="${n(
              lado,
            )}" rx="${n(lado / 4)}" style="fill:${DESTAQUE}" />
            <text x="${n(lado * 2 + 30)}" y="${n(y)}" style="fill:${CLARO}" font-size="${n(
              corpo,
            )}" font-weight="700"
              dominant-baseline="middle">${seguro(item)}</text>
          </g>`;
      })
      .join("\n          ");
  },

  tweens: (p, inicio, duracao, dados) => {
    const itens = dados.rotulos ?? [];
    // Um item por vez, mas sem passar da cena: numa cena de 2 s três
    // passos de 0.45 já comeriam a frase inteira.
    const passo = Math.min(0.42, (duracao * 0.55) / itens.length);

    return itens
      .map(
        (_item, i) =>
          `  tl.fromTo("#${p}item${i}", { opacity: 0, x: -34 }, { opacity: 1, x: 0, duration: 0.4, ease: "power2.out", immediateRender: false }, ${(
            inicio +
            i * passo
          ).toFixed(3)});`,
      )
      .join("\n")
;
  },
};

/* ------------------------------------------------------------------ */
/* Assunto — o que a frase fala, desenhado                             */
/* ------------------------------------------------------------------ */

/*
 * O ícone já foi a figura inteira, grande no meio do quadro, e por isso
 * existia um LADO_ICONE de 560 aqui. Ele saiu em 22/12: o ícone deixou
 * de ser o desenho e passou a ser o que a cena mostra, dentro do painel
 * (ver LADO_ICONE_NO_PAINEL). Crescer o pictograma era resolver o
 * quadro vazio pelo lado errado — o que faltava não era tamanho, era
 * alguém na cena.
 */

/**
 * Coloca um ícone de 24×24 em qualquer lugar da área do motivo.
 *
 * O traço é fino de propósito: o Lucide desenha com espessura 2 num
 * quadro de 24, e ampliar isso 12 vezes daria um traço de 25px, grosso
 * como um marcador. Aqui a espessura é dividida pela ampliação.
 */
function desenharIcone(icone: Icone, x: number, y: number, lado: number): string {
  const escala = lado / 24;

  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(escala)})"
            fill="none" style="stroke:${DESTAQUE}" stroke-width="${n(11 / escala)}"
            stroke-linecap="round" stroke-linejoin="round"
            stroke-dasharray="${COMPRIMENTO}" stroke-dashoffset="${COMPRIMENTO}">
            ${icone.desenho}
          </g>`;
}

/**
 * O traço se desenhando, um elemento depois do outro.
 *
 * `pathLength` em cada traço (posto na geração de icones.ts) declara um
 * comprimento fictício igual para todos, então o desenho leva o mesmo
 * tempo num contorno longo e num ponto curto — sem isso seria preciso
 * medir cada caminho, o que não dá para fazer sem um navegador.
 *
 * O valor é 100 e não 1 por um motivo que custou caro descobrir: o
 * tracejado é calculado nesse comprimento fictício, mas a PONTA
 * arredondada do traço continua valendo meia espessura real. Com
 * pathLength=1 a espessura valia 0,73 do caminho inteiro, as duas pontas
 * cobriam quase tudo, e o desenho saltava de um pingo para completo em
 * dois quadros. Com 100 a ponta é desprezível e o traço corre de verdade.
 */
const COMPRIMENTO = 100;

function desenharTraco(seletor: string, inicio: number, duracao: number): string {
  const risco = Math.min(duracao * 0.5, 0.9);

  return `  tl.fromTo("${seletor} .traco", { strokeDashoffset: ${COMPRIMENTO} }, { strokeDashoffset: 0, duration: ${risco.toFixed(
    3,
  )}, stagger: 0.1, ease: "power2.out", immediateRender: false }, ${inicio.toFixed(3)});`;
}

/* ------------------------------------------------------------------ */
/* O mundo — chao, reflexo e painel, as pecas que a cena reusa         */
/* ------------------------------------------------------------------ */

/** Onde a gente pisa, no viewBox do motivo. */
const CHAO = 520;

/**
 * O chao: uma linha e o reflexo do que estiver em pe nela.
 *
 * Na referencia da sala de aula, o chao e o que tira o desenho do vazio
 * — sem ele os bonecos pairam e a cena vira clipart. O reflexo e
 * literalmente o mesmo desenho espelhado em volta da linha, bem
 * apagado; os 100 pontos que sobram ate o fim do viewBox cortam ele na
 * altura do joelho, que e como reflexo se comporta mesmo.
 *
 * `scale(1,-1)` seguido de `translate` e transform de MARCACAO, nao de
 * animacao: ele nao e tocado por tween nenhum, entao nao ha origem para
 * o GSAP errar (ver o comentario da entrada da proporcao).
 */
function chaoComReflexo(id: string, refletido: string): string {
  const sobra = MOTIVO_ALTURA - CHAO;

  /*
   * A mascara em degrade e obrigatoria, nao enfeite. A primeira versao
   * era o espelho cru a 12%: com a pessoa de 240 e so 100 pontos ate o
   * fim do viewBox, o reflexo era cortado na coxa, com a mesma forca do
   * topo ao corte. Lia como um segundo boneco pendurado de cabeca para
   * baixo, nao como reflexo. Com o degrade ele some antes de ser
   * cortado, que e o que reflexo faz.
   */
  return `<defs>
            <linearGradient id="${id}d" x1="0" y1="${n(CHAO)}" x2="0" y2="${n(
              MOTIVO_ALTURA,
            )}" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#fff" stop-opacity="0.6" />
              <stop offset="1" stop-color="#fff" stop-opacity="0" />
            </linearGradient>
            <mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="${n(CHAO)}" width="${n(
              MOTIVO_LARGURA,
            )}" height="${n(sobra)}">
              <rect x="0" y="${n(CHAO)}" width="${n(MOTIVO_LARGURA)}" height="${n(
                sobra,
              )}" fill="url(#${id}d)" />
            </mask>
          </defs>
          <path d="M0 ${n(CHAO)} H${n(
            MOTIVO_LARGURA,
          )}" style="stroke:${CLARO};fill:none" stroke-width="${engrossar(2)}" opacity="0.22" />
          <g id="${id}" opacity="0" mask="url(#${id}m)">
            <g transform="translate(0 ${n(CHAO * 2)}) scale(1 -1)">${refletido}</g>
          </g>`;
}

/**
 * O painel: a superficie em cima onde o assunto aparece.
 *
 * Nas referencias o argumento nunca esta solto no ar — ele esta num
 * quadro, numa tela, num cartaz. O painel e o que separa "um icone
 * grande no meio do nada" de "uma coisa em cima de uma mesa".
 */
const PAINEL_LARGURA = 420;
const PAINEL_ALTURA = 240;

function painel(id: string, conteudo: string, deslocX = 0, largura = PAINEL_LARGURA): string {
  return `<g id="${id}" opacity="0">
            <rect x="${n((MOTIVO_LARGURA - largura) / 2 + deslocX)}" y="0" width="${n(
              largura,
            )}" height="${n(
              PAINEL_ALTURA,
            )}" rx="28" style="fill:${DESTAQUE};stroke:${DESTAQUE}" fill-opacity="${preencher(0.06)}" stroke-width="${engrossar(3)}" stroke-opacity="0.45" />
            ${conteudo}
          </g>`;
}

/* ------------------------------------------------------------------ */
/* Assunto — uma pessoa e a coisa de que a frase fala                  */
/* ------------------------------------------------------------------ */

/*
 * Era um icone grande sozinho no meio do quadro. Virou cena em 22/12,
 * pelo mesmo pedido que trocou as bolinhas por gente: um pictograma
 * pairando nao diz que ali tem alguem. Agora o icone mora num painel em
 * cima e tem uma pessoa de pe embaixo dele, no chao, com reflexo.
 *
 * O icone encolheu de 560 para 230 e isso e de proposito: ele deixou de
 * ser o desenho inteiro e passou a ser o que a cena mostra.
 */
const LADO_ICONE_NO_PAINEL = 180;
/*
 * 240 e nao 190: com a pessoa menor que isso o painel virava o desenho
 * e ela o detalhe, que e o erro que esta cena existe para corrigir.
 * 240 abaixo de CHAO=520 comeca em 280, 40 abaixo do painel.
 */
const ALTURA_PESSOA = 240;

/*
 * Dois arranjos, e isto nao e enfeite.
 *
 * Num video de 23s medido em 22/12, as tres ultimas cenas cairam todas
 * no assunto e desenharam exatamente a mesma coisa — painel em cima,
 * boneco embaixo — trocando so o pictograma. Tres miniaturas iguais na
 * folha de contato. Com dois arranjos escolhidos pela frase, cenas
 * seguidas quase sempre saem diferentes.
 *
 * 0: painel em cima, pessoa embaixo, tudo centrado.
 * 1: painel menor a esquerda, na altura do peito, e a pessoa a direita.
 */
const assunto: Motivo = {
  id: "assunto",

  marcacao: (p, { icone, variante }) => {
    if (!icone) return "";

    const lado = (variante ?? 0) % 2;
    const meio = MOTIVO_LARGURA / 2;
    const ondePessoa = lado === 0 ? meio : meio + 150;
    const pessoa = boneco(`${p}pessoa`, ondePessoa, CHAO, ALTURA_PESSOA, true);
    /* Aceso tambem no reflexo: reflexo tem a cor do que reflete, e quem
       o apaga e a mascara, nao a cor. */
    const espelho = boneco(`${p}espelho`, ondePessoa, CHAO, ALTURA_PESSOA, true);

    const larguraPainel = lado === 0 ? PAINEL_LARGURA : 290;
    const deslocX = lado === 0 ? 0 : -168;
    const ladoIcone = lado === 0 ? LADO_ICONE_NO_PAINEL : 140;
    const centroPainel = meio + deslocX;

    return `${chaoComReflexo(`${p}reflexo`, espelho)}
          ${painel(
            `${p}painel`,
            desenharIcone(
              icone,
              centroPainel - ladoIcone / 2,
              PAINEL_ALTURA / 2 - ladoIcone / 2,
              ladoIcone,
            ),
            deslocX,
            larguraPainel,
          )}
          ${pessoa}`;
  },

  tweens: (p, inicio, duracao, { icone, variante }) => {
    if (!icone) return "";

    /* No arranjo 1 o painel esta na altura do peito, nao em cima: ele
       entra de lado, nao de baixo, senao atravessa a pessoa. */
    const entradaPainel = (variante ?? 0) % 2 === 0 ? "y: 22" : "x: -26";

    return [
      `  tl.fromTo("#${p}painel", { opacity: 0, ${entradaPainel} }, { opacity: 1, y: 0, x: 0, duration: 0.42, ease: "power2.out", immediateRender: false }, ${(
        inicio + 0.08
      ).toFixed(3)});`,
      desenharTraco(`#${p}painel`, inicio + 0.3, duracao),
      `  tl.fromTo("#${p}pessoa", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.4, ease: "back.out(1.5)", immediateRender: false }, ${(
        inicio + 0.26
      ).toFixed(3)});`,
      `  tl.fromTo("#${p}reflexo", { opacity: 0 }, { opacity: 0.3, duration: 0.4, ease: "none", immediateRender: false }, ${(
        inicio + 0.34
      ).toFixed(3)});`,
    ].join("\n");
  },
};

/* ------------------------------------------------------------------ */
/* Foco — a pessoa acesa, quando a frase nao entrega forma nem assunto */
/* ------------------------------------------------------------------ */

/*
 * Este motivo existe por causa de uma medicao, nao de um gosto.
 *
 * Antes dele, a cena sem forma e sem assunto caia num `repouso` que nao
 * desenhava nada — e, como a composicao HERDA o desenho da cena
 * anterior quando a atual nao desenha, o efeito real nao era "so texto":
 * era o desenho anterior ficar parado na tela. Num video de 23s medido
 * em 22/12, duas frases seguidas cairam em repouso e a mesma lista de
 * tres barras segurou 14 dos 23 segundos. Sete das onze miniaturas da
 * folha de contato eram a mesma figura.
 *
 * A resposta nao e ilustrar a esmo. E que toda frase de um video sobre
 * alguem tem um assunto garantido: a propria pessoa. O foco acende ela.
 * E o que a referencia faz quando a narracao e uma afirmacao geral —
 * ninguem troca de desenho ali, eles iluminam quem ja esta em cena.
 *
 * Dois arranjos, pelo mesmo motivo do assunto: duas frases seguidas sem
 * forma nao podem desenhar a mesma coisa.
 */

const ALTURA_EM_FOCO = 330;
const FOCO_CENTRO_Y = 300;
const RAIOS = 11;
const RAIO_DE_DENTRO = 140;
const RAIO_DE_FORA = 195;

/** Ponto no circulo do halo, em coordenadas do viewBox. */
function noCirculo(graus: number, raio: number): [number, number] {
  const rad = (graus * Math.PI) / 180;
  return [MOTIVO_LARGURA / 2 + Math.cos(rad) * raio, FOCO_CENTRO_Y + Math.sin(rad) * raio];
}

/**
 * O halo de raios.
 *
 * O <circle> invisivel no comeco do grupo nao e sobra: sem ele a bbox do
 * grupo depende de onde os raios calharam de cair, e o `rotation` do
 * GSAP com `transformOrigin: "50% 50%"` giraria em volta de um centro
 * que nao e o do halo. Com ele a bbox e simetrica em (330, 300), medido.
 */
function halo(id: string): string {
  const riscos: string[] = [];

  for (let i = 0; i < RAIOS; i += 1) {
    const graus = (360 / RAIOS) * i - 90;
    const [x1, y1] = noCirculo(graus, RAIO_DE_DENTRO);
    const [x2, y2] = noCirculo(graus, RAIO_DE_FORA);
    riscos.push(
      `<path id="${id}r${i}" class="traco" d="M${n(x1)} ${n(y1)} L${n(x2)} ${n(
        y2,
      )}" stroke-dasharray="${COMPRIMENTO}" stroke-dashoffset="${COMPRIMENTO}" />`,
    );
  }

  return `<g id="${id}" opacity="0" style="stroke:${DESTAQUE};fill:none" stroke-width="${engrossar(7)}" stroke-linecap="round">
            <circle cx="${n(MOTIVO_LARGURA / 2)}" cy="${n(
              FOCO_CENTRO_Y,
            )}" r="${n(RAIO_DE_FORA)}" fill="none" stroke="none" />
            ${riscos.join("\n            ")}
          </g>`;
}

/** Um arco do halo em anel, de `de` ate `ate` graus. */
function arco(id: string, raio: number, de: number, ate: number): string {
  const [x1, y1] = noCirculo(de, raio);
  const [x2, y2] = noCirculo(ate, raio);

  return `<path id="${id}" class="traco" d="M${n(x1)} ${n(y1)} A${n(raio)} ${n(
    raio,
  )} 0 0 1 ${n(x2)} ${n(y2)}" stroke-dasharray="${COMPRIMENTO}" stroke-dashoffset="${COMPRIMENTO}" />`;
}

const ANEIS = 3;

const foco: Motivo = {
  id: "foco",

  marcacao: (p, { variante }) => {
    const arranjo = (variante ?? 0) % 2;
    const meio = MOTIVO_LARGURA / 2;
    const pessoa = boneco(`${p}pessoa`, meio, CHAO, ALTURA_EM_FOCO, true);
    const espelho = boneco(`${p}espelho`, meio, CHAO, ALTURA_EM_FOCO, true);

    if (arranjo === 0) {
      return `${chaoComReflexo(`${p}reflexo`, espelho)}
          ${halo(`${p}halo`)}
          ${pessoa}`;
    }

    /* Anéis: tres arcos abertos por cima, que sobem em sequencia. Eles
       param em -24 e -156 graus para nao chegarem perto do chao. */
    const arcos: string[] = [];
    for (let i = 0; i < ANEIS; i += 1) {
      arcos.push(arco(`${p}a${i}`, RAIO_DE_DENTRO + i * 38, -156, -24));
    }

    return `${chaoComReflexo(`${p}reflexo`, espelho)}
          <g id="${p}halo" opacity="0" style="stroke:${DESTAQUE};fill:none" stroke-width="${engrossar(7)}" stroke-linecap="round">
            ${arcos.join("\n            ")}
          </g>
          ${pessoa}`;
  },

  tweens: (p, inicio, duracao, { variante }) => {
    const arranjo = (variante ?? 0) % 2;
    const linhas: string[] = [
      `  tl.fromTo("#${p}pessoa", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.44, ease: "back.out(1.4)", immediateRender: false }, ${(
        inicio + 0.06
      ).toFixed(3)});`,
      `  tl.fromTo("#${p}reflexo", { opacity: 0 }, { opacity: 0.3, duration: 0.4, ease: "none", immediateRender: false }, ${(
        inicio + 0.2
      ).toFixed(3)});`,
      `  tl.fromTo("#${p}halo", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none", immediateRender: false }, ${(
        inicio + 0.26
      ).toFixed(3)});`,
      desenharTraco(`#${p}halo`, inicio + 0.3, duracao),
    ];

    if (arranjo === 0) {
      /*
       * O halo gira um passo de raio ao longo da cena inteira: 32 graus
       * em cinco segundos. E UM tween com ease "none", nao um laco — o
       * render busca quadro a quadro e precisa de estado definido em
       * cada instante. Mais rapido que isto vira roda de carregamento.
       */
      linhas.push(
        `  tl.fromTo("#${p}halo", { rotation: 0 }, { rotation: ${(360 / RAIOS).toFixed(
          2,
        )}, duration: ${duracao.toFixed(
          3,
        )}, ease: "none", transformOrigin: "50% 50%", immediateRender: false }, ${inicio.toFixed(
          3,
        )});`,
      );
      return linhas.join("\n");
    }

    /* Os aneis sobem em sequencia, uma vez cada, dentro da cena. */
    const sobra = Math.max(0.6, duracao - 1.2);
    for (let i = 0; i < ANEIS; i += 1) {
      linhas.push(
        `  tl.fromTo("#${p}a${i}", { y: 10 }, { y: -16, duration: ${(sobra / ANEIS).toFixed(
          3,
        )}, ease: "sine.inOut", immediateRender: false }, ${(
          inicio + 0.6 + (sobra / ANEIS) * i
        ).toFixed(3)});`,
      );
    }

    return linhas.join("\n");
  },
};

/*
 * Houve aqui um `sustento()`: batidas agendadas que faziam cada peca
 * subir 12 pontos e voltar, de 2,7 em 2,7 segundos. Ele saiu em 22/12,
 * trocado pelo `hw-boil` do registry do HyperFrames, que mora em
 * `composicao.ts` e e aplicado ao SVG do trecho inteiro.
 *
 * O porque esta medido num render de teste (projeto `vocabulario/`):
 * barra parada 0,000 de energia de movimento, a mesma barra com boil
 * 3,704. E o boil le o tempo absoluto da timeline, nao o inicio do
 * trecho, entao dois trechos cruzados caem na mesma pose — o que acaba
 * com o texto duplicado que o `sustento()` produzia em toda
 * reencenacao.
 */

/* ------------------------------------------------------------------ */
/* Reconhecimento                                                      */
/* ------------------------------------------------------------------ */

const MOTIVOS: Record<string, Motivo> = {
  proporcao,
  tempo,
  barras,
  etapas,
  alerta,
  comparacao,
  lista,
  assunto,
  foco,
};

/** Abaixo disto o radical casa só com a palavra inteira ("sol", não "soltar"). */
/*
 * Termos que terminam como infinitivo mas são substantivo. Sem esta
 * lista, "celular" e "andar" perderiam a disputa para qualquer outro
 * substantivo da frase, que é exatamente o contrário do que a regra
 * abaixo quer.
 */
const FALSOS_VERBOS = new Set([
  "acucar",
  "andar",
  "celular",
  "hereditar",
  "lar",
  "molar",
  "ocular",
  "solar",
]);

function pareceVerbo(termo: string): boolean {
  return !termo.includes(" ") && /(ar|er|ir)$/.test(termo) && !FALSOS_VERBOS.has(termo);
}

const MINIMO_RADICAL = 4;

/** Quanto a palavra pode passar do radical: "dente" pega "dentes", não "dentista". */
const MAXIMA_FLEXAO = 3;

/**
 * Qual assunto a frase menciona.
 *
 * Casa por radical, não por palavra exata, porque português flexiona:
 * "gengiva" precisa pegar "gengivas", "cresce" precisa pegar "crescendo".
 * O limite de três letras de sobra é o que impede "casa" de casar com
 * "casamento" e "médico" com "medicamento".
 *
 * Ganha o radical MAIS LONGO entre todos os ícones, não o primeiro da
 * lista: senão "contato" seria reconhecido como "conta" e um vídeo sobre
 * atendimento ganharia um ícone de boleto.
 */
function iconeDoTexto(texto: string): Icone | null {
  const palavras = texto.split(/[^a-z0-9]+/).filter(Boolean);

  let melhor: Icone | null = null;
  let melhorNivel = -1;
  let tamanho = 0;

  for (const icone of ICONES) {
    for (const termo of icone.termos) {
      const exato = termo.includes(" ")
        ? texto.includes(termo)
        : palavras.includes(termo);

      const flexionado =
        !exato &&
        !termo.includes(" ") &&
        termo.length >= MINIMO_RADICAL &&
        palavras.some(
          (palavra) =>
            palavra.startsWith(termo) && palavra.length - termo.length <= MAXIMA_FLEXAO,
        );

      if (!exato && !flexionado) continue;

      /*
       * Três níveis, não um comprimento: substantivo inteiro > verbo
       * inteiro > radical.
       *
       * O radical perde porque "Peça o índice por escrito antes de
       * entregar a CHAVE" virava um caminhão de entrega: "entrega" (7
       * letras) casava flexionado com "entregar" e passava na frente de
       * "chave" (5), escrita ali exatamente assim.
       *
       * E o verbo perde porque "Cuidado: comprar IMÓVEL sem ler a
       * MATRÍCULA" virava um carrinho de supermercado: "comprar" (7)
       * ganhava de "imovel" (6) só por ser mais longa. Quando a frase diz
       * a coisa e a ação, o desenho é a coisa — o carrinho dizia
       * "compras", que é o oposto do aviso.
       */
      const nivel = exato ? (pareceVerbo(termo) ? 1 : 2) : 0;

      if (nivel > melhorNivel || (nivel === melhorNivel && termo.length > tamanho)) {
        melhor = icone;
        melhorNivel = nivel;
        tamanho = termo.length;
      }
    }
  }

  return melhor;
}

/*
 * O \b do JavaScript é ASCII: depois de "é" ou "ã" ele não enxerga
 * fronteira de palavra, e um padrão como /\bnão é\b/ nunca casa. Em vez
 * de contornar isso em cada padrão, o texto perde os acentos antes da
 * comparação — o que também faz funcionar quando a pessoa digita o
 * roteiro sem acento nenhum, que é o caso comum.
 */
function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

const UNIDADES_DE_TEMPO =
  /\b(\d+)\s*(segundos?|minutos?|horas?|dias?|semanas?|mes|meses|anos?)\b/;

/*
 * Os gatilhos são RADICAIS, não palavras inteiras. Em português a mesma
 * ideia aparece flexionada de seis jeitos — "sobe", "subiu", "subir",
 * "subindo" — e a lista de palavras exatas vivia perdendo. "O reajuste
 * pode SUBIR acima da sua renda" caía fora de `barras` porque só "sobe" e
 * "subiu" estavam escritos, e a cena terminava com um ícone de moedas: um
 * desenho sobre dinheiro, onde a frase falava de algo crescendo.
 *
 * `antes` e `depois` sozinhos saíram de `comparacao`. Eles quase nunca
 * comparam: em "peça o índice por escrito ANTES de entregar a chave" a
 * palavra é preposição de tempo, e a cena ganhava dois retângulos vazios
 * lado a lado — a forma de uma comparação que a frase não faz. Comparar
 * exige os dois lados ditos: "antes e depois", "em vez de", "melhor que".
 *
 * `cai` fica preso entre limites de palavra de propósito: solto como
 * radical ele casaria com "caixa", e uma frase sobre a caixa do condomínio
 * viraria um gráfico de barras despencando.
 */
const PALAVRAS = {
  barras:
    /\b(dobr\w*|tripl\w*|aument\w*|cresc\w*|subi\w*|sobe\w*|multiplic\w*|cai\b|caiu\b|cair\w*|caind\w*|qued\w*|reduz\w*|reduc\w*|diminu\w*|economiz\w*|encolh\w*)/,
  etapas: /\b(primeiro|segundo|terceiro|passo|etapa|fase|em seguida|depois disso|por ultimo|comeca com)\b/,
  comparacao:
    /\b(antes e depois|em vez de|ao inves|diferenc\w*|comparad\w*|melhor que|pior que|enquanto)\b/,
  alerta:
    /\b(nao e|nao sao|nunca|cuidado|risco|perig\w*|erro|problema|evite|atencao|sinal de|alerta|grave|piora|pare de)\b/,
  /*
   * conexao vem do VERBO da automacao, chat do substantivo da conversa.
   * Os dois entraram em 23/12 porque essas frases caiam no `foco`, que
   * e o fundo do poco da fila — ou seja, o reel inteiro de automacao e
   * de atendimento desenhava a mesma coisa generica do comeco ao fim.
   */
  conexao:
    /\b(conect\w*|integr\w*|automatiz\w*|automac\w*|sincroniz\w*|plug\w*|manda para|envia para|dispar\w*)\b/,
  chat:
    /\b(respond\w*|resposta\w*|mensage\w*|pergunt\w*|atendiment\w*|conversa\w*|whatsapp|chamad\w*|contat\w*)\b/,
};

/** "7 em cada 10", "70%", "7 de cada 10" → parte e todo. */
function lerProporcao(texto: string): DadosMotivo | null {
  const emCada = texto.match(/\b(\d+)\s*(?:em|de|a)\s+cada\s+(\d+)\b/i);
  if (emCada) {
    const parte = Number(emCada[1]);
    const todo = Number(emCada[2]);
    if (todo > 0 && todo <= 20 && parte <= todo) return { parte, todo };
  }

  const porCento = texto.match(/\b(\d{1,3})\s*%/);
  if (porCento) {
    const valor = Number(porCento[1]);
    // Vira dez bolas: 70% são 7 de 10. Acima de 100 não é proporção.
    if (valor > 0 && valor <= 100) return { parte: Math.round(valor / 10), todo: 10 };
  }

  return null;
}

/**
 * Os dois lados de uma comparação, quando a frase os entrega.
 *
 * `bruto` e `texto` têm o MESMO comprimento — `normalizar` só troca cada
 * letra acentuada pela sem acento —, então o índice achado na versão sem
 * acento serve para cortar o texto original, que é o que vai para a tela.
 */
function ladosDaComparacao(bruto: string, texto: string): string[] | null {
  if (/\bantes e depois\b/.test(texto)) return ["Antes", "Depois"];

  const marca = /\b(?:em vez de|ao inves de|em lugar de)\s/.exec(texto);
  if (!marca || marca.index === undefined) return null;

  const resto = bruto.slice(marca.index + marca[0].length);
  const virgula = resto.search(/[,;]/);
  if (virgula < 1) return null;

  const esq = primeirasPalavras(resto.slice(0, virgula), 3);
  const dir = primeirasPalavras(resto.slice(virgula + 1), 3);
  if (!esq || !dir) return null;

  return [maiuscularInicial(esq), maiuscularInicial(dir)];
}

/* Artigo e preposição no começo do item não dizem nada numa linha de
 * lista: "o imóvel" vira "imóvel". */
const ENFEITES =
  /^(?:o|a|os|as|um|uma|uns|umas|de|do|da|dos|das|no|na|nos|nas|ao|aos|em|seu|sua|seus|suas|meu|minha)\s+/;

/*
 * Conector no FIM do item. "Ela mostra penhora, usufruto e inventário
 * que nenhum anúncio mostra" saiu em produção com a terceira barra
 * escrita "Inventário que" — a mesma classe de erro que a pílula de
 * chamada já tinha tido com "COMENTA AQUI SE QUER O", e que eu não tinha
 * trazido para cá.
 */
const CAUDA =
  /^(?:que|quem|qual|quais|cujo|cuja|cujos|cujas|onde|quando|como|e|ou|mas|de|do|da|dos|das|em|no|na|nos|nas|ao|aos|a|o|os|as|por|para|pra|com|sem|se|ate|desde|sobre)$/;

/** Tira conector do fim do item, mantendo ao menos uma palavra. */
function semCauda(item: string): string {
  const partes = item.split(/\s+/);
  while (partes.length > 1 && CAUDA.test(normalizar(partes[partes.length - 1]))) {
    partes.pop();
  }

  return partes.join(" ");
}

/*
 * Palavra que não começa item de lista. É o que separa enumeração de
 * verdade ("penhora, usufruto e inventário") de uma frase que só tem
 * vírgula e "e" no meio ("olha o preço, muito alto e fora do mercado",
 * que virava a lista "Preço | Muito alto | Fora do").
 */
const NAO_E_ITEM =
  /^(?:muito|mais|menos|bem|mal|pouco|tao|fora|dentro|longe|perto|sem|com|ja|ainda|sempre|nunca|so|todo|toda|cada|qualquer|outro|outra|nao|sim|por|para|pra|que|se|quando|onde|como|quem|qual|ate|pois|porque|entao|depois|antes)\b/;

/** Rejeita o que não cabe, ou não serve, numa linha de lista. */
function itemValido(item: string): boolean {
  if (item.length < 2 || item.length > 18) return false;
  if (!/^[\p{L}][\p{L}\s-]*$/u.test(item)) return false;

  return !NAO_E_ITEM.test(normalizar(item));
}

/**
 * Os itens de uma enumeração "A, B e C" (ou "A, B, C e D").
 *
 * O primeiro item é a última palavra antes da vírgula: em "ela mostra
 * penhora, usufruto e inventário", "penhora" é o item e "ela mostra" é
 * só o verbo que introduz.
 */
function itensDaLista(bruto: string, texto: string): string[] | null {
  const virgula = texto.search(/[,;]/);
  if (virgula < 1) return null;

  const depois = texto.slice(virgula + 1);
  const emenda = /\se\s/.exec(depois);
  if (!emenda || emenda.index === undefined) return null;

  const antes = bruto.slice(0, virgula).trim().split(/\s+/);
  const primeiro = antes[antes.length - 1];
  const meio = bruto.slice(virgula + 1, virgula + 1 + emenda.index);
  const ultimo = primeirasPalavras(bruto.slice(virgula + 1 + emenda.index + emenda[0].length), 2);

  const itens = [primeiro, ...meio.split(/[,;]/), ultimo]
    .map((item) => semCauda(primeirasPalavras(item.trim().replace(ENFEITES, ""), 2)))
    .filter(Boolean);

  if (itens.length < 3 || itens.length > 4) return null;
  if (!itens.every(itemValido)) return null;

  return itens.map(maiuscularInicial);
}

export type MotivoDaCena = { motivo: Motivo; dados: DadosMotivo };

/**
 * Qual arranjo esta frase usa, para os motivos que tem mais de um.
 *
 * Hash da frase, nao um contador global: o desenho precisa ser funcao
 * pura da entrada, senao a mesma frase sai diferente a cada geracao e
 * nao da para conferir nada. djb2, que e curto e espalha bem o
 * suficiente para escolher entre dois.
 */
function variante(texto: string): number {
  let h = 5381;
  for (let i = 0; i < texto.length; i += 1) h = ((h << 5) + h + texto.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Escolhe o motivo pela forma da afirmação. A ordem importa: o mais
 * específico ganha, porque uma frase pode disparar vários (uma proporção
 * quase sempre tem número, e número também cheira a linha de tempo).
 */
export function motivoDaCena(cena: Cena): MotivoDaCena {
  const bruto = cena.palavras.map((p) => p.texto).join(" ");
  const texto = normalizar(bruto);

  const prop = lerProporcao(texto);
  if (prop) return { motivo: proporcao, dados: prop };

  // O rótulo da linha de tempo sai do texto ORIGINAL, com acento: é ele
  // que vai para a tela. O casamento é que usa a versão sem acento.
  const unidade = texto.match(UNIDADES_DE_TEMPO);
  if (unidade && unidade.index !== undefined) {
    return {
      motivo: tempo,
      dados: { rotulos: [bruto.slice(unidade.index, unidade.index + unidade[0].length)] },
    };
  }

  if (PALAVRAS.barras.test(texto)) return { motivo: barras, dados: {} };
  if (PALAVRAS.etapas.test(texto)) return { motivo: etapas, dados: {} };
  if (PALAVRAS.comparacao.test(texto)) {
    return { motivo: comparacao, dados: { rotulos: ladosDaComparacao(bruto, texto) ?? undefined } };
  }

  /*
   * O verbo antes do substantivo, e os dois DEPOIS da comparacao.
   *
   * Depois da comparacao porque "automatize isto em vez daquilo" e uma
   * comparacao que por acaso cita automacao — a forma do argumento
   * continua mandando mais que o assunto, que e a regra desta fila
   * inteira.
   *
   * conexao na frente de chat porque "automatize o atendimento" dispara
   * os dois, e o que a frase esta dizendo e o que ACONTECE (o
   * espalhamento), nao sobre o que ela fala.
   */
  if (PALAVRAS.conexao.test(texto)) return { motivo: conexao, dados: {} };
  if (PALAVRAS.chat.test(texto)) return { motivo: chat, dados: {} };

  /*
   * O assunto entra aqui, no fim da fila, por dois caminhos. Dentro do
   * alerta, quando a frase é um aviso E diz do que — "cuidado com isto"
   * em vez de "cuidado". E sozinho, quando nenhuma forma de argumento foi
   * reconhecida mas a frase fala de algo que tem desenho: é o caso das
   * cenas que antes ficavam só com texto.
   */
  const icone = iconeDoTexto(texto) ?? undefined;

  if (PALAVRAS.alerta.test(texto)) return { motivo: alerta, dados: { icone } };


  /*
   * A lista vem depois do alerta e ANTES do assunto: um aviso continua
   * sendo aviso mesmo que enumere, mas uma enumeração de verdade diz
   * mais que um ícone genérico pescado de uma palavra qualquer.
   */
  const itens = itensDaLista(bruto, texto);
  if (itens) return { motivo: lista, dados: { rotulos: itens } };

  if (icone) return { motivo: assunto, dados: { icone, variante: variante(texto) } };

  /*
   * Nenhuma forma, nenhum assunto — e mesmo assim a cena desenha. Ver o
   * comentario do `foco`: o que havia aqui antes era um `repouso` que
   * nao desenhava nada, e o efeito real disso era o desenho da cena
   * ANTERIOR ficar parado na tela, nao a cena ficar so com texto.
   */
  return { motivo: foco, dados: { variante: variante(texto) } };
}

export { MOTIVOS };
