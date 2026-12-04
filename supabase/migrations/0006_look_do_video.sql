-- ----------------------------------------------------------------------------
--  0006 — o look escolhido para o vídeo
--
--  Até aqui todo vídeo de animação saía com a mesma paleta e a mesma textura
--  de fundo: o formato tinha uma cara só. A escolha passa a ser do usuário,
--  entre looks prontos (src/lib/motion/looks.ts).
--
--  Por que uma coluna e não um parâmetro no webhook: quem renderiza é a rota
--  /api/render/motion, chamada pelo n8n. Guardando no banco, a rota lê o look
--  pelo video_id e o n8n não precisa ser alterado — nenhum nó, nenhum campo.
--
--  Sem check constraint de propósito. A lista de looks vive no código e vai
--  crescer; uma constraint obrigaria uma migração a cada look novo, e o custo
--  de um valor desconhecido é zero: lookPorId() cai no padrão (Âmbar).
-- ----------------------------------------------------------------------------

alter table public.videos
  add column if not exists look text;

comment on column public.videos.look is
  'Id do look da animação (src/lib/motion/looks.ts). Nulo = Âmbar, o padrão.';


-- ----------------------------------------------------------------------------
--  create_video_job ganha p_look
--
--  O drop vem antes porque um parâmetro novo COM default não substitui a
--  função antiga: cria uma sobrecarga. Com as duas no catálogo o PostgREST
--  não sabe qual chamar e devolve ambiguidade em toda criação de vídeo.
-- ----------------------------------------------------------------------------

drop function if exists public.create_video_job(text, text, text, text);

create or replace function public.create_video_job(
  p_title      text,
  p_video_type text,
  p_category   text,
  p_script     text,
  p_look       text default null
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

  insert into public.videos (user_id, title, video_type, category, script, status, look)
  values (
    v_user,
    coalesce(nullif(btrim(p_title), ''), 'Vídeo sem título'),
    p_video_type,
    nullif(btrim(p_category), ''),
    btrim(p_script),
    'processing',
    nullif(btrim(p_look), '')
  )
  returning * into v_video;

  return v_video;
end;
$$;
