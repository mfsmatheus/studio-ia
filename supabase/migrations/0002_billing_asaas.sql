-- ============================================================================
--  Etapa 2 — Monetização com Asaas
--
--  Rode ESTE arquivo no SQL Editor DEPOIS de supabase/schema.sql.
--  É idempotente: pode rodar de novo sem quebrar nada.
-- ============================================================================

-- ============================================================================
--  1. Novo tier "agency" + campos de cobrança no profile
-- ============================================================================

alter table public.profiles
  drop constraint if exists profiles_plan_tier_check;

alter table public.profiles
  add constraint profiles_plan_tier_check
  check (plan_tier in ('free', 'starter', 'pro', 'agency'));

alter table public.profiles add column if not exists asaas_customer_id     text;
alter table public.profiles add column if not exists cpf_cnpj              text;
alter table public.profiles add column if not exists asaas_subscription_id text;
alter table public.profiles add column if not exists subscription_status   text;
alter table public.profiles add column if not exists plan_renews_at        timestamptz;

create unique index if not exists profiles_asaas_customer_id_key
  on public.profiles (asaas_customer_id)
  where asaas_customer_id is not null;

comment on column public.profiles.asaas_customer_id is 'ID do cliente no Asaas (cus_...).';
comment on column public.profiles.subscription_status is 'ACTIVE | EXPIRED | INACTIVE, espelhado do Asaas.';

-- Esses campos são escritos só pelo servidor (service_role e RPCs
-- security definer). O GRANT de UPDATE do cliente continua restrito.

-- ============================================================================
--  2. purchases — uma linha por tentativa de compra, criada no checkout
-- ============================================================================

create table if not exists public.purchases (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid        not null references auth.users (id) on delete cascade,
  kind                  text        not null,
  catalog_id            text        not null,
  description           text        not null,
  amount_cents          integer     not null,
  credits_clone         integer     not null default 0,
  credits_broll         integer     not null default 0,
  -- Tier aplicado quando a cobrança é paga. Null em pacote avulso.
  plan_tier             text,
  status                text        not null default 'pending',
  asaas_customer_id     text,
  asaas_payment_id      text,
  asaas_subscription_id text,
  invoice_url           text,
  paid_at               timestamptz,
  created_at            timestamptz not null default now(),
  constraint purchases_kind_check   check (kind in ('subscription', 'pack')),
  constraint purchases_status_check check (status in ('pending', 'paid', 'canceled', 'failed')),
  constraint purchases_plan_tier_check
    check (plan_tier is null or plan_tier in ('starter', 'pro', 'agency')),
  constraint purchases_amount_check check (amount_cents > 0)
);

create index if not exists purchases_user_id_created_at_idx
  on public.purchases (user_id, created_at desc);

create index if not exists purchases_asaas_subscription_id_idx
  on public.purchases (asaas_subscription_id)
  where asaas_subscription_id is not null;

comment on table public.purchases is
  'Intenção de compra criada no /api/checkout. Vira `paid` pelo webhook do Asaas.';

alter table public.purchases enable row level security;

-- O usuário enxerga o próprio histórico. Quem escreve é o servidor.
drop policy if exists "purchases_select_own" on public.purchases;
create policy "purchases_select_own"
  on public.purchases for select
  to authenticated
  using (auth.uid() = user_id);

revoke insert, update, delete on public.purchases from authenticated;

-- ============================================================================
--  3. billing_events — idempotência do webhook (entrega "at least once")
-- ============================================================================

create table if not exists public.billing_events (
  id          text primary key,            -- `id` do evento Asaas (evt_...)
  event       text        not null,
  payment_id  text,
  payload     jsonb,
  outcome     text,
  received_at timestamptz not null default now()
);

comment on table public.billing_events is
  'Todo evento recebido do Asaas. A PK no id do evento mata o reenvio duplicado.';

alter table public.billing_events enable row level security;
-- Nenhuma policy: só a service_role (que ignora RLS) lê e escreve.

-- ============================================================================
--  4. credited_payments — garante crédito uma única vez por cobrança
--
--  PAYMENT_CONFIRMED e PAYMENT_RECEIVED chegam os dois para a MESMA
--  cobrança. Sem esta tabela, o usuário receberia crédito em dobro.
-- ============================================================================

create table if not exists public.credited_payments (
  asaas_payment_id text primary key,
  purchase_id      uuid        not null references public.purchases (id) on delete cascade,
  credited_at      timestamptz not null default now()
);

alter table public.credited_payments enable row level security;

-- ============================================================================
--  5. RPC: aplica um pagamento confirmado
--
--  Chamada pelo webhook com a service_role. Devolve o que aconteceu:
--    'duplicate_event'  — evento já processado antes
--    'unknown_purchase' — não achamos a compra (externalReference/assinatura)
--    'already_credited' — essa cobrança já creditou (CONFIRMED + RECEIVED)
--    'credited'         — créditos somados e plano atualizado
-- ============================================================================

create or replace function public.apply_asaas_payment(
  p_event_id            text,
  p_event               text,
  p_payment_id          text,
  p_external_reference  text default null,
  p_subscription_id     text default null,
  p_payload             jsonb default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_purchase public.purchases;
  v_outcome  text;
  v_rows     integer;
begin
  if p_event_id is null or p_payment_id is null then
    raise exception 'EVENTO_INVALIDO';
  end if;

  -- 1. Idempotência do evento.
  insert into public.billing_events (id, event, payment_id, payload)
  values (p_event_id, p_event, p_payment_id, p_payload)
  on conflict (id) do nothing;

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return 'duplicate_event';
  end if;

  -- 2. Acha a compra. O externalReference é o id da nossa `purchases`.
  --    Em cobranças recorrentes de assinatura o Asaas pode não repetir o
  --    externalReference, então caímos para o id da assinatura.
  if p_external_reference is not null then
    begin
      select * into v_purchase
        from public.purchases
       where id = p_external_reference::uuid;
    exception when invalid_text_representation then
      v_purchase := null;
    end;
  end if;

  if v_purchase.id is null and p_subscription_id is not null then
    select * into v_purchase
      from public.purchases
     where asaas_subscription_id = p_subscription_id
     order by created_at desc
     limit 1;
  end if;

  if v_purchase.id is null then
    update public.billing_events set outcome = 'unknown_purchase' where id = p_event_id;
    return 'unknown_purchase';
  end if;

  -- 3. Idempotência da cobrança (CONFIRMED e RECEIVED são dois eventos
  --    diferentes para o mesmo dinheiro).
  insert into public.credited_payments (asaas_payment_id, purchase_id)
  values (p_payment_id, v_purchase.id)
  on conflict (asaas_payment_id) do nothing;

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    update public.billing_events set outcome = 'already_credited' where id = p_event_id;
    return 'already_credited';
  end if;

  -- 4. Credita e atualiza o plano.
  update public.profiles
     set credits_clone = credits_clone + v_purchase.credits_clone,
         credits_broll = credits_broll + v_purchase.credits_broll,
         plan_tier     = coalesce(v_purchase.plan_tier, plan_tier),
         asaas_subscription_id = coalesce(
           v_purchase.asaas_subscription_id, asaas_subscription_id
         ),
         subscription_status = case
           when v_purchase.kind = 'subscription' then 'ACTIVE'
           else subscription_status
         end,
         plan_renews_at = case
           when v_purchase.kind = 'subscription' then now() + interval '1 month'
           else plan_renews_at
         end
   where id = v_purchase.user_id;

  -- 5. Fecha a compra. Assinatura recorrente continua `paid`: a linha
  --    representa o contrato, e cada cobrança nova entra em credited_payments.
  update public.purchases
     set status  = 'paid',
         paid_at = coalesce(paid_at, now()),
         asaas_payment_id = coalesce(asaas_payment_id, p_payment_id)
   where id = v_purchase.id;

  v_outcome := 'credited';
  update public.billing_events set outcome = v_outcome where id = p_event_id;
  return v_outcome;
end;
$$;

revoke all on function public.apply_asaas_payment(text, text, text, text, text, jsonb) from public;
revoke all on function public.apply_asaas_payment(text, text, text, text, text, jsonb) from authenticated;
-- Só a service_role chama (o webhook). Ninguém mais precisa de execute.

-- ============================================================================
--  6. RPC: marca a assinatura como inativa
--     (PAYMENT_OVERDUE / SUBSCRIPTION_DELETED tratados pelo mesmo webhook)
-- ============================================================================

create or replace function public.mark_subscription_status(
  p_subscription_id text,
  p_status          text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
     set subscription_status = p_status
   where asaas_subscription_id = p_subscription_id;
end;
$$;

revoke all on function public.mark_subscription_status(text, text) from public;
revoke all on function public.mark_subscription_status(text, text) from authenticated;
