import { NextResponse, type NextRequest } from "next/server";

import {
  AsaasError,
  cancelSubscription,
  createCustomer,
  createPayment,
  createSubscription,
  firstInvoiceUrl,
  todayInSaoPaulo,
} from "@/lib/asaas";
import {
  findCatalogItem,
  itemCredits,
  itemName,
  itemPriceCents,
  centsToReais,
} from "@/lib/billing";
import { isValidCpfCnpj, onlyDigits } from "@/lib/document";
import { siteUrl } from "@/lib/env";
import { createAdminClient, createClient } from "@/lib/supabase/server";

/**
 * POST /api/checkout
 *
 * Body: { catalogId: string, cpfCnpj: string, name?: string }
 * Retorno: { url: string } — a fatura do Asaas, onde o cliente escolhe
 * entre Pix e cartão.
 *
 * O cliente NUNCA manda o preço: manda só o id do item e o servidor
 * resolve valor e créditos pelo catálogo.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Faça login para continuar." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const catalogId = typeof body.catalogId === "string" ? body.catalogId : "";
  const item = findCatalogItem(catalogId);

  if (!item) {
    return NextResponse.json({ error: "Plano ou pacote desconhecido." }, { status: 400 });
  }

  const cpfCnpj = onlyDigits(typeof body.cpfCnpj === "string" ? body.cpfCnpj : "");
  const nameFromBody = typeof body.name === "string" ? body.name.trim() : "";

  // Escrita em `purchases` e nas colunas de cobrança do profile é só do
  // servidor — o RLS bloqueia o cliente de propósito.
  const admin = createAdminClient();

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("asaas_customer_id, cpf_cnpj, company_name, asaas_subscription_id")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return NextResponse.json({ error: "Não foi possível ler o seu perfil." }, { status: 500 });
  }

  /* ---------------------------------------------------------------------- */
  /*  1. Cliente no Asaas (name e cpfCnpj são obrigatórios pela API)          */
  /* ---------------------------------------------------------------------- */

  let customerId = profile.asaas_customer_id;

  if (!customerId) {
    if (!isValidCpfCnpj(cpfCnpj)) {
      return NextResponse.json(
        { error: "Informe um CPF ou CNPJ válido para emitir a cobrança.", field: "cpfCnpj" },
        { status: 400 },
      );
    }

    const name = nameFromBody || profile.company_name || user.email?.split("@")[0] || "Cliente";

    try {
      const customer = await createCustomer({
        name,
        cpfCnpj,
        email: user.email ?? undefined,
        externalReference: user.id,
      });
      customerId = customer.id;
    } catch (cause) {
      return asaasFailure(cause);
    }

    const { error: saveCustomerError } = await admin
      .from("profiles")
      .update({ asaas_customer_id: customerId, cpf_cnpj: cpfCnpj })
      .eq("id", user.id);

    if (saveCustomerError) {
      // O cliente existe no Asaas mas não gravou aqui: abortar evita
      // criar um cliente novo a cada tentativa.
      return NextResponse.json(
        { error: `Falha ao salvar o cadastro de cobrança: ${saveCustomerError.message}` },
        { status: 500 },
      );
    }
  }

  /* ---------------------------------------------------------------------- */
  /*  1b. Troca de plano: cancela a assinatura anterior ANTES de criar a nova */
  /*                                                                          */
  /*  Sem isso as duas convivem e o cliente é cobrado duas vezes no mês que   */
  /*  vem. Por isso, se o cancelamento falhar, o checkout para aqui: melhor   */
  /*  o usuário ver um erro do que receber duas faturas.                     */
  /* ---------------------------------------------------------------------- */

  const previousSubscriptionId = profile.asaas_subscription_id;

  if (item.kind === "subscription" && previousSubscriptionId) {
    try {
      await cancelSubscription(previousSubscriptionId);
    } catch (cause) {
      const goneAtAsaas = cause instanceof AsaasError && cause.status === 404;

      if (!goneAtAsaas) {
        return NextResponse.json(
          {
            error:
              "Não conseguimos cancelar a sua assinatura atual no Asaas, então paramos antes de criar a nova — assim você não recebe duas cobranças. Tente de novo em alguns minutos.",
          },
          { status: 502 },
        );
      }
      // 404: a assinatura já não existe no Asaas. Seguimos e limpamos aqui.
    }

    await admin
      .from("profiles")
      .update({ asaas_subscription_id: null, subscription_status: "CANCELED" })
      .eq("id", user.id);

    // Cobranças de assinatura que nunca foram pagas não valem mais nada.
    await admin
      .from("purchases")
      .update({ status: "canceled" })
      .eq("user_id", user.id)
      .eq("asaas_subscription_id", previousSubscriptionId)
      .eq("status", "pending");
  }

  /* ---------------------------------------------------------------------- */
  /*  2. Registro da intenção de compra (vira `paid` pelo webhook)           */
  /* ---------------------------------------------------------------------- */

  const credits = itemCredits(item);
  const amountCents = itemPriceCents(item);
  const description = itemName(item);

  const { data: purchase, error: purchaseError } = await admin
    .from("purchases")
    .insert({
      user_id: user.id,
      kind: item.kind,
      catalog_id: catalogId,
      description,
      amount_cents: amountCents,
      credits_clone: credits.clone,
      credits_broll: credits.broll,
      plan_tier: item.kind === "subscription" ? item.plan.tier : null,
      asaas_customer_id: customerId,
      asaas_payment_id: null,
      asaas_subscription_id: null,
      invoice_url: null,
    })
    .select("id")
    .single();

  if (purchaseError || !purchase) {
    return NextResponse.json(
      { error: `Falha ao registrar a compra: ${purchaseError?.message}` },
      { status: 500 },
    );
  }

  /* ---------------------------------------------------------------------- */
  /*  3. Cobrança ou assinatura no Asaas                                     */
  /* ---------------------------------------------------------------------- */

  const successUrl = `${siteUrl()}/planos?pagamento=ok`;
  const value = centsToReais(amountCents);
  const today = todayInSaoPaulo();

  try {
    if (item.kind === "pack") {
      const payment = await createPayment({
        customer: customerId,
        value,
        dueDate: today,
        description: `${description} — Studio IA`,
        externalReference: purchase.id,
        callbackSuccessUrl: successUrl,
      });

      if (!payment.invoiceUrl) {
        await failPurchase(admin, purchase.id);
        return NextResponse.json(
          { error: "O Asaas não devolveu o link de pagamento. Tente de novo." },
          { status: 502 },
        );
      }

      await admin
        .from("purchases")
        .update({ asaas_payment_id: payment.id, invoice_url: payment.invoiceUrl })
        .eq("id", purchase.id);

      return NextResponse.json({ url: payment.invoiceUrl, purchaseId: purchase.id });
    }

    const subscription = await createSubscription({
      customer: customerId,
      value,
      nextDueDate: today,
      description: `${description} — Studio IA`,
      externalReference: purchase.id,
      callbackSuccessUrl: successUrl,
    });

    await admin
      .from("purchases")
      .update({ asaas_subscription_id: subscription.id })
      .eq("id", purchase.id);

    // O perfil já aponta para a assinatura nova, mesmo antes do pagamento:
    // é ela que uma próxima troca de plano precisa cancelar.
    await admin
      .from("profiles")
      .update({ asaas_subscription_id: subscription.id, subscription_status: "PENDING" })
      .eq("id", user.id);

    // A criação da assinatura não devolve invoiceUrl: ele está na primeira
    // cobrança, que o Asaas gera de forma assíncrona.
    const invoice = await firstInvoiceUrl(subscription.id);

    if (!invoice) {
      return NextResponse.json(
        {
          error:
            "A assinatura foi criada, mas a primeira fatura ainda está sendo gerada. Recarregue a página em alguns segundos.",
        },
        { status: 202 },
      );
    }

    await admin
      .from("purchases")
      .update({ asaas_payment_id: invoice.paymentId, invoice_url: invoice.invoiceUrl })
      .eq("id", purchase.id);

    return NextResponse.json({ url: invoice.invoiceUrl, purchaseId: purchase.id });
  } catch (cause) {
    await failPurchase(admin, purchase.id);
    return asaasFailure(cause);
  }
}

/* -------------------------------------------------------------------------- */

async function failPurchase(admin: ReturnType<typeof createAdminClient>, purchaseId: string) {
  await admin.from("purchases").update({ status: "failed" }).eq("id", purchaseId);
}

function asaasFailure(cause: unknown) {
  if (cause instanceof AsaasError) {
    // 401 quase sempre é chave de produção em sandbox (ou o contrário).
    const hint =
      cause.status === 401
        ? "Chave do Asaas inválida para este ambiente. Confira ASAAS_API_KEY e ASAAS_ENVIRONMENT."
        : cause.message;

    return NextResponse.json({ error: hint }, { status: cause.status === 401 ? 500 : 400 });
  }

  const message = cause instanceof Error ? cause.message : "erro desconhecido";
  return NextResponse.json(
    { error: `Não foi possível falar com o Asaas (${message}).` },
    { status: 502 },
  );
}
