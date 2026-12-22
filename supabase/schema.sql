-- ============================================================================
--  SaaS de Geração de Vídeos com IA (Clone Humano + B-Rolls)
--  Schema completo: tabelas, trigger de perfil, RLS, RPCs e Storage.
--  Rode este arquivo inteiro no SQL Editor do Supabase (idempotente).
-- ============================================================================

create extension if not exists pgcrypto;

-- ============================================================================
--  1. TABELA: profiles
-- ============================================================================

create table if not exists public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  company_name    text,
  niche           text,
  plan_tier       text        not null default 'free',
  -- Saldo unico. Cada formato custa um peso, definido em credit_cost().
  credits         integer     not null default 6,
  voice_id        text,
  base_video_url  text,
  base_audio_url  text,
  created_at      timestamptz not null default now(),
  constraint profiles_plan_tier_check
    check (plan_tier in ('free', 'starter', 'pro')),
  constraint profiles_credits_check check (credits >= 0)
);

-- `base_audio_url` não estava na especificação original, mas o onboarding faz
-- upload do áudio de voz: sem essa coluna não há onde guardar a amostra
-- enquanto o n8n ainda não devolveu o `voice_id`.

comment on table  public.profiles is 'Perfil do especialista/empresa, 1:1 com auth.users.';
comment on column public.profiles.niche is 'Nicho livre: Saúde, Imóveis, Negócios, Advocacia...';
comment on column public.profiles.voice_id is 'ID da voz clonada, preenchido pelo n8n após o onboarding.';
comment on column public.profiles.base_video_url is 'URL do vídeo base (15s) usado como avatar do clone.';

-- ============================================================================
--  2. TABELA: videos
-- ============================================================================

create table if not exists public.videos (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid        not null references auth.users (id) on delete cascade,
  title           text        not null,
  video_type      text        not null,
  category        text,
  script          text        not null,
  status          text        not null default 'processing',
  final_video_url text,
  error_message   text,
  created_at      timestamptz not null default now(),
  constraint videos_video_type_check check (video_type in ('clone', 'broll', 'motion')),
  constraint videos_status_check check (status in ('processing', 'completed', 'failed'))
);

create index if not exists videos_user_id_created_at_idx
  on public.videos (user_id, created_at desc);

comment on table public.videos is 'Fila e histórico de vídeos gerados por usuário.';

-- ============================================================================
--  3. TRIGGER: cria o profile automaticamente no cadastro
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, company_name, niche)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'company_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'niche', '')), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
--  4. RLS: cada usuário só vê (e muda) o que é dele
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.videos   enable row level security;

-- -- profiles -----------------------------------------------------------------

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Créditos e plano não podem ser editados pelo cliente: só pelas RPCs
-- (security definer) e pela service_role do n8n.
revoke update on public.profiles from authenticated;
grant update (company_name, niche, voice_id, base_video_url, base_audio_url)
  on public.profiles to authenticated;

-- -- videos -------------------------------------------------------------------

drop policy if exists "videos_select_own" on public.videos;
create policy "videos_select_own"
  on public.videos for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "videos_insert_own" on public.videos;
create policy "videos_insert_own"
  on public.videos for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "videos_delete_own" on public.videos;
create policy "videos_delete_own"
  on public.videos for delete
  to authenticated
  using (auth.uid() = user_id);

-- Nenhuma policy de UPDATE para `authenticated`: quem conclui ou falha um
-- vídeo é o n8n, usando a service_role (que ignora RLS).

-- ============================================================================
--  5. RPC: cria o job de vídeo descontando 1 crédito atomicamente
-- ============================================================================

-- Quanto custa, em creditos, um video de cada formato. O peso vem do custo
-- real de producao: o clone paga fal.ai e ElevenLabs, a animacao ocupa CPU do
-- servidor, o b-roll paga so a narracao. Null para tipo invalido -- e assim
-- que create_video_job rejeita formato desconhecido.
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
  v_user    uuid := auth.uid();
  v_custo   integer;
  v_rows    integer;
  v_video   public.videos;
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

  -- O mesmo numero de SCRIPT_MAX_LENGTH em src/lib/scripts.ts (ver 0009).
  if char_length(p_script) > 750 then
    raise exception 'ROTEIRO_LONGO:%', 750;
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

-- ============================================================================
--  6. RPC: marca o job como falho e devolve o crédito
--     (usada quando o disparo do webhook do n8n não completa)
-- ============================================================================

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

-- ============================================================================
--  7. Permissões das RPCs
-- ============================================================================

revoke all on function public.create_video_job(text, text, text, text) from public;
revoke all on function public.fail_video_job(uuid, text)               from public;

grant execute on function public.create_video_job(text, text, text, text) to authenticated;
grant execute on function public.fail_video_job(uuid, text)               to authenticated;

-- ============================================================================
--  8. STORAGE: bucket `avatars` (privado) + policies por pasta do usuário
--     Caminho dos arquivos: <user_id>/base-video-*.mp4 e <user_id>/voz-*.mp3
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  false,
  209715200, -- 200 MB
  array[
    'video/mp4', 'video/quicktime', 'video/webm',
    'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav',
    'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/aac'
  ]
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars_select_own_folder" on storage.objects;
create policy "avatars_select_own_folder"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_insert_own_folder" on storage.objects;
create policy "avatars_insert_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_update_own_folder" on storage.objects;
create policy "avatars_update_own_folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_delete_own_folder" on storage.objects;
create policy "avatars_delete_own_folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
--  9. Permissões de service_role
--
--  O n8n escreve em `videos` e `profiles` com a service_role (ignorando RLS).
--  Em projetos novos do Supabase, com as chaves sb_publishable_/sb_secret_,
--  essa role NÃO nasce com privilégios de dados — só REFERENCES, TRIGGER e
--  TRUNCATE. Sem o grant abaixo, o callback do n8n responde:
--      500 — {"error":"permission denied for table videos"}
--  e o vídeo fica preso em "Renderizando..." mesmo tendo sido gerado.
-- ============================================================================

grant usage on schema public to service_role;

grant select, insert, update, delete
   on public.profiles, public.videos
   to service_role;

grant usage, select on all sequences in schema public to service_role;

-- A policy videos_delete_own existe acima, mas policy sem grant nao vale:
-- o Postgres recusa antes de avaliar o RLS. Sem isto, o botao de apagar do
-- card responde "permission denied for table videos".
grant delete on public.videos to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

alter default privileges in schema public
  grant usage, select on sequences to service_role;
