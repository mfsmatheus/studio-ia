import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clapperboard, ReceiptText, UserRound } from "lucide-react";

import { AutoRefresh } from "@/components/auto-refresh";
import { Alert, Card } from "@/components/ui";
import { displayName, requireAccount } from "@/lib/account";
import { PLAN_LABELS, formatBRL } from "@/lib/billing";
import { createClient } from "@/lib/supabase/server";
import type { Purchase } from "@/lib/database.types";
import { PlanosClient } from "./planos-client";

export const metadata: Metadata = { title: "Planos e créditos" };

const DATE_FORMAT = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const PURCHASE_STATUS: Record<Purchase["status"], { label: string; className: string }> = {
  pending: { label: "Aguardando pagamento", className: "bg-warn-soft text-amber-800" },
  paid: { label: "Pago", className: "bg-ok-soft text-emerald-700" },
  canceled: { label: "Cancelado", className: "bg-canvas text-muted" },
  failed: { label: "Falhou", className: "bg-danger-soft text-red-700" },
};

export default async function PlanosPage({ searchParams }: PageProps<"/planos">) {
  const { user, profile } = await requireAccount("/planos");
  const params = await searchParams;
  const justPaid = params?.pagamento === "ok";

  const supabase = await createClient();
  const { data: purchases } = await supabase
    .from("purchases")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(8);

  const history: Purchase[] = purchases ?? [];

  const awaitingPayment = history.some((purchase) => purchase.status === "pending");

  return (
    <div className="space-y-6">
      {/* Enquanto houver cobrança pendente, espera o webhook do Asaas creditar. */}
      <AutoRefresh enabled={awaitingPayment || justPaid} intervalMs={10_000} />

      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Voltar ao painel
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Planos e créditos
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Assine um plano mensal para receber créditos todo mês, ou compre uma recarga avulsa
          quando um mês específico pedir mais volume.
        </p>
      </div>

      {justPaid && (
        <Alert tone="ok">
          Pagamento recebido pelo Asaas. Assim que ele confirmar (Pix costuma levar minutos), os
          créditos entram automaticamente no seu saldo — esta página e o painel atualizam sozinhos.
        </Alert>
      )}

      {/* Situação atual */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">
              Plano atual
            </p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-ink">
              {PLAN_LABELS[profile.plan_tier]}
            </p>
            <p className="mt-1 text-sm text-muted">
              {displayName(profile, user)}
              {subscriptionNote(profile.subscription_status)}
            </p>
          </div>

          <div className="flex gap-3">
            <SaldoBox
              icon={<UserRound className="size-4" aria-hidden />}
              value={profile.credits_clone}
              label="Clone"
            />
            <SaldoBox
              icon={<Clapperboard className="size-4" aria-hidden />}
              value={profile.credits_broll}
              label="B-Roll"
            />
          </div>
        </div>
      </Card>

      <PlanosClient
        currentTier={profile.plan_tier}
        hasDocument={Boolean(profile.asaas_customer_id)}
        hasActiveSubscription={Boolean(profile.asaas_subscription_id)}
        defaultName={profile.company_name ?? ""}
      />

      {/* Histórico */}
      {history.length > 0 && (
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line px-5 py-4">
            <ReceiptText className="size-4 text-muted" aria-hidden />
            <h2 className="text-sm font-bold tracking-tight text-ink">Suas compras</h2>
          </div>

          <ul className="divide-y divide-line">
            {history.map((purchase) => {
              const status = PURCHASE_STATUS[purchase.status];

              return (
                <li
                  key={purchase.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {purchase.description}
                    </p>
                    <p className="text-xs text-muted">
                      {DATE_FORMAT.format(new Date(purchase.created_at))}
                      {purchase.credits_clone > 0 && ` · +${purchase.credits_clone} Clone`}
                      {purchase.credits_broll > 0 && ` · +${purchase.credits_broll} B-Roll`}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold tabular-nums text-ink">
                      {formatBRL(purchase.amount_cents)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.className}`}
                    >
                      {status.label}
                    </span>
                    {purchase.status === "pending" && purchase.invoice_url && (
                      <a
                        href={purchase.invoice_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-brand hover:text-brand-strong"
                      >
                        Pagar
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}

/** Texto curto ao lado do nome, conforme o estado da assinatura no Asaas. */
function subscriptionNote(status: string | null): string {
  switch (status) {
    case "ACTIVE":
      return " · assinatura ativa";
    case "PENDING":
      return " · aguardando o primeiro pagamento";
    case "OVERDUE":
      return " · pagamento em atraso";
    case "CANCELED":
      return " · assinatura cancelada";
    case "INACTIVE":
      return " · assinatura inativa";
    default:
      return "";
  }
}

function SaldoBox({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-canvas px-4 py-3 text-center">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
        {icon}
        {label}
      </span>
      <p className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight text-ink">{value}</p>
    </div>
  );
}

/**
 * Página por usuário: depende de cookies de sessão, então não há HTML
 * estático para pré-renderizar (Cache Components do Next 16).
 */
export const instant = false;
