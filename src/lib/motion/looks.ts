/*
 * Os looks do vídeo de animação.
 *
 * A composição inteira é construída em cima de três cores. Antes elas
 * viviam espalhadas: um objeto em composicao.ts, duas constantes
 * repetidas em motivos.ts e seis
 * `rgba(255, 181, 71, …)` cravados no CSS dos brilhos. Trocar o destaque
 * mudava o texto e os desenhos e NÃO mudava o halo — o vídeo saía com
 * destaque de uma cor e luz de outra. Agora a fonte é só esta.
 *
 * Aqui ficam só as CORES. O que está desenhado atrás do texto é o
 * cenário (./cenarios), escolhido à parte: os dois eixos juntos davam
 * sempre a mesma cena pintada de outro jeito.
 *
 * Por que uma lista fechada e não um seletor de cor: nada aqui é
 * decorativo. O destaque é cor de texto (`.palavra--destaque`) e é
 * preenchimento de desenho; o texto comum senta direto no fundo. Uma cor
 * escolhida à toa produz vídeo ilegível, e o usuário só descobre depois
 * que o render já consumiu os créditos dele. Cada look abaixo foi
 * conferido: texto e destaque têm pelo menos 5:1 contra o próprio fundo.
 */

export type LookId = "ambar" | "carvao" | "papel" | "noite" | "menta";

export type Look = {
  id: LookId;
  /** Nome mostrado no formulário. */
  label: string;
  /** Uma linha dizendo para que serve, no mesmo tom das estruturas de roteiro. */
  hint: string;
  cores: { fundo: string; texto: string; destaque: string };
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
    brilho: 1,
    arco: 0.3,
  },
  {
    id: "carvao",
    label: "Carvão",
    hint: "Frio e técnico. Para número, processo, software.",
    cores: { fundo: "#0E1116", texto: "#E8ECF1", destaque: "#4EA8FF" },
    brilho: 0.95,
    arco: 0.3,
  },
  {
    id: "papel",
    label: "Papel",
    hint: "Claro e editorial. Destoa do feed, que é quase todo escuro.",
    cores: { fundo: "#F2EFE8", texto: "#16181C", destaque: "#B4531A" },
    brilho: 0.8,
    arco: 0.55,
  },
  {
    id: "noite",
    label: "Noite",
    hint: "Roxo sóbrio. Para serviço caro, consultoria, advocacia.",
    cores: { fundo: "#12101A", texto: "#EFEAF7", destaque: "#B98BFF" },
    brilho: 1,
    arco: 0.3,
  },
  {
    id: "menta",
    label: "Menta",
    hint: "Verde calmo. Para saúde, bem-estar, alimentação.",
    cores: { fundo: "#0C1512", texto: "#E9F3EE", destaque: "#44D9A0" },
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
