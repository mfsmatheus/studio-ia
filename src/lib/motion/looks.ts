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
 *
 * 23/12 — OS CAMPOS NOVOS, E POR QUE SÃO OPCIONAIS
 *
 * Neon e Caderno trouxeram papéis que as três cores não cobriam: cor de
 * alerta, cor de acerto, superfície de cartão, fonte própria, moldura de
 * borda grossa e grade de fundo. Tudo entrou OPCIONAL para os cinco
 * looks antigos continuarem válidos sem serem tocados — quem não declara
 * um campo cai no comportamento de antes.
 *
 * A promessa de 5:1 vale para as cores novas também, e nas DUAS faces,
 * não só na primeira. Foi aí que o briefing precisou ser corrigido: o
 * azul `#2563EB` dá 4,94:1 e o vermelho `#DC2626` dá 4,62:1 contra
 * `#F8FAFC` — passam no WCAG AA, reprovam na régua desta casa. Viraram
 * `#1D4ED8` (6,41:1) e `#B91C1C` (6,18:1). O verde `#10B981` era o pior
 * de todos, 2,42:1, e virou `#065F46` (7,34:1).
 */

export type LookId =
  | "ambar"
  | "carvao"
  | "papel"
  | "noite"
  | "menta"
  | "neon"
  | "caderno";

export type Cores = { fundo: string; texto: string; destaque: string };

/*
 * Cor por PAPEL, não por gosto. O destaque já existia e é o "olhe aqui";
 * estes três são o que ele não dá conta de dizer: que algo é perda, que
 * algo é ganho, e onde acaba uma superfície e começa o fundo.
 *
 * `borda` existe porque o cartão do tema escuro tem 1,06:1 contra o
 * fundo — ele é invisível sozinho, e é a borda que o desenha.
 */
export type Semantica = {
  alerta: string;
  sucesso: string;
  cartao: string;
  borda: string;
};

/*
 * A família do look. `arquivos` fica VAZIO enquanto o .woff2 não estiver
 * em assets/fonts: aí `familia` cai no fallback do próprio stack e o
 * vídeo sai legível, só que na fonte do sistema. Nada quebra, e dá para
 * ver pelo HTML gerado se a fonte entrou ou não.
 */
export type Fonte = {
  /** Stack CSS completo, com fallback. */
  familia: string;
  arquivos: { peso: number; arquivo: string }[];
};

/** Caixa de borda grossa e sombra dura — a gramática do tema de caderno. */
export type Moldura = { borda: number; raio: number; sombra: string };

/** Grade de fundo do tema de caderno. */
export type Grade = { cor: string; passo: number; espessura: number };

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

  /* Daqui para baixo é tudo opcional: ver o cabeçalho. */
  semantica?: Semantica;
  fonte?: Fonte;
  moldura?: Moldura;
  grade?: Grade;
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
  /*
   * Os dois de 23/12. São os primeiros que trazem fonte, moldura e
   * grade — por isso os campos novos, e por isso eles são mais longos
   * que os cinco de cima.
   */
  {
    id: "neon",
    label: "Neon",
    hint: "Escuro e técnico, com ciano. Para software, dados, automação.",
    cores: { fundo: "#070B12", texto: "#E8EEF7", destaque: "#22D3EE" },
    variante: { fundo: "#0D1A2B", texto: "#E8EEF7", destaque: "#4FDDF2" },
    brilho: 1,
    arco: 0.3,
    semantica: {
      alerta: "#FF4D5E",
      sucesso: "#1ABC55",
      cartao: "#0C1322",
      /*
       * O cartão dá 1,06:1 contra o fundo: sozinho ele é invisível. Esta
       * borda dá 3,49:1, que é o piso do WCAG 1.4.11 para contorno de
       * componente — é ela que desenha a caixa, não o preenchimento.
       */
      borda: "#3A6B96",
    },
    /*
     * O briefing pedia Plus Jakarta Sans. O lint do HyperFrames reprova:
     * `font_family_without_font_face` — ela nao esta na lista que o
     * renderizador resolve sozinho, e sem o .woff2 empacotado o video
     * sairia na fonte do sistema sem ninguem perceber.
     *
     * Testei as candidatas: Montserrat, Inter e Outfit passam; Manrope,
     * Space Grotesk e a propria Plus Jakarta Sans nao. Outfit e a mais
     * proxima em espirito — geometrica e moderna — e custa zero risco.
     */
    fonte: {
      familia: '"Outfit", system-ui, sans-serif',
      arquivos: [],
    },
    moldura: { borda: 2, raio: 18, sombra: "none" },
  },
  {
    id: "caderno",
    label: "Caderno",
    hint: "Claro, de aula, com grade e traço grosso. Para explicar passo a passo.",
    cores: { fundo: "#F8FAFC", texto: "#0F172A", destaque: "#1D4ED8" },
    variante: { fundo: "#ECF1F7", texto: "#0F172A", destaque: "#1D4ED8" },
    /*
     * Halo quase zerado, e por um motivo que não é o do Papel.
     *
     * No Papel o halo é só discreto porque fundo claro não comporta luz.
     * Aqui ele BRIGA com o tema: a gramática do Caderno é traço de 4px e
     * sombra dura deslocada — aresta, não luz. Vi no primeiro snapshot:
     * as figuras azuis saíam com um borrão em volta, parecendo foto
     * desfocada em cima de uma página de caderno.
     */
    brilho: 0.15,
    arco: 0.55,
    semantica: {
      alerta: "#B91C1C",
      sucesso: "#065F46",
      /* Aqui o cartão é branco puro e quem o separa do fundo é o traço. */
      cartao: "#FFFFFF",
      borda: "#0F172A",
    },
    fonte: {
      familia: '"Montserrat", system-ui, sans-serif',
      arquivos: [],
    },
    moldura: { borda: 4, raio: 22, sombra: "8px 8px 0 #0F172A" },
    grade: { cor: "#E2E8F0", passo: 54, espessura: 2 },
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
