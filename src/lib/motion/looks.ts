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
 * que o render já consumiu os créditos dele. Cada face abaixo foi
 * conferida por conta de contraste WCAG: texto e destaque têm pelo menos
 * 5:1 contra o próprio fundo. O pior par de todos é o destaque do Papel
 * claro, em 5,43:1; o melhor passa de 16:1.
 *
 * Essa promessa estava escrita aqui e não era verdade: o destaque do
 * Papel era `#B4531A`, que dá 4,36:1. Passava por ser letra grande
 * (o piso de AA para display é 3:1), mas não era o que este comentário
 * dizia. Escureci para `#9E4715`, mesmo tom, 5,43:1.
 */

export type LookId = "ambar" | "carvao" | "papel" | "noite" | "menta";

export type Cores = { fundo: string; texto: string; destaque: string };

export type Look = {
  id: LookId;
  /** Nome mostrado no formulário. */
  label: string;
  /** Uma linha dizendo para que serve, no mesmo tom das estruturas de roteiro. */
  hint: string;
  cores: Cores;
  /*
   * A segunda face do look. A cena alterna entre `cores` e esta, e é o
   * que dá batida ao filme: hoje o fundo é um só do começo ao fim, e as
   * referências que o Matheus trouxe trocam o quadro a cada 0,6 a 1,2
   * segundo enquanto a cena daqui dura de 3 a 4.
   *
   * Ela fica na MESMA família de claridade do look — escuro continua
   * escuro, Papel continua claro. Não é gosto: a luz do cenário é
   * assada a partir do look (`luz()`, `brilho`, `arco`), uma só vez
   * para o filme inteiro. Inverter a claridade da face deixaria halo
   * claro sobre fundo claro, que é invisível, e o arco do rodapé
   * calibrado para o contrário do que está na tela.
   *
   * O destaque muda junto com o fundo, e precisa: num fundo mais claro
   * o mesmo âmbar cai abaixo do piso de contraste.
   */
  variante: Cores;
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
    variante: { fundo: "#3A2208", texto: "#FFE9C7", destaque: "#FFB547" },
    brilho: 1,
    arco: 0.3,
  },
  {
    id: "carvao",
    label: "Carvão",
    hint: "Frio e técnico. Para número, processo, software.",
    cores: { fundo: "#0E1116", texto: "#E8ECF1", destaque: "#4EA8FF" },
    variante: { fundo: "#13263C", texto: "#DCE8F6", destaque: "#6FBCFF" },
    brilho: 0.95,
    arco: 0.3,
  },
  {
    id: "papel",
    label: "Papel",
    hint: "Claro e editorial. Destoa do feed, que é quase todo escuro.",
    cores: { fundo: "#F2EFE8", texto: "#16181C", destaque: "#9E4715" },
    variante: { fundo: "#E0D5BE", texto: "#1A1710", destaque: "#8A3D10" },
    brilho: 0.8,
    arco: 0.55,
  },
  {
    id: "noite",
    label: "Noite",
    hint: "Roxo sóbrio. Para serviço caro, consultoria, advocacia.",
    cores: { fundo: "#12101A", texto: "#EFEAF7", destaque: "#B98BFF" },
    variante: { fundo: "#291F42", texto: "#EFEAF7", destaque: "#C9A4FF" },
    brilho: 1,
    arco: 0.3,
  },
  {
    id: "menta",
    label: "Menta",
    hint: "Verde calmo. Para saúde, bem-estar, alimentação.",
    cores: { fundo: "#0C1512", texto: "#E9F3EE", destaque: "#44D9A0" },
    variante: { fundo: "#112B22", texto: "#D9EFE4", destaque: "#52E8AD" },
    brilho: 1,
    arco: 0.32,
  },
];

/**
 * As faces do look, na ordem em que as cenas as usam.
 *
 * Duas, não três: dentro de uma família de claridade só cabem duas
 * costas de fundo que ainda deixem texto E destaque acima de 5:1. A
 * terceira exigiria cenário por face, que é outro trabalho.
 */
export function facesDoLook(look: Look): Cores[] {
  return [look.cores, look.variante];
}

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
