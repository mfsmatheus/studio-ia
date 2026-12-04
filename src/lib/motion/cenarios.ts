/*
 * Os cenários de fundo.
 *
 * O look (./looks) escolhe as CORES. O cenário escolhe a CENA: o que está
 * desenhado atrás do texto. Eram a mesma coisa até aqui, e por isso os
 * cinco looks pareciam o mesmo vídeo pintado de outro jeito — todos têm
 * três halos radiais, uma textura e o arco do horizonte, sempre nas mesmas
 * posições. Trocar a cor não troca a cena.
 *
 * Os dois eixos são independentes de propósito: 5 looks × 6 cenários dão
 * 30 combinações a partir de 11 peças. Em troca, cada cenário aqui tem que
 * funcionar em qualquer paleta — inclusive no Papel, que é claro. Por isso
 * nenhum cenário crava cor: todos derivam do look recebido.
 *
 * A composição desenha sempre os MESMOS TRÊS elementos (#fundo, #grade,
 * #base) e cada cenário só diz como eles ficam. Isso não é arbitrário: a
 * timeline move #grade e #base devagar, e é esse movimento que impede o
 * `check` de reprovar o filme por quadro parado. Um cenário que apagasse
 * um deles perderia o movimento junto.
 *
 * Nenhum pode pôr transform em #grade ou #base: a timeline anima
 * xPercent/yPercent/y nos dois, e transform do CSS seria sobrescrito.
 */

import { comAlfa, type Look } from "./looks";

export type CenarioId =
  | "horizonte"
  | "malha"
  | "ondas"
  | "pautado"
  | "vinheta"
  | "formas"
  | "concreto"
  | "ardosia"
  | "amassado";

/*
 * Os três últimos têm foto por trás. Ela entra no #grade — o elemento que
 * já desliza devagar — então ganha o parallaxe sem nenhum tween novo.
 *
 * As imagens são guardadas em cinza, de propósito: assim obedecem à cor do
 * look em vez de brigar com ela, e as três juntas pesam 85 KB. A opacidade
 * baixa não é só estética, é o que mantém o contraste do texto; cada
 * combinação foi conferida com `hyperframes check`.
 */
export type ImagemDeFundo = {
  /** Nome em public/fundos/ e dentro de assets/ no projeto gerado. */
  arquivo: string;
  /** background-size/repeat — seamless entra lado a lado, foto cobre. */
  encaixe: string;
  /** Quanto da foto aparece. */
  opacidade: number;
  /*
   * Como ela se mistura com o fundo. `normal` serve para foto de vinco
   * grande, que tem estrutura própria. Para textura fina não serve: cinza
   * em opacidade baixa sobre fundo escuro só CLAREIA o quadro por igual,
   * e o concreto sumia — virava um retângulo cinza liso. Com `overlay` a
   * imagem modula o que está embaixo, então o claro acende e o escuro
   * aprofunda, e o grão aparece sem lavar a cor do look.
   */
  mistura: "normal" | "overlay";
};

export type Cenario = {
  id: CenarioId;
  label: string;
  hint: string;
  /** `background` do #fundo, que ocupa o quadro inteiro. */
  fundo: (look: Look) => string;
  /** Propriedades do #grade, a textura que anda devagar. */
  grade: (look: Look) => string;
  /** Propriedades do #base, a forma do rodapé que sobe e desce. */
  base: (look: Look) => string;
  /** Presente só nos cenários fotográficos. */
  imagem?: ImagemDeFundo;
};

export const CENARIO_PADRAO: CenarioId = "horizonte";

/** Alfa de luz já ajustado ao look: fundo claro pede halo mais fraco. */
function luz(look: Look, alfa: number): string {
  return comAlfa(look.cores.destaque, alfa * look.brilho);
}

function tinta(look: Look, alfa: number): string {
  return comAlfa(look.cores.texto, alfa);
}

export const CENARIOS: Cenario[] = [
  {
    id: "horizonte",
    label: "Horizonte",
    hint: "O padrão. Luz vinda de cima e uma curva fechando o rodapé.",
    /*
     * Valores iguais aos de antes deste arquivo existir, para que todo
     * vídeo já feito continue saindo igual. O halo do meio fica atrás da
     * figura: sem ele o centro do quadro — justamente onde o desenho mora
     * — ficava mais escuro que o topo e que o rodapé.
     */
    fundo: (l) => `
          radial-gradient(900px 900px at 50% 18%, ${luz(l, 0.16)}, transparent 70%),
          radial-gradient(760px 760px at 50% 64%, ${luz(l, 0.11)}, transparent 70%),
          radial-gradient(820px 820px at 16% 92%, ${luz(l, 0.08)}, transparent 72%),
          var(--fundo)`,
    grade: (l) => `
        background-image:
          linear-gradient(${tinta(l, 0.05)} 1px, transparent 1px),
          linear-gradient(90deg, ${tinta(l, 0.05)} 1px, transparent 1px);
        background-size: 96px 96px;`,
    base: (l) => `
        left: -520px;
        right: -520px;
        bottom: -1040px;
        height: 1380px;
        border-radius: 50% 50% 0 0 / 40% 40% 0 0;
        border-top: 3px solid ${comAlfa(l.cores.destaque, l.arco)};
        background: radial-gradient(
          58% 64% at 50% 0%,
          ${luz(l, 0.075)},
          ${luz(l, 0.02)} 48%,
          transparent 72%
        );`,
  },

  {
    id: "malha",
    label: "Malha",
    hint: "Manchas de luz espalhadas, sem linha de chão. Solto e moderno.",
    /*
     * Cinco manchas em posições que não formam fila nem simetria: o olho
     * lê "iluminação" em vez de "padrão". A do meio é a mais forte porque
     * é ela que sustenta a figura.
     */
    fundo: (l) => `
          radial-gradient(620px 560px at 18% 12%, ${luz(l, 0.14)}, transparent 68%),
          radial-gradient(540px 600px at 86% 30%, ${luz(l, 0.1)}, transparent 66%),
          radial-gradient(880px 820px at 50% 62%, ${luz(l, 0.13)}, transparent 70%),
          radial-gradient(500px 520px at 10% 84%, ${luz(l, 0.09)}, transparent 68%),
          radial-gradient(620px 540px at 92% 92%, ${luz(l, 0.1)}, transparent 70%),
          var(--fundo)`,
    grade: (l) => `
        background-image: radial-gradient(${tinta(l, 0.07)} 1.5px, transparent 1.5px);
        background-size: 76px 76px;`,
    /*
     * Sem arco: aqui o rodapé é só mais uma mancha, bem larga e baixa. O
     * elemento continua existindo porque é ele que a timeline move.
     */
    base: (l) => `
        left: -200px;
        right: -200px;
        bottom: -320px;
        height: 760px;
        border-radius: 50%;
        background: radial-gradient(50% 50% at 50% 50%, ${luz(l, 0.1)}, transparent 70%);`,
  },

  {
    id: "ondas",
    label: "Ondas",
    hint: "Camadas curvas subindo do rodapé. Dá movimento sem distrair.",
    fundo: (l) => `
          radial-gradient(1000px 700px at 50% 8%, ${luz(l, 0.13)}, transparent 72%),
          radial-gradient(900px 900px at 50% 70%, ${luz(l, 0.09)}, transparent 70%),
          var(--fundo)`,
    /*
     * Faixas horizontais largas e muito fracas. Quando o #grade desliza na
     * vertical elas passam como maré, que é o efeito.
     */
    grade: (l) => `
        background-image: repeating-linear-gradient(
          0deg,
          ${tinta(l, 0.05)} 0 2px,
          transparent 2px 120px
        );`,
    /*
     * Três arcos concêntricos, desenhados como anéis finos dentro de um
     * elemento só: o HTML da composição tem um #base e inventar irmãos
     * aqui quebraria os tweens que o procuram pelo id.
     *
     * A primeira tentativa usou box-shadow deslocado para copiar a curva.
     * Não serve: a cópia do box-shadow é CHEIA, não contorno, então as
     * três viraram uma massa sólida que subia até o desenho. Com parada
     * dura no radial-gradient sai linha de verdade.
     */
    base: (l) => `
        left: -300px;
        right: -300px;
        bottom: -180px;
        height: 880px;
        background:
          radial-gradient(124% 100% at 50% 100%, transparent 57.6%, ${comAlfa(l.cores.destaque, l.arco)} 57.8%, transparent 58.5%),
          radial-gradient(124% 100% at 50% 100%, transparent 70.6%, ${comAlfa(l.cores.destaque, l.arco * 0.6)} 70.8%, transparent 71.5%),
          radial-gradient(124% 100% at 50% 100%, transparent 83.6%, ${comAlfa(l.cores.destaque, l.arco * 0.35)} 83.8%, transparent 84.5%),
          radial-gradient(100% 72% at 50% 100%, ${luz(l, 0.07)}, transparent 72%);`,
  },

  {
    id: "pautado",
    label: "Pautado",
    hint: "Linhas de caderno. Combina com conteúdo de ensinar e explicar.",
    fundo: (l) => `
          radial-gradient(1100px 900px at 50% 24%, ${luz(l, 0.1)}, transparent 74%),
          var(--fundo)`,
    /*
     * Só horizontais, no espaçamento de pauta. A margem vertical é a
     * segunda camada — uma linha só, perto da borda esquerda, como num
     * caderno de verdade.
     */
    grade: (l) => `
        background-image:
          repeating-linear-gradient(
            0deg,
            ${tinta(l, 0.1)} 0 1px,
            transparent 1px 72px
          ),
          linear-gradient(90deg, transparent 0 196px, ${comAlfa(l.cores.destaque, 0.32)} 196px 199px, transparent 199px);`,
    /*
     * Sem arco: caderno não tem horizonte. O rodapé é a borda de baixo da
     * folha — uma faixa reta com um filete aceso em cima. Com a curva aqui
     * o cenário ficava quase igual ao Horizonte, que é o que ele deveria
     * justamente não parecer.
     */
    base: (l) => `
        left: 0;
        right: 0;
        bottom: -60px;
        height: 420px;
        border-top: 2px solid ${comAlfa(l.cores.destaque, l.arco * 0.9)};
        background: linear-gradient(0deg, transparent 0%, ${luz(l, 0.07)} 100%);`,
  },

  {
    id: "vinheta",
    label: "Vinheta",
    hint: "Quase liso, com as bordas fechando. O mais sóbrio dos seis.",
    /*
     * A ordem importa: a vinheta é a ÚLTIMA antes da cor de fundo, para
     * escurecer por cima do halo central em vez de ser apagada por ele.
     */
    fundo: (l) => `
          radial-gradient(700px 700px at 50% 44%, ${luz(l, 0.12)}, transparent 68%),
          radial-gradient(120% 90% at 50% 50%, transparent 38%, ${tinta(l, 0.22)} 100%),
          var(--fundo)`,
    /*
     * Textura quase invisível, mas existe: é ela que a timeline move, e
     * sem nada visível o check reprova o filme por quadro parado.
     */
    grade: (l) => `
        background-image: radial-gradient(${tinta(l, 0.04)} 1px, transparent 1px);
        background-size: 110px 110px;`,
    base: (l) => `
        left: -300px;
        right: -300px;
        bottom: -420px;
        height: 860px;
        border-radius: 50%;
        background: radial-gradient(50% 50% at 50% 50%, ${luz(l, 0.08)}, transparent 68%);`,
  },

  {
    id: "formas",
    label: "Formas",
    hint: "Blocos geométricos grandes atrás do texto. Gráfico e marcante.",
    /*
     * Dois blocos chapados em diagonal, com um halo entre eles. Chapado e
     * não degradê: é o que dá a cara gráfica. A opacidade é baixa o
     * bastante para o texto não ter que disputar.
     *
     * A parada do primeiro é 60%, não 38%, e isso é geometria, não gosto.
     * A borda de um gradiente de 135deg é a reta x+y=c, com c = parada ×
     * 3000. Em 38% ela é x+y=1140, e os cantos do bloco de texto (x de 200
     * a 880, y de 240 a 840) somam de 440 a 1720 — ou seja, a borda
     * atravessava a frase pelo meio e cada linha ficava apoiada em dois
     * fundos. Saiu assim em produção: "Salve este vídeo / antes da sua /
     * próxima proposta" com um corte diagonal no meio.
     *
     * Em 60% a reta é x+y=1800, passa 80px além do canto mais distante do
     * texto, e a frase inteira fica de um lado só. O bloco continua grande
     * e a borda continua dura: ela só deixou de cortar palavra.
     */
    fundo: (l) => `
          linear-gradient(135deg, ${luz(l, 0.14)} 0 60%, transparent 60%),
          linear-gradient(315deg, ${tinta(l, 0.06)} 0 30%, transparent 30%),
          radial-gradient(760px 760px at 50% 56%, ${luz(l, 0.1)}, transparent 70%),
          var(--fundo)`,
    grade: (l) => `
        background-image: repeating-linear-gradient(
          45deg,
          ${tinta(l, 0.05)} 0 2px,
          transparent 2px 64px
        );`,
    /*
     * Um bloco de canto arredondado em vez de curva: a mesma linguagem
     * reta dos blocos de cima.
     *
     * Mas SAINDO do quadro pelos lados. Com `left: 60px; right: 60px` os
     * dois cantos arredondados ficavam à vista e o rodapé virava um
     * retângulo fechado de contorno aceso, com 460px de altura visível e
     * nada dentro: o olho lia um cartão vazio esperando conteúdo, não um
     * chão. É o mesmo defeito que o Amassado teve, por outro caminho.
     *
     * Com -160px os cantos de 120px caem fora do quadro e o que sobra é
     * uma linha de horizonte reta com o filete no destaque — geométrica,
     * como o cenário pede, e sem fechar forma nenhuma.
     */
    base: (l) => `
        left: -160px;
        right: -160px;
        bottom: -640px;
        height: 1100px;
        border-radius: 120px 120px 0 0;
        border-top: 3px solid ${comAlfa(l.cores.destaque, l.arco)};
        background: linear-gradient(
          0deg,
          transparent 40%,
          ${luz(l, 0.07)} 100%
        );`,
  },

  /* --- Cenários com foto ------------------------------------------- */

  {
    id: "concreto",
    label: "Concreto",
    hint: "Parede de concreto por trás. Áspero, urbano, sem enfeite.",
    imagem: {
      arquivo: "concreto.webp",
      encaixe: "background-size: 900px 900px;",
      opacidade: 0.5,
      mistura: "overlay",
    },
    fundo: (l) => `
          radial-gradient(1000px 900px at 50% 16%, ${luz(l, 0.12)}, transparent 72%),
          radial-gradient(820px 820px at 50% 66%, ${luz(l, 0.09)}, transparent 70%),
          var(--fundo)`,
    grade: () => imagemCss("concreto.webp", "background-size: 900px 900px;", 0.5, "overlay"),
    base: (l) => `
        left: -520px;
        right: -520px;
        bottom: -1040px;
        height: 1380px;
        border-radius: 50% 50% 0 0 / 40% 40% 0 0;
        border-top: 3px solid ${comAlfa(l.cores.destaque, l.arco)};
        background: radial-gradient(58% 64% at 50% 0%, ${luz(l, 0.06)}, transparent 72%);`,
  },

  {
    id: "ardosia",
    label: "Ardósia",
    hint: "Pedra bruta, de grão grosso. Pesa mais que o concreto.",
    imagem: {
      arquivo: "ardosia.webp",
      encaixe: "background-size: 980px 980px;",
      opacidade: 0.45,
      mistura: "overlay",
    },
    fundo: (l) => `
          radial-gradient(900px 800px at 50% 20%, ${luz(l, 0.13)}, transparent 70%),
          radial-gradient(120% 90% at 50% 50%, transparent 42%, ${tinta(l, 0.18)} 100%),
          var(--fundo)`,
    grade: () => imagemCss("ardosia.webp", "background-size: 980px 980px;", 0.45, "overlay"),
    base: (l) => `
        left: -300px;
        right: -300px;
        bottom: -420px;
        height: 860px;
        border-radius: 50%;
        background: radial-gradient(50% 50% at 50% 50%, ${luz(l, 0.08)}, transparent 68%);`,
  },

  {
    id: "amassado",
    label: "Amassado",
    hint: "Papel amassado em contraluz. Vinco grande, bom para história.",
    imagem: {
      arquivo: "papel.webp",
      encaixe: "background-size: cover; background-position: center; background-repeat: no-repeat;",
      opacidade: 0.2,
      mistura: "normal",
    },
    fundo: (l) => `
          radial-gradient(1100px 900px at 50% 22%, ${luz(l, 0.11)}, transparent 74%),
          var(--fundo)`,
    grade: () =>
      imagemCss(
        "papel.webp",
        "background-size: cover; background-position: center; background-repeat: no-repeat;",
        0.2,
        "normal",
      ),
    /*
     * Degradê longo, sem borda. A primeira versão era uma faixa reta de
     * 420px com `border-top` — a "borda da folha". Nos testes com fundo
     * liso passava; com a foto atrás virou um risco atravessando o quadro,
     * porque a faixa lavava a textura e o corte ficava à vista.
     *
     * Agora a tinta é mais forte embaixo e some para cima ao longo de
     * 760px, então o rodapé fecha o quadro sem cortar nada. O `bottom`
     * negativo é folga para o tween que move o elemento 34px para cima:
     * em zero apareceria uma fresta na borda de baixo.
     */
    base: (l) => `
        left: 0;
        right: 0;
        bottom: -60px;
        height: 760px;
        background: linear-gradient(
          0deg,
          ${luz(l, 0.1)} 0%,
          ${luz(l, 0.05)} 34%,
          transparent 100%
        );`,
  },
];

/*
 * O caminho é relativo ao index.html do projeto gerado. Quem copia o
 * arquivo para lá é o render (src/lib/motion/render.ts), a partir de
 * public/fundos/.
 */
function imagemCss(
  arquivo: string,
  encaixe: string,
  opacidade: number,
  mistura: "normal" | "overlay",
): string {
  return `background-image: url("assets/${arquivo}");
        ${encaixe}
        opacity: ${opacidade};
        mix-blend-mode: ${mistura};`;
}

export function cenarioPorId(id: string | null | undefined): Cenario {
  const achado = CENARIOS.find((cenario) => cenario.id === id);
  return achado ?? CENARIOS.find((cenario) => cenario.id === CENARIO_PADRAO)!;
}
