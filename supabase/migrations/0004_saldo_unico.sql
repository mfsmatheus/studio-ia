-- ============================================================================
--  0004 — Saldo único de créditos
--
--  Antes: dois contadores independentes (credits_clone, credits_broll). Cada
--  formato novo exigia uma coluna, um campo em cada plano, uma linha em cada
--  tela e um ramo em cada RPC. Com o terceiro formato (animação) entrando,
--  isso vira três de tudo.
--
--  Agora: um saldo só, e cada formato custa um peso. O peso sai do custo real
--  de produzir cada um:
--
--      clone      4  — paga fal.ai (~US$ 0,20) e a narração na ElevenLabs
--      motion     2  — não paga API, mas ocupa CPU do servidor renderizando
--      broll      1  — só a narração; clipe e ffmpeg são de graça
--
--  A conversão preserva exatamente o que os planos já prometiam:
--  Starter 5 clones + 10 b-rolls = 5*4 + 10*1 = 30 créditos.
--
--  Rodar no SQL Editor do Supabase. Idempotente: pode rodar duas vezes.
-- ============================================================================


-- ----------------------------------------------------------------------------
--  1. Tabela de pesos, como função — fonte única no banco
-- ----------------------------------------------------------------------------

create or replace function public.credit_cost(p_video_type text)
returns integer
language sql
immutable
as $$
  select case p_video_type
           when 'clone'  then 4
           when 'motion' then 2
           when 'broll'  then 1
         end;
$$;

comment on function public.credit_cost(text) is
  'Quantos créditos custa um vídeo de cada formato. Null para tipo inválido.';


-- ----------------------------------------------------------------------------
--  2. profiles.credits — convertida a partir dos dois contadores antigos
-- ----------------------------------------------------------------------------

alter table public.profiles
  add column if not exists credits integer not null default 6;

do $$
begin
  if exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'profiles'
       and column_name = 'credits_clone'
  ) then
    update public.profiles
       set credits = (credits_clone * 4) + (credits_broll * 1);
  end if;
end $$;

alter table public.profiles drop constraint if exists profiles_credits_clone_check;
alter table public.profiles drop constraint if exists profiles_credits_broll_check;
alter table public.profiles drop column if exists credits_clone;
alter table public.profiles drop column if exists credits_broll;

alter table public.profiles drop constraint if exists profiles_credits_check;
alter table public.profiles
  add constraint profiles_credits_check check (credits >= 0);


-- ----------------------------------------------------------------------------
--  3. purchases.credits — mesma conversão, para compras já registradas
-- ----------------------------------------------------------------------------

alter table public.purchases
  add column if not exists credits integer not null default 0;

do $$
begin
  if exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'purchases'
       and column_name = 'credits_clone'
  ) then
    update public.purchases
       set credits = (credits_clone * 4) + (credits_broll * 1);
  end if;
end $$;

alter table public.purchases drop column if exists credits_clone;
alter table public.purchases drop column if exists credits_broll;


-- ----------------------------------------------------------------------------
--  4. videos.video_type passa a aceitar 'motion'
--
--  O formato ainda não existe na interface. A constraint entra agora só para
--  não precisar de outra migração quando entrar.
-- ----------------------------------------------------------------------------

alter table public.videos drop constraint if exists videos_video_type_check;
alter table public.videos
  add constraint videos_video_type_check
  check (video_type in ('clone', 'broll', 'motion'));


-- ----------------------------------------------------------------------------
--  5. create_video_job — debita o peso do formato
-- ----------------------------------------------------------------------------

create or replace function public.create_video_job(
  p_title      text,
  p_video_type text,
  p_category   text,
  p_script     text
)
returns public.videos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user  uuid := auth.uid();
  v_custo integer;
  v_rows  integer;
  v_video public.videos;
begin
  if v_user is null then
    raise exception 'NAO_AUTENTICADO';
  end if;

  v_custo := public.credit_cost(p_video_type);

  if v_custo is null then
    raise exception 'TIPO_INVALIDO';
  end if;

  if coalesce(btrim(p_script), '') = '' then
    raise exception 'ROTEIRO_VAZIO';
  end if;

  if char_length(p_script) > 400 then
    raise exception 'ROTEIRO_LONGO';
  end if;

  -- O WHERE com `>= v_custo` é o que torna o desconto seguro contra cliques
  -- duplos: sem saldo suficiente nenhuma linha é afetada e nada é inserido.
  update public.profiles
     set credits = credits - v_custo
   where id = v_user and credits >= v_custo;

  get diagnostics v_rows = row_count;

  if v_rows = 0 then
    raise exception 'SEM_CREDITOS';
  end if;

  insert into public.videos (user_id, title, video_type, category, script, status)
  values (
    v_user,
    coalesce(nullif(btrim(p_title), ''), 'Vídeo sem título'),
    p_video_type,
    nullif(btrim(p_category), ''),
    btrim(p_script),
    'processing'
  )
  returning * into v_video;

  return v_video;
end;
$$;


-- ----------------------------------------------------------------------------
--  6. fail_video_job — devolve o mesmo peso que cobrou
-- ----------------------------------------------------------------------------

create or replace function public.fail_video_job(
  p_video_id uuid,
  p_reason   text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_type text;
begin
  if v_user is null then
    raise exception 'NAO_AUTENTICADO';
  end if;

  update public.videos
     set status = 'failed',
         error_message = p_reason
   where id = p_video_id
     and user_id = v_user
     and status = 'processing'
  returning video_type into v_type;

  if v_type is null then
    return;  -- nada a estornar
  end if;

  update public.profiles
     set credits = credits + coalesce(public.credit_cost(v_type), 0)
   where id = v_user;
end;
$$;


-- ----------------------------------------------------------------------------
--  7. apply_asaas_payment — credita o saldo único
--
--  Só o passo 4 do corpo original muda. O resto (dupla idempotência por
--  evento e por cobrança) fica como está.
-- ----------------------------------------------------------------------------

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
     set credits   = credits + v_purchase.credits,
         plan_tier = coalesce(v_purchase.plan_tier, plan_tier),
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
