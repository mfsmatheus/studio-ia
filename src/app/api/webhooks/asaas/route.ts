import { NextResponse, type NextRequest } from "next/server";

import { optionalEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * POST /api/webhooks/asaas
 *
 * Autenticação: header `asaas-access-token`, com o valor que você configurou
 * no painel do Asaas (Integrações → Webhooks) e salvou em ASAAS_WEBHOOK_TOKEN.
 *
 * Entrega é "at least once": o mesmo evento pode chegar várias vezes, e
 * PAYMENT_CONFIRMED e PAYMENT_RECEIVED chegam os dois para a mesma cobrança.
 * A idempotência mora no banco (billing_events + credited_payments), não aqui.
 *
 * O Asaas espera HTTP 200. Qualquer outra coisa coloca o evento em retry e,
 * depois de falhas seguidas, pausa a fila — por isso erros de negócio
 * (compra não encontrada, evento ignorado) também respondem 200.
 */

const CREDITING_EVENTS = new Set(["PAYMENT_CONFIRMED", "PAYMENT_RECEIVED"]);

/** Eventos que derrubam a assinatura. */
const SUBSCRIPTION_DOWN_EVENTS = new Set([
  "PAYMENT_OVERDUE",
  "PAYMENT_REFUNDED",
  "PAYMENT_CHARGEBACK_REQUESTED",
  "PAYMENT_DELETED",
]);

export async function POST(request: NextRequest) {
  const expected = optionalEnv("ASAAS_WEBHOOK_TOKEN");

  if (!expected) {
    // Sem token configurado o endpoint ficaria aberto. Recusar é mais
    // seguro que creditar com base em um POST anônimo.
    return NextResponse.json(
      { error: "ASAAS_WEBHOOK_TOKEN não configurada no servidor." },
      { status: 503 },
    );
  }

  if (request.headers.get("asaas-access-token") !== expected) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "json inválido" }, { status: 400 });
  }

  const eventId = typeof body.id === "string" ? body.id : null;
  const event = typeof body.event === "string" ? body.event : null;
  const payment = isRecord(body.payment) ? body.payment : null;

  if (!eventId || !event) {
    return NextResponse.json({ error: "id e event são obrigatórios" }, { status: 400 });
  }

  const supabase = createAdminClient();

  /* ---------------------------------------------------------------------- */
  /*  Pagamento confirmado → credita                                         */
  /* ---------------------------------------------------------------------- */

  if (CREDITING_EVENTS.has(event)) {
    const paymentId = payment && typeof payment.id === "string" ? payment.id : null;

    if (!paymentId) {
      return NextResponse.json({ ok: true, outcome: "sem_payment_id" });
    }

    const { data: outcome, error } = await supabase.rpc("apply_asaas_payment", {
      p_event_id: eventId,
      p_event: event,
      p_payment_id: paymentId,
      p_external_reference:
        typeof payment?.externalReference === "string" ? payment.externalReference : null,
      p_subscription_id:
        typeof payment?.subscription === "string" ? payment.subscription : null,
      p_payload: body,
    });

    if (error) {
      // Erro real de banco: devolver 500 faz o Asaas reenviar, que é o
      // comportamento desejado aqui.
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, outcome });
  }

  /* ---------------------------------------------------------------------- */
  /*  Assinatura caiu → marca o status (não tira créditos já entregues)      */
  /* ---------------------------------------------------------------------- */

  if (SUBSCRIPTION_DOWN_EVENTS.has(event)) {
    const subscriptionId =
      payment && typeof payment.subscription === "string" ? payment.subscription : null;

    await supabase.from("billing_events").upsert(
      {
        id: eventId,
        event,
        payment_id: payment && typeof payment.id === "string" ? payment.id : null,
        payload: body,
        outcome: subscriptionId ? "subscription_down" : "ignored",
      },
      { onConflict: "id", ignoreDuplicates: true },
    );

    if (subscriptionId) {
      await supabase.rpc("mark_subscription_status", {
        p_subscription_id: subscriptionId,
        p_status: event === "PAYMENT_OVERDUE" ? "OVERDUE" : "INACTIVE",
      });
    }

    return NextResponse.json({ ok: true, outcome: "subscription_down" });
  }

  /* ---------------------------------------------------------------------- */
  /*  Qualquer outro evento: registra e segue                                */
  /* ---------------------------------------------------------------------- */

  await supabase.from("billing_events").upsert(
    {
      id: eventId,
      event,
      payment_id: payment && typeof payment.id === "string" ? payment.id : null,
      payload: body,
      outcome: "ignored",
    },
    { onConflict: "id", ignoreDuplicates: true },
  );

  return NextResponse.json({ ok: true, outcome: "ignored" });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
