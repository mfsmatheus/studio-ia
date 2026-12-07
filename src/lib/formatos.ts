/**
 * Os formatos de vídeo que a plataforma gera — fonte única de verdade.
 *
 * O custo em créditos espelha `public.credit_cost()` na migração 0004. Os
 * dois precisam andar juntos: o banco é quem debita, isto aqui é só o que
 * a interface mostra antes de debitar.
 *
 * Os nomes são o resultado que a pessoa recebe, não o jargão de produção.
 * "B-Roll" e "Motion Design" não dizem nada para um dentista.
 */

import type { VideoType } from "@/lib/database.types";

export type VideoFormat = {
  id: VideoType;
  /** O que a pessoa recebe, em português de quem compra. */
  name: string;
  description: string;
  /** Precisa bater com public.credit_cost() no banco. */
  cost: number;
  /** Falso enquanto o formato não estiver pronto: não aparece na tela. */
  available: boolean;
};

export const VIDEO_FORMATS: VideoFormat[] = [
  {
    id: "clone",
    name: "Você na tela",
    description: "Seu rosto e sua voz falando o roteiro, do começo ao fim.",
    cost: 4,
    available: true,
  },
  {
    id: "broll",
    name: "Cenas reais + sua voz",
    description: "Imagens de banco narradas pela sua voz clonada.",
    cost: 1,
    available: true,
  },
  {
    id: "motion",
    name: "Animação explicativa + sua voz",
    description: "Texto, números e gráficos que acompanham o que você fala.",
    cost: 2,
    available: true,
  },
  /*
   * Palco: você na tela COM a animação em volta, no mesmo quadro.
   *
   * Não é um enfeite em cima do clone. Os reels que a gente pegou de
   * referência têm todos um sujeito no quadro — pessoa ou personagem —
   * e o gráfico é a camada de apoio. Texto sobre fundo, por melhor
   * animado que esteja, lê como slide. Este é o formato que fecha essa
   * distância, e ele reusa o que já existe dos dois lados: o avatar sai
   * do mesmo HeyGen do clone, a animação é a mesma biblioteca de
   * motivos, só muda de lugar no quadro.
   *
   * 5 créditos: o avatar é o caro (4 no clone) e o render no servidor
   * é o resto. Quem manda no número é public.credit_cost() na 0008.
   */
  {
    id: "palco",
    name: "Você na tela + animação",
    description: "Seu rosto falando embaixo, com gráfico e texto acompanhando em cima.",
    cost: 5,
    available: true,
  },
];

/** Só os formatos que a interface pode oferecer hoje. */
export const FORMATOS_DISPONIVEIS = VIDEO_FORMATS.filter((f) => f.available);

export function formatoDe(id: VideoType): VideoFormat | undefined {
  return VIDEO_FORMATS.find((f) => f.id === id);
}

export function custoDe(id: VideoType): number | null {
  return formatoDe(id)?.cost ?? null;
}

/**
 * Os formatos que DESENHAM: são os que têm look e cenário para escolher,
 * e os únicos cujo `look`/`cenario` vale a pena gravar na linha do vídeo.
 *
 * Mora aqui e não na tela porque quem grava é a server action: quando
 * isto era um `=== "motion"` solto nos dois lugares, o palco nasceu
 * mostrando os seletores e salvando nulo nos dois campos.
 */
export function usaAnimacao(id: VideoType): boolean {
  return id === "motion" || id === "palco";
}

/**
 * Os formatos que BUSCAM imagem num acervo — hoje só o b-roll, e são os
 * únicos que perguntam o vocabulário visual.
 *
 * Existe pelo mesmo motivo de `usaAnimacao`: a pergunta aparece na tela
 * e viaja no payload, e os dois lados precisam concordar sobre quem a
 * responde. Quando essa regra for um `=== "broll"` solto em dois
 * arquivos, o próximo formato nasce com o mesmo bug do palco.
 */
export function usaAcervo(id: VideoType): boolean {
  return id === "broll";
}

/** "3 vídeos" / "1 vídeo" — plural que não vira "disponívelis". */
export function quantosVideos(creditos: number, custo: number): string {
  const quantos = Math.floor(creditos / custo);
  return `${quantos} ${quantos === 1 ? "vídeo" : "vídeos"}`;
}
