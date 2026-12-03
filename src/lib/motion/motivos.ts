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
};

/*
 * Área do motivo. Fica na banda de baixo, mas recuada à esquerda: abaixo
 * de y=840 o trilho de botões do TikTok come a direita a partir de x=780.
 * Desenhar centralizado no quadro colocaria metade da figura debaixo dos
 * botões de curtir e comentar.
 */
export const MOTIVO_X = 120;
export const MOTIVO_LARGURA = 660;
export const MOTIVO_TOPO = 880;
export const MOTIVO_ALTURA = 420;

const DESTAQUE = "#FFB547";
const CLARO = "#F4F1EA";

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
function gradeDaProporcao(todo: number) {
  const porLinha = todo > 6 ? Math.ceil(todo / 2) : todo;
  const linhas = Math.ceil(todo / porLinha);
  const passo = MOTIVO_LARGURA / porLinha;
  const raio = Math.min(passo * 0.34, 46);
  const alturaLinha = raio * 2.8;
  const topo = (MOTIVO_ALTURA - alturaLinha * linhas) / 2 + raio;

  return { porLinha, passo, raio, alturaLinha, topo };
}

const proporcao: Motivo = {
  id: "proporcao",

  marcacao: (p, { parte = 7, todo = 10 }) => {
    const { porLinha, passo, raio, alturaLinha, topo } = gradeDaProporcao(todo);

    const bolas = Array.from({ length: todo }, (_, i) => {
      const cx = (i % porLinha) * passo + passo / 2;
      const cy = Math.floor(i / porLinha) * alturaLinha + topo;
      const cheia = i < parte;
      return `<circle id="${p}b${i}" cx="${n(cx)}" cy="${n(cy)}" r="${n(raio)}" fill="${
        cheia ? DESTAQUE : "none"
      }" stroke="${cheia ? "none" : CLARO}" stroke-width="3" opacity="${cheia ? 1 : 0.28}" />`;
    }).join("\n          ");

    return bolas;
  },

  tweens: (p, inicio, duracao, { parte = 7, todo = 10 }) => {
    // As cheias acendem uma a uma, no ritmo da fala; as vazias já estão lá.
    const janela = Math.min(duracao * 0.55, 1.6);
    const passo = parte > 1 ? janela / parte : 0;
    const { raio } = gradeDaProporcao(todo);

    return Array.from({ length: todo }, (_, i) => {
      if (i >= parte) {
        return `  tl.fromTo("#${p}b${i}", { opacity: 0 }, { opacity: 0.28, duration: 0.3, ease: "none", immediateRender: false }, ${(
          inicio + 0.1
        ).toFixed(3)});`;
      }
      /*
       * Cresce pelo atributo `r`, não por `scale`. Escalar um <circle>
       * com transformOrigin em porcentagem deixava a bolinha parada um
       * raio acima e à esquerda do lugar — as cheias desalinhadas das
       * vazias, que não têm tween de escala. Animar o raio não envolve
       * transform nenhum, então não há origem para errar.
       */
      return `  tl.fromTo("#${p}b${i}", { attr: { r: 0 }, opacity: 0 }, { attr: { r: ${n(
        raio,
      )} }, opacity: 1, duration: 0.34, ease: "back.out(1.8)", immediateRender: false }, ${(
        inicio + 0.25 + i * passo
      ).toFixed(3)});`;
    }).join("\n");
  },
};

/* ------------------------------------------------------------------ */
/* Linha de tempo — "15 dias", "em 3 meses"                            */
/* ------------------------------------------------------------------ */

const tempo: Motivo = {
  id: "tempo",

  marcacao: (p, { rotulos = [] }) => {
    const y = MOTIVO_ALTURA / 2;
    const rotulo = rotulos[0] ?? "";

    return `<line x1="0" y1="${n(y)}" x2="${n(MOTIVO_LARGURA)}" y2="${n(
      y,
    )}" stroke="${CLARO}" stroke-width="4" opacity="0.2" stroke-linecap="round" />
          <line id="${p}trilho" x1="0" y1="${n(y)}" x2="${n(MOTIVO_LARGURA)}" y2="${n(
            y,
          )}" stroke="${DESTAQUE}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${n(
            MOTIVO_LARGURA,
          )}" stroke-dashoffset="${n(MOTIVO_LARGURA)}" />
          <circle id="${p}ponta" cx="0" cy="${n(y)}" r="22" fill="${DESTAQUE}" />
          ${
            rotulo
              ? `<text id="${p}rot" x="${n(MOTIVO_LARGURA / 2)}" y="${n(
                  y - 60,
                )}" fill="${DESTAQUE}" font-size="72" font-weight="800" text-anchor="middle">${rotulo}</text>`
              : ""
          }`;
  },

  tweens: (p, inicio, duracao, { rotulos = [] }) => {
    const corrida = Math.min(duracao * 0.8, 2.4);
    const linhas = [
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
      const altura = MOTIVO_ALTURA * (0.26 + i * 0.17);
      const x = i * (largura + vao);
      const y = MOTIVO_ALTURA - altura;
      const forte = i === quantas - 1;
      return `<rect id="${p}r${i}" x="${n(x)}" y="${n(y)}" width="${n(largura)}" height="${n(
        altura,
      )}" rx="12" fill="${forte ? DESTAQUE : CLARO}" opacity="${forte ? 1 : 0.22}" />`;
    }).join("\n          ");
  },

  tweens: (p, inicio, duracao) => {
    const quantas = 5;
    const janela = Math.min(duracao * 0.6, 1.8);

    return Array.from({ length: quantas }, (_, i) => {
      // transformOrigin em porcentagem: em px o SVG lê da caixa do próprio
      // elemento e a barra cresce do lugar errado.
      return `  tl.fromTo("#${p}r${i}", { scaleY: 0 }, { scaleY: 1, duration: 0.42, ease: "power3.out", transformOrigin: "50% 100%", immediateRender: false }, ${(
        inicio + 0.2 + (i * janela) / quantas
      ).toFixed(3)});`;
    }).join("\n");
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
            )}" y2="${n(y)}" stroke="${DESTAQUE}" stroke-width="4" opacity="0.4" />`
          : "";
      return `<circle id="${p}c${i}" cx="${n(cx)}" cy="${n(y)}" r="${n(
        raio,
      )}" fill="none" stroke="${DESTAQUE}" stroke-width="5" />
          <text id="${p}t${i}" x="${n(cx)}" y="${n(
            y + 16,
          )}" fill="${CLARO}" font-size="44" font-weight="800" text-anchor="middle">${i + 1}</text>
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

    return linhas.join("\n");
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
const RAIO_ALERTA = 128;
const ABERTURA_ONDA = 1.55;

/** Lado do ícone de assunto quando ele vai para dentro do disco. */
const LADO_ALERTA = 138;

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
        )}" stroke="${DESTAQUE}" stroke-width="17" stroke-linecap="round" />
          <circle id="${p}ponto" cx="${n(cx)}" cy="${n(cy + 56)}" r="11" fill="${DESTAQUE}" />`;

    return `<circle id="${p}onda2" cx="${n(cx)}" cy="${n(cy)}" r="${RAIO_ALERTA}" fill="none" stroke="${DESTAQUE}" stroke-width="3" opacity="0" />
          <circle id="${p}onda1" cx="${n(cx)}" cy="${n(cy)}" r="${RAIO_ALERTA}" fill="none" stroke="${DESTAQUE}" stroke-width="3" opacity="0" />
          <circle id="${p}disco" cx="${n(cx)}" cy="${n(cy)}" r="${RAIO_ALERTA}" fill="${DESTAQUE}" opacity="0.14" />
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
        `  tl.fromTo("#${p}sinal", { scaleY: 0, opacity: 0 }, { scaleY: 1, opacity: 1, duration: 0.3, ease: "power3.out", transformOrigin: "50% 0%", immediateRender: false }, ${(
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
/* Comparação — "antes e depois", "em vez de"                          */
/* ------------------------------------------------------------------ */

const comparacao: Motivo = {
  id: "comparacao",

  marcacao: (p) => {
    const largura = (MOTIVO_LARGURA - 56) / 2;
    const altura = MOTIVO_ALTURA * 0.62;
    const y = (MOTIVO_ALTURA - altura) / 2;

    return `<rect id="${p}esq" x="0" y="${n(y)}" width="${n(largura)}" height="${n(
      altura,
    )}" rx="20" fill="none" stroke="${CLARO}" stroke-width="4" opacity="0.3" />
          <!--
            fill-opacity, não opacity: o tween de entrada leva o opacity do
            elemento a 1, e com o preenchimento preso nele o retângulo
            terminava como um bloco laranja maciço no meio do quadro. A
            transparência do preenchimento tem que viver fora do que é
            animado.
          -->
          <rect id="${p}dir" x="${n(largura + 56)}" y="${n(y)}" width="${n(largura)}" height="${n(
            altura,
          )}" rx="20" fill="${DESTAQUE}" fill-opacity="0.18" stroke="${DESTAQUE}" stroke-width="4" />
          <path id="${p}seta" d="M ${n(largura + 10)} ${n(MOTIVO_ALTURA / 2)} L ${n(
            largura + 44,
          )} ${n(MOTIVO_ALTURA / 2)}" stroke="${DESTAQUE}" stroke-width="6" stroke-linecap="round" />`;
  },

  tweens: (p, inicio) =>
    [
      `  tl.fromTo("#${p}esq", { opacity: 0, x: -24 }, { opacity: 0.3, x: 0, duration: 0.4, ease: "power2.out", immediateRender: false }, ${inicio.toFixed(
        3,
      )});`,
      `  tl.fromTo("#${p}seta", { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: 0.3, ease: "power2.out", transformOrigin: "0% 50%", immediateRender: false }, ${(
        inicio + 0.35
      ).toFixed(3)});`,
      `  tl.fromTo("#${p}dir", { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: 0.42, ease: "back.out(1.4)", immediateRender: false }, ${(
        inicio + 0.5
      ).toFixed(3)});`,
    ].join("\n"),
};

/* ------------------------------------------------------------------ */
/* Repouso — nenhum argumento reconhecido                              */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Assunto — o que a frase fala, desenhado                             */
/* ------------------------------------------------------------------ */

/** Lado do ícone dentro da área do motivo, quando ele é a figura. */
const LADO_ICONE = 360;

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
            fill="none" stroke="${DESTAQUE}" stroke-width="${n(11 / escala)}"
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

const assunto: Motivo = {
  id: "assunto",

  marcacao: (p, { icone }) => {
    if (!icone) return "";

    const x = (MOTIVO_LARGURA - LADO_ICONE) / 2;
    const y = (MOTIVO_ALTURA - LADO_ICONE) / 2;

    return `<g id="${p}assunto">${desenharIcone(icone, x, y, LADO_ICONE)}</g>`;
  },

  tweens: (p, inicio, duracao, { icone }) =>
    icone ? desenharTraco(`#${p}assunto`, inicio + 0.12, duracao) : "",
};

/* ------------------------------------------------------------------ */
/* Repouso — nenhum argumento e nenhum assunto reconhecidos            */
/* ------------------------------------------------------------------ */

/*
 * Repouso não desenha nada, e isso é a regra do formato, não uma falta.
 *
 * Antes ele desenhava uma forma de onda animada. Ficava bonito e não
 * dizia nada: uma forma de onda em "a boa notícia" é exatamente o enfeite
 * aleatório que este banco existe para evitar. Quando nem a forma da
 * afirmação nem o assunto são reconhecidos, a resposta honesta é não
 * ilustrar — a cena fica só com o texto, que cresce para ocupar a faixa
 * (ver `corpoDaFrase` em composicao.ts).
 *
 * Se muitas cenas caírem aqui, o conserto é ensinar um motivo novo ou
 * acrescentar termos em icones.ts, não devolver o enfeite.
 */
const repouso: Motivo = {
  id: "repouso",
  marcacao: () => "",
  tweens: () => "",
};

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
  assunto,
  repouso,
};

/** Abaixo disto o radical casa só com a palavra inteira ("sol", não "soltar"). */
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
  let tamanho = 0;

  for (const icone of ICONES) {
    for (const termo of icone.termos) {
      if (termo.length <= tamanho) continue;

      const casa = termo.includes(" ")
        ? texto.includes(termo)
        : palavras.some((palavra) =>
            termo.length < MINIMO_RADICAL
              ? palavra === termo
              : palavra.startsWith(termo) && palavra.length - termo.length <= MAXIMA_FLEXAO,
          );

      if (casa) {
        melhor = icone;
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

const PALAVRAS = {
  barras: /\b(dobra|dobrar|triplica|aumenta|aumento|cresce|crescimento|sobe|subiu|cai|caiu|queda|reduz|reducao|diminui|economiza|multiplica)\b/,
  etapas: /\b(primeiro|segundo|terceiro|passo|etapa|fase|em seguida|depois disso|por ultimo|comeca com)\b/,
  comparacao: /\b(antes e depois|antes|depois|em vez de|ao inves|diferenca|comparad|melhor que|pior que|enquanto)\b/,
  alerta: /\b(nao e|nao sao|nunca|cuidado|risco|perigo|perigoso|erro|problema|evite|atencao|sinal de|alerta|grave|piora|pare de)\b/,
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

export type MotivoDaCena = { motivo: Motivo; dados: DadosMotivo };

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
  if (PALAVRAS.comparacao.test(texto)) return { motivo: comparacao, dados: {} };

  /*
   * O assunto entra aqui, no fim da fila, por dois caminhos. Dentro do
   * alerta, quando a frase é um aviso E diz do que — "cuidado com isto"
   * em vez de "cuidado". E sozinho, quando nenhuma forma de argumento foi
   * reconhecida mas a frase fala de algo que tem desenho: é o caso das
   * cenas que antes ficavam só com texto.
   */
  const icone = iconeDoTexto(texto) ?? undefined;

  if (PALAVRAS.alerta.test(texto)) return { motivo: alerta, dados: { icone } };
  if (icone) return { motivo: assunto, dados: { icone } };

  return { motivo: repouso, dados: {} };
}

export { MOTIVOS };
