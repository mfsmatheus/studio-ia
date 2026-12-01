"use client";

import { useState } from "react";
import { ArrowRight, Check, CreditCard, Loader2, QrCode, RefreshCw, X } from "lucide-react";

import { Alert, Button, Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import { CREDIT_PACKS, PLANS, PLAN_LABELS, formatBRL } from "@/lib/billing";
import { isValidCpfCnpj, maskCpfCnpj } from "@/lib/document";
import type { PlanTier } from "@/lib/database.types";

type Mode = "subscription" | "pack";

export function PlanosClient({
  currentTier,
  hasDocument,
  hasActiveSubscription,
  defaultName,
}: {
  currentTier: PlanTier;
  hasDocument: boolean;
  /** Existe assinatura no Asaas — paga ou aguardando o primeiro pagamento. */
  hasActiveSubscription: boolean;
  defaultName: string;
}) {
  const [mode, setMode] = useState<Mode>("subscription");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /* Confirmação de troca de plano: assinar outro cancela o atual. */
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  /* Só pede documento se ainda não houver cliente no Asaas. */
  const [askingFor, setAskingFor] = useState<string | null>(null);
  const [taxId, setTaxId] = useState("");
  const [name, setName] = useState(defaultName);

  const currentPlanName = PLAN_LABELS[currentTier];
  const confirmingPlan = PLANS.find((plan) => plan.id === confirmingId);

  async function startCheckout(catalogId: string, cpfCnpj?: string) {
    setError(null);
    setPendingId(catalogId);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catalogId, cpfCnpj, name }),
      });

      const payload = (await response.json()) as { url?: string; error?: string };

      if (!response.ok || !payload.url) {
        setPendingId(null);
        setError(payload.error ?? "Não foi possível abrir o pagamento.");
        return;
      }

      // Fatura do Asaas: lá o cliente escolhe entre Pix e cartão.
      window.location.assign(payload.url);
    } catch (cause) {
      setPendingId(null);
      setError(cause instanceof Error ? cause.message : "Falha de rede no checkout.");
    }
  }

  /** Checkout propriamente dito, depois de confirmado o que precisava ser. */
  function proceed(catalogId: string) {
    if (hasDocument) {
      void startCheckout(catalogId);
      return;
    }
    setError(null);
    setAskingFor(catalogId);
  }

  function handleBuy(catalogId: string) {
    const isPlan = PLANS.some((plan) => plan.id === catalogId);

    // Trocar de plano cancela a assinatura atual no Asaas: isso mexe em
    // dinheiro recorrente, então a troca é confirmada antes.
    if (isPlan && hasActiveSubscription) {
      setError(null);
      setConfirmingId(catalogId);
      return;
    }

    proceed(catalogId);
  }

  function confirmSwitch() {
    if (!confirmingId) return;
    const catalogId = confirmingId;
    setConfirmingId(null);
    proceed(catalogId);
  }

  function confirmDocument() {
    if (!askingFor) return;

    if (!name.trim()) {
      setError("Informe o nome do titular da cobrança.");
      return;
    }
    if (!isValidCpfCnpj(taxId)) {
      setError("CPF ou CNPJ inválido.");
      return;
    }

    const catalogId = askingFor;
    setAskingFor(null);
    void startCheckout(catalogId, taxId);
  }

  return (
    <div className="space-y-6">
      {/* Alternador assinatura / recarga */}
      <div className="mx-auto grid max-w-md grid-cols-2 gap-1 rounded-xl border border-line bg-surface p-1">
        {(
          [
            ["subscription", "Assinar um plano"],
            ["pack", "Créditos avulsos"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            aria-pressed={mode === value}
            className={
              mode === value
                ? "rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white"
                : "rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-ink"
            }
          >
            {label}
          </button>
        ))}
      </div>

      {error && <Alert tone="danger">{error}</Alert>}

      {mode === "subscription" && hasActiveSubscription && (
        <Alert tone="info">
          Você tem uma assinatura ativa no plano <strong>{currentPlanName}</strong>. Ao assinar
          outro plano, cancelamos a assinatura atual no Asaas automaticamente — você não recebe
          duas cobranças. Os créditos que já estão no seu saldo continuam lá.
        </Alert>
      )}

      {mode === "subscription" ? (
        <div className="grid items-start gap-5 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const isCurrent = currentTier === plan.tier;

            return (
              <div
                key={plan.id}
                className={cn(
                  "relative rounded-2xl bg-surface p-6",
                  plan.highlight
                    ? "border-2 border-brand shadow-float"
                    : "border border-line shadow-card",
                )}
              >
                {plan.highlight && !isCurrent && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                    Mais escolhido
                  </span>
                )}
                {isCurrent && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                    Seu plano
                  </span>
                )}

                <h3 className="text-lg font-bold tracking-tight text-ink">{plan.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{plan.tagline}</p>

                <p className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-4xl font-bold tracking-tight text-ink">
                    {formatBRL(plan.priceCents)}
                  </span>
                  <span className="text-sm font-medium text-muted">/mês</span>
                </p>

                <p className="mt-2 text-xs font-semibold text-brand-strong">
                  {plan.credits.clone} Clones + {plan.credits.broll} B-Rolls por mês
                </p>

                <Button
                  type="button"
                  variant={plan.highlight ? "primary" : "secondary"}
                  disabled={pendingId !== null}
                  onClick={() => handleBuy(plan.id)}
                  className="mt-6 w-full"
                >
                  {pendingId === plan.id ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : null}
                  {isCurrent ? "Renovar ou trocar" : `Assinar ${plan.name}`}
                </Button>

                <ul className="mt-6 space-y-3 border-t border-line pt-6">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-2.5 text-sm leading-relaxed text-ink-soft">
                      <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-3">
          {CREDIT_PACKS.map((pack) => (
            <div
              key={pack.id}
              className={cn(
                "relative rounded-2xl bg-surface p-6",
                pack.highlight ? "border-2 border-brand shadow-float" : "border border-line shadow-card",
              )}
            >
              {pack.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  Mais pedido
                </span>
              )}

              <h3 className="text-lg font-bold tracking-tight text-ink">{pack.name}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{pack.tagline}</p>

              <p className="mt-5 flex items-baseline gap-1.5">
                <span className="text-4xl font-bold tracking-tight text-ink">
                  {formatBRL(pack.priceCents)}
                </span>
                <span className="text-sm font-medium text-muted">uma vez</span>
              </p>

              <ul className="mt-4 space-y-2">
                {pack.credits.clone > 0 && (
                  <li className="flex gap-2.5 text-sm text-ink-soft">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />+
                    {pack.credits.clone} créditos de Clone
                  </li>
                )}
                {pack.credits.broll > 0 && (
                  <li className="flex gap-2.5 text-sm text-ink-soft">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />+
                    {pack.credits.broll} créditos de B-Roll
                  </li>
                )}
                <li className="flex gap-2.5 text-sm text-ink-soft">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
                  Sem validade: ficam no saldo até você usar
                </li>
              </ul>

              <Button
                type="button"
                variant={pack.highlight ? "primary" : "secondary"}
                disabled={pendingId !== null}
                onClick={() => handleBuy(pack.id)}
                className="mt-6 w-full"
              >
                {pendingId === pack.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                Comprar agora
              </Button>
            </div>
          ))}
        </div>
      )}

      <Card className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 p-4">
        <span className="inline-flex items-center gap-2 text-xs font-medium text-muted">
          <QrCode className="size-4 text-brand" aria-hidden />
          Pix com confirmação em minutos
        </span>
        <span className="inline-flex items-center gap-2 text-xs font-medium text-muted">
          <CreditCard className="size-4 text-brand" aria-hidden />
          Cartão de crédito
        </span>
        <span className="text-xs text-muted">Pagamentos processados pelo Asaas</span>
      </Card>

      {/* Troca de plano: confirma antes de cancelar a assinatura atual */}
      {confirmingPlan && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md p-6">
            <div className="flex items-start justify-between gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                <RefreshCw className="size-5" aria-hidden />
              </span>
              <button
                type="button"
                onClick={() => setConfirmingId(null)}
                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-canvas hover:text-ink"
                aria-label="Fechar"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <h3 className="mt-4 text-base font-bold tracking-tight text-ink">
              Trocar para o plano {confirmingPlan.name}?
            </h3>

            <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted">
              <p>
                Sua assinatura <strong className="text-ink">{currentPlanName}</strong> será
                cancelada no Asaas agora, e a nova cobrança de{" "}
                <strong className="text-ink">{formatBRL(confirmingPlan.priceCents)}/mês</strong>{" "}
                abre em seguida.
              </p>
              <p>
                Os créditos que já estão no seu saldo <strong className="text-ink">não somem</strong>.
                Os {confirmingPlan.credits.clone} Clones e {confirmingPlan.credits.broll} B-Rolls do
                novo plano entram quando o pagamento for confirmado.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
              <Button type="button" onClick={confirmSwitch} className="sm:flex-1">
                Trocar e pagar
                <ArrowRight className="size-4" aria-hidden />
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setConfirmingId(null)}
                className="sm:flex-1"
              >
                Manter o {currentPlanName}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Documento: só aparece na primeira compra */}
      {askingFor && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold tracking-tight text-ink">
                  Dados para a cobrança
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  O Asaas exige CPF ou CNPJ para emitir a cobrança. Pedimos uma única vez.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAskingFor(null)}
                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-canvas hover:text-ink"
                aria-label="Fechar"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="label" htmlFor="titular">
                  Nome do titular
                </label>
                <input
                  id="titular"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="field"
                  placeholder="Como está no documento"
                />
              </div>

              <div>
                <label className="label" htmlFor="documento">
                  CPF ou CNPJ
                </label>
                <input
                  id="documento"
                  value={taxId}
                  onChange={(event) => setTaxId(maskCpfCnpj(event.target.value))}
                  inputMode="numeric"
                  className="field"
                  placeholder="000.000.000-00"
                />
              </div>
            </div>

            <Button type="button" onClick={confirmDocument} className="mt-6 w-full">
              Ir para o pagamento
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
