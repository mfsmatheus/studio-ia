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
    available: false,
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

/** "3 vídeos" / "1 vídeo" — plural que não vira "disponívelis". */
export function quantosVideos(creditos: number, custo: number): string {
  const quantos = Math.floor(creditos / custo);
  return `${quantos} ${quantos === 1 ? "vídeo" : "vídeos"}`;
}
