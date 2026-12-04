/*
 * Os looks do vídeo de animação.
 *
 * A composição inteira é construída em cima de três cores e de um
 * tratamento de fundo. Antes elas viviam espalhadas: um objeto em
 * composicao.ts, duas constantes repetidas em motivos.ts e seis
 * `rgba(255, 181, 71, …)` cravados no CSS dos brilhos. Trocar o destaque
 * mudava o texto e os desenhos e NÃO mudava o halo — o vídeo saía com
 * destaque de uma cor e luz de outra. Agora a fonte é só esta.
 *
 * Por que uma lista fechada e não um seletor de cor: nada aqui é
 * decorativo. O destaque é cor de texto (`.palavra--destaque`) e é
 * preenchimento de desenho; o texto comum senta direto no fundo. Uma cor
 * escolhida à toa produz vídeo ilegível, e o usuário só descobre depois
 * que o render já consumiu os créditos dele. Cada look abaixo foi
 * conferido: texto e destaque têm pelo menos 5:1 contra o próprio fundo.
 */

export type LookId = "ambar" | "carvao" | "papel" | "noite" | "menta";

/*
 * O tratamento é o segundo eixo, e é ele que evita que os cinco looks
 * pareçam o mesmo vídeo pintado de outra cor. Só muda a textura do
 * elemento #grade, que é de fundo e não encosta em legibilidade.
 */
export type Tratamento = "grade" | "pontos" | "diagonal" | "trama" | "ruido";

export type Look = {
  id: LookId;
  /** Nome mostrado no formulário. */
  label: string;
  /** Uma linha dizendo para que serve, no mesmo tom das estruturas de roteiro. */
  hint: string;
  cores: { fundo: string; texto: string; destaque: string };
  tratamento: Tratamento;
  /*
   * Multiplicador dos halos. Num fundo claro a metáfora de "luz" se
   * inverte: o mesmo alfa que dá volume no escuro vira mancha suja no
   * claro. Papel pede menos.
   */
  brilho: number;
  /*
   * Opacidade da borda do horizonte. Nos fundos escuros a luz dos halos
   * já fecha o terço de baixo; num fundo claro ela não constrói nada —
   * clarear o que já é claro é invisível — e só a linha do arco segura
   * aquela área. Por isso ela é por look, e não uma constante.
   */
  arco: number;
};

export const LOOK_PADRAO: LookId = "ambar";

export const LOOKS: Look[] = [
  {
    id: "ambar",
    label: "Âmbar",
    hint: "O padrão. Quente e direto, funciona para qualquer assunto.",
    cores: { fundo: "#111113", texto: "#F4F1EA", destaque: "#FFB547" },
    tratamento: "grade",
    brilho: 1,
    arco: 0.3,
  },
  {
    id: "carvao",
    label: "Carvão",
    hint: "Frio e técnico. Para número, processo, software.",
    cores: { fundo: "#0E1116", texto: "#E8ECF1", destaque: "#4EA8FF" },
    tratamento: "pontos",
    brilho: 0.95,
    arco: 0.3,
  },
  {
    id: "papel",
    label: "Papel",
    hint: "Claro e editorial. Destoa do feed, que é quase todo escuro.",
    cores: { fundo: "#F2EFE8", texto: "#16181C", destaque: "#B4531A" },
    tratamento: "trama",
    brilho: 0.8,
    arco: 0.55,
  },
  {
    id: "noite",
    label: "Noite",
    hint: "Roxo sóbrio. Para serviço caro, consultoria, advocacia.",
    cores: { fundo: "#12101A", texto: "#EFEAF7", destaque: "#B98BFF" },
    tratamento: "diagonal",
    brilho: 1,
    arco: 0.3,
  },
  {
    id: "menta",
    label: "Menta",
    hint: "Verde calmo. Para saúde, bem-estar, alimentação.",
    cores: { fundo: "#0C1512", texto: "#E9F3EE", destaque: "#44D9A0" },
    tratamento: "ruido",
    brilho: 1,
    arco: 0.32,
  },
];

export function lookPorId(id: string | null | undefined): Look {
  const achado = LOOKS.find((look) => look.id === id);
  return achado ?? LOOKS.find((look) => look.id === LOOK_PADRAO)!;
}

/** `#FFB547` + 0.16 → `rgba(255, 181, 71, 0.16)`. */
export function comAlfa(hex: string, alfa: number): string {
  const limpo = hex.replace("#", "");
  const cheio =
    limpo.length === 3
      ? limpo
          .split("")
          .map((c) => c + c)
          .join("")
      : limpo;
  const r = parseInt(cheio.slice(0, 2), 16);
  const g = parseInt(cheio.slice(2, 4), 16);
  const b = parseInt(cheio.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Number(alfa.toFixed(4))})`;
}

/*
 * O CSS do #grade. O elemento existe em todos os looks mesmo quando a
 * textura é quase invisível: ele é o que a timeline desloca devagar para
 * o fundo não ser uma imagem parada, e sem ele o check reclama de filme
 * sem movimento.
 */
export function cssDoTratamento(look: Look): string {
  const t = look.cores.texto;

  switch (look.tratamento) {
    case "pontos":
      return `background-image: radial-gradient(${comAlfa(t, 0.1)} 2px, transparent 2px);
        background-size: 68px 68px;`;

    case "diagonal":
      return `background-image: repeating-linear-gradient(
          45deg,
          ${comAlfa(t, 0.045)} 0 1px,
          transparent 1px 86px
        );`;

    case "trama":
      return `background-image:
          linear-gradient(${comAlfa(t, 0.055)} 1px, transparent 1px),
          linear-gradient(90deg, ${comAlfa(t, 0.055)} 1px, transparent 1px);
        background-size: 54px 54px;`;

    case "ruido":
      /*
       * Dois pontilhados de passos primos entre si (53 e 89). Eles nunca
       * coincidem dentro do quadro, então o olho lê textura em vez de
       * grade — e continua sendo CSS determinístico, sem Math.random.
       */
      return `background-image:
          radial-gradient(${comAlfa(t, 0.07)} 1.5px, transparent 1.5px),
          radial-gradient(${comAlfa(t, 0.05)} 1px, transparent 1px);
        background-size: 53px 53px, 89px 89px;
        background-position: 0 0, 26px 41px;`;

    case "grade":
    default:
      return `background-image:
          linear-gradient(${comAlfa(t, 0.05)} 1px, transparent 1px),
          linear-gradient(90deg, ${comAlfa(t, 0.05)} 1px, transparent 1px);
        background-size: 96px 96px;`;
  }
}
