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
};

/*
 * A paleta é a mesma do restante da marca. O destaque é claro, então o
 * texto que senta em cima dele usa o fundo, nunca branco.
 */
const CORES = {
  fundo: "#111113",
  texto: "#F4F1EA",
  destaque: "#FFB547",
} as const;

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
 * O terço de baixo não leva texto, mas também não fica vazio: vídeo
 * vertical com metade do quadro morta parece corte mal feito, e a UI do
 * app cobrindo aquilo não é desculpa. Vai uma barra de níveis ali.
 */
const ONDA_TOPO = 900;
const ONDA_ALTURA = 320;
const ONDA_BARRAS = 18;

/*
 * Uma cena não pode terminar junto com o fim do áudio: o runtime devolve a
 * cena para t=0 nos últimos instantes e o último quadro se perde. Sobra
 * folga no fim e o quadro final fica congelado até a narração acabar.
 */
const FOLGA_FINAL = 0.4;

/*
 * A linha de fecho precisa ficar legível. Se a narração acabar logo depois
 * dela, o filme estica além do áudio e segura o último quadro em silêncio
 * — o tempo de ler a chamada antes do vídeo cortar.
 */
const MINIMO_LINHA_FINAL = 2.6;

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
function corpoDaFrase(palavras: Palavra[]): number {
  const caracteres = palavras.reduce((soma, p) => soma + p.texto.length + 1, 0);
  if (caracteres <= 40) return 84;
  if (caracteres <= 70) return 68;
  if (caracteres <= 110) return 56;
  return 46;
}

/*
 * A barra de níveis. As alturas saem de uma fórmula fixa, calculada aqui
 * na geração e gravada no HTML como número: nada de Math.random em tempo
 * de execução, senão cada frame do render sairia diferente do anterior.
 */
function alturaDaBarra(barra: number, passo: number): number {
  const onda =
    Math.sin(barra * 0.7 + passo * 1.3) * 0.34 +
    Math.sin(barra * 1.9 - passo * 0.8) * 0.2 +
    Math.sin(passo * 2.1) * 0.12;
  return Number(Math.min(Math.max(0.5 + onda, 0.12), 1).toFixed(3));
}

function marcacaoDaOnda(): string {
  const barras = Array.from(
    { length: ONDA_BARRAS },
    (_, i) => `<div class="onda-barra" id="onda${i}"></div>`,
  ).join("\n        ");

  return `      <div class="clip" id="onda" data-start="0" data-duration="DURACAO_TOTAL" data-track-kind="graphics">
        ${barras}
      </div>`;
}

function tweensDaOnda(total: number): string {
  const PASSOS = 8;

  return Array.from({ length: ONDA_BARRAS }, (_, i) => {
    const quadros = Array.from({ length: PASSOS }, (_, p) => alturaDaBarra(i, p));
    return `  tl.to("#onda${i}", { keyframes: { scaleY: [${quadros.join(", ")}], ease: "sine.inOut" }, duration: ${total.toFixed(3)} }, 0);`;
  }).join("\n");
}

function marcacaoDaCena(cena: Cena, indice: number): string {
  const corpo = corpoDaFrase(cena.palavras);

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
        <div class="cena-interna" id="cena${indice}i" style="font-size: ${corpo}px">
          <p class="frase">
            ${palavras}
          </p>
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
  cena.palavras.forEach((palavra, i) => {
    const quando = Math.min(Math.max(palavra.inicio, cena.inicio), cena.fim - 0.12);

    // As palavras já faladas no frame 0 ficam no lugar, pelo mesmo motivo.
    if (abertura && quando <= 0.08) return;

    linhas.push(
      `  tl.fromTo("#c${indice}p${i}", { opacity: 0.18, y: 10 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out", immediateRender: false }, ${quando.toFixed(3)});`,
    );
  });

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
    ? Math.max(duracao, ultimaPalavra.inicio + MINIMO_LINHA_FINAL + FOLGA_FINAL)
    : duracao;

  const total = duracaoFilme.toFixed(3);
  const fimSeguro = Math.max(duracaoFilme - FOLGA_FINAL, 0.5);

  /*
   * Nenhuma cena encosta no fim do áudio. A última é o caso oposto: ela
   * se estica até o fim do filme, senão some junto com a narração e a
   * chamada fica no ar por tempo nenhum.
   */
  const cenas = entrada.cenas
    .map((cena, i, todas) => ({
      ...cena,
      fim: i === todas.length - 1 ? fimSeguro : Math.min(cena.fim, fimSeguro),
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
        --fundo: ${CORES.fundo};
        --texto: ${CORES.texto};
        --destaque: ${CORES.destaque};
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
          radial-gradient(900px 900px at 50% 18%, rgba(255, 181, 71, 0.16), transparent 70%),
          radial-gradient(700px 700px at 15% 85%, rgba(255, 181, 71, 0.08), transparent 70%),
          var(--fundo);
      }
      #grade {
        position: absolute;
        inset: -10%;
        background-image:
          linear-gradient(rgba(244, 241, 234, 0.05) 1px, transparent 1px),
          linear-gradient(90deg, rgba(244, 241, 234, 0.05) 1px, transparent 1px);
        background-size: 96px 96px;
      }

      .cena {
        position: absolute;
        left: 0;
        right: 0;
        top: ${FAIXA_TOPO}px;
        height: ${FAIXA_BASE - FAIXA_TOPO}px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0 ${MARGEM_LATERAL}px;
      }
      .cena-interna {
        width: 100%;
        text-align: center;
      }
      .frase {
        color: var(--texto);
        font-weight: 700;
        line-height: 1.18;
        letter-spacing: -0.02em;
      }
      .palavra { display: inline-block; margin: 0 0.16em 0 0; }
      .palavra--destaque { color: var(--destaque); }

      #onda {
        position: absolute;
        left: 0;
        right: 0;
        top: ${ONDA_TOPO}px;
        height: ${ONDA_ALTURA}px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 0 72px;
      }
      .onda-barra {
        flex: 1;
        height: 100%;
        min-width: 0;
        border-radius: 999px;
        transform-origin: 50% 50%;
        background: linear-gradient(
          180deg,
          rgba(255, 181, 71, 0.55),
          rgba(255, 181, 71, 0.12)
        );
      }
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
      </div>

${marcacao}

${marcacaoDaOnda().replace("DURACAO_TOTAL", total)}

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
${tweensDaOnda(duracaoFilme)}

${tweens}

      window.__timelines = window.__timelines || {};
      window.__timelines["motion"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
`;
}
