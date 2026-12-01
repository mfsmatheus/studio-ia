import "server-only";

import { optionalEnv, requireEnv } from "@/lib/env";

/**
 * Cliente mínimo da API v3 do Asaas.
 *
 * Confirmado na documentação oficial:
 *  - sandbox   https://api-sandbox.asaas.com/v3
 *  - produção  https://api.asaas.com/v3
 *  - autenticação pelo header `access_token` (não é Authorization)
 *  - a chave de produção não funciona no sandbox (401)
 */

const SANDBOX_URL = "https://api-sandbox.asaas.com/v3";
const PRODUCTION_URL = "https://api.asaas.com/v3";

export type AsaasEnvironment = "sandbox" | "production";

export function asaasEnvironment(): AsaasEnvironment {
  const raw = (optionalEnv("ASAAS_ENVIRONMENT") ?? "sandbox").toLowerCase();
  return raw === "production" ? "production" : "sandbox";
}

function baseUrl(): string {
  return asaasEnvironment() === "production" ? PRODUCTION_URL : SANDBOX_URL;
}

export class AsaasError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "AsaasError";
    this.status = status;
    this.code = code;
  }
}

type AsaasErrorBody = {
  errors?: Array<{ code?: string; description?: string }>;
};

async function request<T>(
  path: string,
  init: { method: "GET" | "POST" | "DELETE"; body?: unknown } = { method: "GET" },
): Promise<T> {
  const response = await fetch(`${baseUrl()}${path}`, {
    method: init.method,
    headers: {
      access_token: requireEnv("ASAAS_API_KEY"),
      "Content-Type": "application/json",
      // A doc do Asaas pede que a integração se identifique.
      "User-Agent": "StudioIA/1.0.0",
    },
    // GET com body devolve 403 no Asaas — por isso o body é condicional.
    body: init.method === "POST" && init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });

  const text = await response.text();
  const parsed: unknown = text ? JSON.parse(text) : {};

  if (!response.ok) {
    const first = (parsed as AsaasErrorBody).errors?.[0];
    throw new AsaasError(
      first?.description ?? `Asaas respondeu ${response.status}.`,
      response.status,
      first?.code,
    );
  }

  return parsed as T;
}

/* -------------------------------------------------------------------------- */
/*  Clientes                                                                   */
/* -------------------------------------------------------------------------- */

export type AsaasCustomer = {
  id: string;
  name: string;
  cpfCnpj: string;
  email?: string;
};

export function createCustomer(input: {
  name: string;
  cpfCnpj: string;
  email?: string;
  mobilePhone?: string;
  externalReference?: string;
}): Promise<AsaasCustomer> {
  // Obrigatórios pelo schema do Asaas: name e cpfCnpj.
  return request<AsaasCustomer>("/customers", { method: "POST", body: input });
}

/* -------------------------------------------------------------------------- */
/*  Cobranças avulsas                                                          */
/* -------------------------------------------------------------------------- */

export type AsaasPayment = {
  id: string;
  status: string;
  value: number;
  invoiceUrl?: string;
  bankSlipUrl?: string;
  externalReference?: string;
  subscription?: string;
};

export function createPayment(input: {
  customer: string;
  value: number;
  dueDate: string;
  description: string;
  externalReference: string;
  callbackSuccessUrl?: string;
}): Promise<AsaasPayment> {
  return request<AsaasPayment>("/payments", {
    method: "POST",
    body: {
      customer: input.customer,
      // UNDEFINED abre a fatura com todas as formas habilitadas na conta
      // (Pix e cartão), em vez de travar o cliente em uma só.
      billingType: "UNDEFINED",
      value: input.value,
      dueDate: input.dueDate,
      description: input.description.slice(0, 500),
      externalReference: input.externalReference,
      ...(input.callbackSuccessUrl
        ? { callback: { successUrl: input.callbackSuccessUrl.slice(0, 255) } }
        : {}),
    },
  });
}

/* -------------------------------------------------------------------------- */
/*  Assinaturas                                                                */
/* -------------------------------------------------------------------------- */

export type AsaasSubscription = {
  id: string;
  status: string;
  value: number;
  cycle: string;
  nextDueDate: string;
  externalReference?: string;
};

export function createSubscription(input: {
  customer: string;
  value: number;
  nextDueDate: string;
  description: string;
  externalReference: string;
  callbackSuccessUrl?: string;
}): Promise<AsaasSubscription> {
  return request<AsaasSubscription>("/subscriptions", {
    method: "POST",
    body: {
      customer: input.customer,
      billingType: "UNDEFINED",
      value: input.value,
      nextDueDate: input.nextDueDate,
      cycle: "MONTHLY",
      description: input.description.slice(0, 500),
      externalReference: input.externalReference,
      ...(input.callbackSuccessUrl
        ? { callback: { successUrl: input.callbackSuccessUrl.slice(0, 255) } }
        : {}),
    },
  });
}

export type AsaasDeleted = { deleted: boolean; id: string };

/**
 * Cancela uma assinatura no Asaas.
 *
 * Cobranças já pagas continuam existindo; o que para é a geração das
 * próximas. Um id que já não existe devolve 404 — quem chama trata isso
 * como "já estava cancelada".
 */
export function cancelSubscription(subscriptionId: string): Promise<AsaasDeleted> {
  return request<AsaasDeleted>(`/subscriptions/${subscriptionId}`, { method: "DELETE" });
}

type AsaasList<T> = { data: T[]; totalCount: number; hasMore: boolean };

export function listSubscriptionPayments(subscriptionId: string): Promise<AsaasList<AsaasPayment>> {
  return request<AsaasList<AsaasPayment>>(`/subscriptions/${subscriptionId}/payments`, {
    method: "GET",
  });
}

/**
 * A resposta de criação da assinatura NÃO traz `invoiceUrl` — ele vive na
 * primeira cobrança gerada. O Asaas gera essa cobrança de forma assíncrona,
 * então tentamos algumas vezes antes de desistir.
 */
export async function firstInvoiceUrl(
  subscriptionId: string,
  attempts = 4,
): Promise<{ invoiceUrl: string; paymentId: string } | null> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const list = await listSubscriptionPayments(subscriptionId);
    const payment = list.data?.[0];

    if (payment?.invoiceUrl) {
      return { invoiceUrl: payment.invoiceUrl, paymentId: payment.id };
    }

    if (attempt < attempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }

  return null;
}

/** Data de hoje em America/Sao_Paulo, no formato YYYY-MM-DD que o Asaas espera. */
export function todayInSaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
