/**
 * Catálogo de monetização — fonte única de verdade.
 *
 * Preço mora aqui e no banco (tabela `purchases`, gravada no checkout).
 * O cliente nunca manda valor: manda só o `id` do item, e o servidor
 * resolve o preço. Mudar preço aqui não altera compras já feitas.
 */

import type { PlanTier } from "@/lib/database.types";

export type Plan = {
  id: "starter" | "pro" | "agency";
  /** Nunca "free": um plano pago sempre promove o tier. */
  tier: Exclude<PlanTier, "free">;
  name: string;
  tagline: string;
  /** Centavos — evita float em dinheiro. */
  priceCents: number;
  /** Saldo único. Quanto cada formato consome está em lib/formatos.ts. */
  credits: number;
  highlight?: boolean;
  features: string[];
};

export type CreditPack = {
  id: "pack-12" | "pack-30" | "pack-60";
  name: string;
  tagline: string;
  priceCents: number;
  credits: number;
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
    credits: 30,
    features: [
      "Até 7 vídeos com você na tela, ou 30 com cenas reais",
      "Clone digital com a sua voz",
      "5 estruturas de roteiro prontas",
      "Download em 9:16, sem marca d'água",
    ],
  },
  {
    id: "pro",
    tier: "pro",
    name: "Pro",
    tagline: "O ritmo de quem publica quase todo dia.",
    priceCents: 19_700,
    credits: 90,
    highlight: true,
    features: [
      "Até 22 vídeos com você na tela, ou 90 com cenas reais",
      "Tudo do Starter",
      "Recarga avulsa quando o saldo acabar antes do mês",
    ],
  },
  {
    id: "agency",
    tier: "agency",
    name: "Agência",
    tagline: "Volume para atender uma carteira de clientes.",
    priceCents: 34_700,
    credits: 200,
    features: [
      "Até 50 vídeos com você na tela, ou 200 com cenas reais",
      "Tudo do Pro",
      "Saldo que aguenta vários clientes no mesmo mês",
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
    id: "pack-12",
    name: "Recarga 12",
    tagline: "Para fechar a semana sem esperar a renovação.",
    priceCents: 7_900,
    credits: 12,
  },
  {
    id: "pack-30",
    name: "Recarga 30",
    tagline: "O mais pedido: um mês inteiro de Starter em saldo avulso.",
    priceCents: 12_900,
    credits: 30,
    highlight: true,
  },
  {
    id: "pack-60",
    name: "Recarga 60",
    tagline: "Campanha grande, lançamento, mutirão de gravação.",
    priceCents: 23_900,
    credits: 60,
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

export function itemCredits(item: CatalogItem): number {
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
