/**
 * Catálogo de monetização — fonte única de verdade.
 *
 * Preço mora aqui e no banco (tabela `purchases`, gravada no checkout).
 * O cliente nunca manda valor: manda só o `id` do item, e o servidor
 * resolve o preço. Mudar preço aqui não altera compras já feitas.
 */

import type { PlanTier } from "@/lib/database.types";

export type CreditGrant = {
  clone: number;
  broll: number;
};

export type Plan = {
  id: "starter" | "pro" | "agency";
  /** Nunca "free": um plano pago sempre promove o tier. */
  tier: Exclude<PlanTier, "free">;
  name: string;
  tagline: string;
  /** Centavos — evita float em dinheiro. */
  priceCents: number;
  credits: CreditGrant;
  highlight?: boolean;
  features: string[];
};

export type CreditPack = {
  id: "pack-clone" | "pack-broll" | "pack-combo";
  name: string;
  tagline: string;
  priceCents: number;
  credits: CreditGrant;
  highlight?: boolean;
};

/* -------------------------------------------------------------------------- */
/*  Assinaturas mensais                                                        */
/* -------------------------------------------------------------------------- */

export const PLANS: Plan[] = [
  {
    id: "starter",
    tier: "starter",
    name: "Starter",
    tagline: "Para quem está começando a postar com constância.",
    priceCents: 9_700,
    credits: { clone: 5, broll: 10 },
    features: [
      "5 vídeos de Clone por mês",
      "10 vídeos B-Roll por mês",
      "Clone digital + voz clonada",
      "Roteiros com as 5 estruturas prontas",
      "Download em 9:16 sem marca d'água",
    ],
  },
  {
    id: "pro",
    tier: "pro",
    name: "Pro",
    tagline: "O ritmo de quem publica quase todo dia.",
    priceCents: 19_700,
    credits: { clone: 15, broll: 30 },
    highlight: true,
    features: [
      "15 vídeos de Clone por mês",
      "30 vídeos B-Roll por mês",
      "Tudo do Starter",
      "Fila de renderização prioritária",
      "Suporte por WhatsApp",
    ],
  },
  {
    id: "agency",
    tier: "agency",
    name: "Agência",
    tagline: "Volume para atender uma carteira de clientes.",
    priceCents: 34_700,
    credits: { clone: 35, broll: 60 },
    features: [
      "35 vídeos de Clone por mês",
      "60 vídeos B-Roll por mês",
      "Tudo do Pro",
      "Créditos extras com desconto",
      "Onboarding assistido do clone",
    ],
  },
];

/* -------------------------------------------------------------------------- */
/*  Pacotes avulsos (recarga, pagamento único)                                 */
/* -------------------------------------------------------------------------- */

/*
 * Preço por crédito deliberadamente maior que o da assinatura: recarga é
 * conveniência, assinatura é o caminho barato. Ajuste à vontade — nada
 * além deste arquivo depende destes números.
 */
export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "pack-clone",
    name: "Pacote Clone",
    tagline: "Para aquela campanha que pediu mais vídeos com o seu rosto.",
    priceCents: 7_900,
    credits: { clone: 3, broll: 0 },
  },
  {
    id: "pack-broll",
    name: "Pacote B-Roll",
    tagline: "Volume de cortes narrados pela sua voz.",
    priceCents: 6_900,
    credits: { clone: 0, broll: 10 },
  },
  {
    id: "pack-combo",
    name: "Pacote Combo",
    tagline: "O mais pedido: clone e b-roll na mesma recarga.",
    priceCents: 12_900,
    credits: { clone: 5, broll: 10 },
    highlight: true,
  },
];

/* -------------------------------------------------------------------------- */
/*  Resolução de item do catálogo                                              */
/* -------------------------------------------------------------------------- */

export type CatalogItem =
  | { kind: "subscription"; plan: Plan }
  | { kind: "pack"; pack: CreditPack };

export function findCatalogItem(id: string): CatalogItem | null {
  const plan = PLANS.find((candidate) => candidate.id === id);
  if (plan) return { kind: "subscription", plan };

  const pack = CREDIT_PACKS.find((candidate) => candidate.id === id);
  if (pack) return { kind: "pack", pack };

  return null;
}

export function itemName(item: CatalogItem): string {
  return item.kind === "subscription" ? `Plano ${item.plan.name}` : item.pack.name;
}

export function itemPriceCents(item: CatalogItem): number {
  return item.kind === "subscription" ? item.plan.priceCents : item.pack.priceCents;
}

export function itemCredits(item: CatalogItem): CreditGrant {
  return item.kind === "subscription" ? item.plan.credits : item.pack.credits;
}

/* -------------------------------------------------------------------------- */
/*  Formatação                                                                 */
/* -------------------------------------------------------------------------- */

const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
});

export function formatBRL(cents: number): string {
  return BRL.format(cents / 100);
}

/** Asaas recebe o valor em reais, como número (97.00). */
export function centsToReais(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

export const PLAN_LABELS: Record<PlanTier, string> = {
  free: "Gratuito",
  starter: "Starter",
  pro: "Pro",
  agency: "Agência",
};
