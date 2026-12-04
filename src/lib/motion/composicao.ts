/**
 * Gera a composição HyperFrames do formato "Animação explicativa".
 *
 * Função pura: entra o roteiro já fatiado em cenas com tempo, sai o HTML
 * de um projeto HyperFrames pronto para `hyperframes render`. Nada de I/O
 * aqui — quem baixa a narração e chama o CLI é a rota /api/render/motion.
 *
 * O arquivo é gerado por vídeo e descartado depois, então não segue a
 * regra de "uma cena por sub-composição", que existe para quem vai editar
 * no Studio: ninguém abre estes arquivos à mão.
 */

import {
  motivoDaCena,
  MOTIVO_ALTURA,
  MOTIVO_CAIXA_ALTURA,
  MOTIVO_CAIXA_LARGURA,
  MOTIVO_LARGURA,
  MOTIVO_TOPO,
  MOTIVO_X,
} from "./motivos";
import { comAlfa, cssDoTratamento, lookPorId, type LookId } from "./looks";

/** Uma palavra e o segundo em que ela é falada. */
export type Palavra = { texto: string; inicio: number };

export type Cena = {
  palavras: Palavra[];
  inicio: number;
  fim: number;
};

export type EntradaMotion = {
  cenas: Cena[];
  /** Duração da narração em segundos — define o tamanho do filme. */
  duracao: number;
  /** Nome do MP3 dentro de assets/. */
  audio: string;
  /** Qual paleta e textura usar. Ausente = o padrão (Âmbar). */
  look?: LookId | null;
};

/*
 * A paleta não mora mais aqui: ela vem do look escolhido (./looks). Esta
 * função passou a ser "pura dado um look" em vez de "pura dado o roteiro".
 */

const LARGURA = 1080;
const ALTURA = 1920;

/*
 * Onde o texto pode ficar. A zona segura do TikTok não é uma faixa só:
 * convertida para 1080×1920, ela tem uma banda larga de y=240 a y=840
 * (x de 120 a 960) e, abaixo disso, uma banda estreita que o trilho de
 * botões corta em x=780. Texto centralizado na altura atravessava a banda
 * estreita e encostava nos botões, então ele mora na banda larga.
 */
const FAIXA_TOPO = 240;
const FAIXA_BASE = 840;
const MARGEM_LATERAL = 200;

/*
 * A linha de fecho precisa ficar legível. Se a narração acabar logo depois
 * dela, o filme estica além do áudio e segura o último quadro em silêncio
 * — o tempo de ler a chamada antes do vídeo cortar.
 *
 * Contado a partir do INÍCIO da última palavra, não do fim do áudio: é o
 * que garante a chamada inteira na tela. Caiu de 2,6 para 2,0 porque esse
 * trecho é silêncio puro, e num vertical ele é tempo em que a pessoa
 * decide passar o dedo. Dois segundos leem uma chamada curta, que é o que
 * o roteiro deve ter ali.
 */
const MINIMO_LINHA_FINAL = 2.0;

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** "R$ 4.500", "30%", "2x" — o que vira número grande em vez de palavra. */
function ehNumero(palavra: string): boolean {
  return /\d/.test(palavra);
}

/**
 * Corpo da frase: cai conforme a frase cresce, para não vazar da faixa.
 *
 * Os números são para a banda de 600px de altura por 680 de largura. Com
 * a faixa antiga, do dobro da altura, eles eram maiores — e o texto
 * escorria para baixo da zona segura, em cima dos botões do app.
 */
function corpoDaFrase(palavras: Palavra[], solo: boolean): number {
  const caracteres = palavras.reduce((soma, p) => soma + p.texto.length + 1, 0);
  const base =
    caracteres <= 40 ? 84 : caracteres <= 70 ? 68 : caracteres <= 110 ? 56 : 46;

  // Sem figura embaixo, o texto é tudo o que a cena tem: cresce para
  // ocupar a faixa em vez de boiar no meio dela.
  return solo ? Math.round(base * 1.2) : base;
}

function marcacaoDaCena(cena: Cena, indice: number): string {
  const { motivo, dados } = motivoDaCena(cena);
  const figura = motivo.marcacao(`m${indice}`, dados);

  /*
   * Cena sem figura é cena cujo argumento nenhum motivo sabe desenhar.
   * Antes ela ganhava uma forma de onda genérica, que é exatamente o
   * enfeite aleatório que este formato existe para não fazer: um desenho
   * que não diz nada sobre a frase. Agora não desenha nada.
   */
  const solo = figura.trim() === "";
  const corpo = corpoDaFrase(cena.palavras, solo);

  const palavras = cena.palavras
    .map((palavra, i) => {
      const destaque = ehNumero(palavra.texto) ? " palavra--destaque" : "";
      return `<span class="palavra${destaque}" id="c${indice}p${i}">${escapar(palavra.texto)}</span>`;
    })
    .join("\n            ");

  return `      <div
        class="clip cena"
        id="cena${indice}"
        data-start="${cena.inicio.toFixed(3)}"
        data-duration="${(cena.fim - cena.inicio).toFixed(3)}"
        data-track-kind="graphics"
      >
        <div class="cena-interna" id="cena${indice}i">
          <div class="cena-texto" style="font-size: ${corpo}px">
            <p class="frase">
              ${palavras}
            </p>
          </div>
          ${
            solo
              ? ""
              : `<svg class="cena-motivo" viewBox="0 0 ${MOTIVO_LARGURA} ${MOTIVO_ALTURA}" fill="none">
            ${figura}
          </svg>`
          }
        </div>
      </div>`;
}

function tweensDaCena(cena: Cena, indice: number, ultima: boolean): string {
  const linhas: string[] = [];
  const duracao = cena.fim - cena.inicio;
  const inicio = cena.inicio.toFixed(3);

  /*
   * A primeira cena não entra com fade: o frame 0 é a miniatura do vídeo
   * no feed, e uma miniatura de fundo liso não segura ninguém. Ela já
   * começa no lugar.
   */
  const abertura = indice === 0;

  /*
   * `immediateRender: false` em todo fromTo: um fromTo aplica o estado
   * inicial na construção da timeline, e sem isso a cena fica pintada no
   * quadro desde o primeiro frame do filme.
   */
  if (!abertura) {
    linhas.push(
      `  tl.fromTo("#cena${indice}i", { y: 48, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: "power3.out", immediateRender: false }, ${inicio});`,
    );
  }
  /*
   * A última cena não sai: o filme acaba nela, e o quadro congelado com a
   * chamada na tela é o que o espectador lê antes de passar o dedo. Sair
   * com fade deixaria o fim no fundo vazio.
   */
  if (!ultima) {
    linhas.push(
      `  tl.to("#cena${indice}i", { y: -28, opacity: 0, duration: 0.3, ease: "power2.in" }, ${(cena.fim - 0.3).toFixed(3)});`,
    );
  }

  /*
   * Cada palavra entra no segundo em que é falada. É isto que faz o texto
   * acompanhar a voz, em vez de a frase inteira aparecer junto com a cena.
   */
  /*
   * O tempo nunca anda para trás. O alinhamento às vezes devolve uma
   * palavra curta ("cada", "de") com início menor que o da anterior, e
   * como cada palavra acende sozinha isso aparecia como uma palavra
   * apagada no meio de uma frase já acesa — lê como defeito, não como
   * animação.
   */
  let anterior = cena.inicio;

  cena.palavras.forEach((palavra, i) => {
    const bruto = Math.min(Math.max(palavra.inicio, cena.inicio), cena.fim - 0.12);
    const quando = Math.max(bruto, anterior);
    anterior = quando;

    // As palavras já faladas no frame 0 ficam no lugar, pelo mesmo motivo.
    if (abertura && quando <= 0.08) return;

    /*
     * A espera apagada, antes de a palavra ser dita.
     *
     * Sem ela o efeito saía invertido: `immediateRender: false` segura o
     * estado inicial do fromTo até a hora de ele rodar, então a palavra
     * ficava ACESA desde o começo da cena, piscava para 0,28 no instante
     * exato em que era falada e voltava. O quadro mostrava uma frase
     * inteira branca com uma palavra cinza no meio — parecia defeito de
     * render, e era o oposto do que o efeito queria dizer.
     *
     * `to` de valor constante, não `set`, pelo motivo de sempre: o set de
     * duração zero não é reaplicado quando a cauda do filme é redesenhada.
     * A espera termina onde o fromTo começa, sem sobreposição.
     */
    const espera = quando - cena.inicio;
    if (espera > 0.02) {
      linhas.push(
        `  tl.to("#c${indice}p${i}", { opacity: 0.28, y: 10, duration: ${espera.toFixed(3)} }, ${inicio});`,
      );
    }

    linhas.push(
      `  tl.fromTo("#c${indice}p${i}", { opacity: 0.28, y: 10 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out", immediateRender: false }, ${quando.toFixed(3)});`,
    );
  });

  const { motivo, dados } = motivoDaCena(cena);
  linhas.push(motivo.tweens(`m${indice}`, cena.inicio, duracao, dados));

  /*
   * Um `set` de duração zero não é reaplicado quando a cauda do filme é
   * redesenhada. O `to` de valor constante segura o estado pelo trecho.
   */
  linhas.push(
    `  tl.to("#cena${indice}", { opacity: 1, duration: ${Math.max(duracao, 0.1).toFixed(3)} }, ${inicio});`,
  );

  return linhas.join("\n");
}

export function gerarComposicao(entrada: EntradaMotion): string {
  const { duracao, audio } = entrada;
  const look = lookPorId(entrada.look);
  const { cores } = look;
  /** Alfa de halo já ajustado ao look: fundo claro pede luz mais fraca. */
  const luz = (a: number) => comAlfa(cores.destaque, a * look.brilho);

  /*
   * O filme dura a narração, salvo quando a linha de fecho não teria tempo
   * de ser lida — aí ele estica, e a sobra é silêncio com o quadro parado.
   *
   * A conta parte da ÚLTIMA PALAVRA, não do começo da cena: as palavras
   * entram quando são faladas, então a frase só fica inteira na tela no
   * fim. Medir pelo começo da cena dá uma folga que não existe.
   */
  const ultimaCena = entrada.cenas[entrada.cenas.length - 1];
  const ultimaPalavra = ultimaCena?.palavras[ultimaCena.palavras.length - 1];
  const duracaoFilme = ultimaPalavra
    ? Math.max(duracao, ultimaPalavra.inicio + MINIMO_LINHA_FINAL)
    : duracao;

  const total = duracaoFilme.toFixed(3);

  /*
   * A última cena vai até o fim do filme, exatamente como o fundo. Antes
   * ela parava uma fração antes, por precaução contra o runtime devolver
   * o clipe a t=0 no último instante — precaução errada: o #fundo sempre
   * durou o filme inteiro e desenha o último quadro sem problema. O preço
   * da precaução era meio segundo de tela preta no fim do reel, que é o
   * pior lugar possível para um quadro vazio.
   */
  const cenas = entrada.cenas
    .map((cena, i, todas) => ({
      ...cena,
      fim: i === todas.length - 1 ? duracaoFilme : Math.min(cena.fim, duracaoFilme),
    }))
    .filter((cena) => cena.fim - cena.inicio > 0.2);

  const marcacao = cenas.map(marcacaoDaCena).join("\n");
  const tweens = cenas
    .map((cena, i) => tweensDaCena(cena, i, i === cenas.length - 1))
    .join("\n");

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${LARGURA}, height=${ALTURA}" />
    <script src="assets/gsap.min.js"></script>
    <style>
      :root {
        --fundo: ${cores.fundo};
        --texto: ${cores.texto};
        --destaque: ${cores.destaque};
        --font-display: system-ui, sans-serif;
      }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        width: ${LARGURA}px;
        height: ${ALTURA}px;
        overflow: hidden;
        background: var(--fundo);
      }
      #root {
        position: relative;
        width: 100%;
        height: 100%;
        background: var(--fundo);
        font-family: var(--font-display);
      }

      /*
       * O fundo ocupa o quadro inteiro. Vertical com as pontas vazias fica
       * com cara de vídeo cortado, mesmo que a UI do app cubra.
       */
      #fundo {
        position: absolute;
        inset: 0;
        background:
          radial-gradient(900px 900px at 50% 18%, ${luz(0.16)}, transparent 70%),
          /*
           * Este é novo e fica atrás da figura, centrado em y≈1230. A luz
           * de antes vinha do canto esquerdo e deixava o meio do quadro —
           * justamente onde o desenho mora — mais escuro que o topo e que
           * o rodapé. O desenho parecia recortado e colado.
           */
          radial-gradient(760px 760px at 50% 64%, ${luz(0.11)}, transparent 70%),
          radial-gradient(820px 820px at 16% 92%, ${luz(0.08)}, transparent 72%),
          var(--fundo);
      }
      /*
       * O terço de baixo. Nada legível pode ir ali — abaixo de y=1260 o
       * TikTok escreve a legenda e o @ por cima — mas preto liso faz o
       * quadro parecer cortado. Então a composição desce: um arco amplo,
       * com a borda acesa, que fecha o quadro por baixo sem disputar
       * espaço com informação nenhuma.
       */
      #base {
        position: absolute;
        left: -520px;
        right: -520px;
        /*
         * -1040 põe a linha do horizonte em y≈1580. Em -780 ela ficava em
         * 1320 e cortava a figura ao meio, agora que a figura desceu e vai
         * até 1495. O horizonte tem que passar por baixo dela, não através.
         */
        bottom: -1040px;
        height: 1380px;
        border-radius: 50% 50% 0 0 / 40% 40% 0 0;
        /*
         * A borda acesa é o elemento; o preenchimento é só o que tira o
         * preto liso de baixo dela. Com o preenchimento forte vira uma
         * mancha marrom, que é pior que o vazio. Bem mais largo que o
         * quadro para a curva ser um horizonte e não uma cúpula.
         */
        border-top: 3px solid ${comAlfa(cores.destaque, look.arco)};
        background: radial-gradient(
          58% 64% at 50% 0%,
          ${luz(0.075)},
          ${luz(0.02)} 48%,
          transparent 72%
        );
      }
      #grade {
        position: absolute;
        inset: -10%;
        ${cssDoTratamento(look)}
      }

      .cena, .cena-interna {
        position: absolute;
        inset: 0;
      }
      .cena-texto {
        position: absolute;
        left: 0;
        right: 0;
        top: ${FAIXA_TOPO}px;
        height: ${FAIXA_BASE - FAIXA_TOPO}px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0 ${MARGEM_LATERAL}px;
        text-align: center;
      }
      /*
       * O motivo é recuado à esquerda de propósito: abaixo de y=840 o
       * trilho de botões do TikTok come o quadro a partir de x=780.
       * Centralizar jogaria metade da figura debaixo dos botões.
       */
      /*
       * O viewBox continua 660×420 e a caixa é maior: é isso que amplia o
       * desenho sem tocar em motivo nenhum. Se os dois crescessem juntos,
       * a figura só ganharia margem.
       */
      .cena-motivo {
        position: absolute;
        left: ${MOTIVO_X}px;
        top: ${MOTIVO_TOPO}px;
        width: ${MOTIVO_CAIXA_LARGURA}px;
        height: ${MOTIVO_CAIXA_ALTURA}px;
        overflow: visible;
      }
      .frase {
        color: var(--texto);
        font-weight: 700;
        line-height: 1.18;
        letter-spacing: -0.02em;
      }
      .palavra { display: inline-block; margin: 0 0.16em 0 0; }
      .palavra--destaque { color: var(--destaque); }

    </style>
  </head>
  <body>
    <div
      id="root"
      data-composition-id="motion"
      data-start="0"
      data-duration="${total}"
      data-width="${LARGURA}"
      data-height="${ALTURA}"
      data-fps="30"
    >
      <div class="clip" id="fundo" data-start="0" data-duration="${total}" data-track-kind="graphics">
        <div id="grade"></div>
        <!-- O arco sangra para fora do quadro de propósito: é o que faz a
             curva ler como curva e não como uma faixa colada na borda. -->
        <div id="base" data-layout-allow-overflow></div>
      </div>

${marcacao}


      <!--
        O áudio é um elemento com tempo como qualquer outro: sem data-start
        o runtime não assume a reprodução, e o preview e o render divergem.
        A duração é a da narração, não a do filme — o filme pode ser maior.
      -->
      <audio
        id="narracao"
        src="assets/${escapar(audio)}"
        data-start="0"
        data-duration="${duracao.toFixed(3)}"
      ></audio>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });

      /*
       * O fundo respira devagar: sem isso o quadro é uma imagem parada
       * atrás do texto, e o check reclama de filme sem movimento.
       */
      tl.fromTo("#grade", { xPercent: 0, yPercent: 0 }, { xPercent: -3, yPercent: -4, duration: ${total}, ease: "none", immediateRender: false }, 0);
      tl.fromTo("#base", { y: 34 }, { y: -34, duration: ${total}, ease: "none", immediateRender: false }, 0);

${tweens}

      window.__timelines = window.__timelines || {};
      window.__timelines["motion"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
`;
}
