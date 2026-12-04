-- ----------------------------------------------------------------------------
--  0007 — o cenário de fundo
--
--  A 0006 deu ao usuário a escolha da PALETA. Só que os cinco looks ainda
--  desenhavam a mesma cena — três halos, uma textura e o arco do rodapé,
--  sempre nas mesmas posições — então eram o mesmo vídeo pintado de outro
--  jeito. O cenário (src/lib/motion/cenarios.ts) é o segundo eixo: o que
--  está desenhado atrás do texto.
--
--  Independente do look de propósito: 5 × 6 dão 30 combinações a partir de
--  11 peças. Sem check constraint, pelo mesmo motivo da 0006 — a lista vive
--  no código e cenarioPorId() cai no padrão (Horizonte) diante de qualquer
--  valor que não reconheça.
-- ----------------------------------------------------------------------------

alter table public.videos
  add column if not exists cenario text;

comment on column public.videos.cenario is
  'Id do cenário de fundo (src/lib/motion/cenarios.ts). Nulo = Horizonte, o padrão.';


-- ----------------------------------------------------------------------------
--  create_video_job ganha p_cenario
--
--  Mesmo cuidado da 0006: o drop vem antes porque parâmetro novo com default
--  cria sobrecarga em vez de substituir, e com duas versões no catálogo o
--  PostgREST devolve ambiguidade em toda criação de vídeo.
--
--  O drop aqui tem CINCO argumentos: é a assinatura que a 0006 deixou.
-- ----------------------------------------------------------------------------

drop function if exists public.create_video_job(text, text, text, text, text);

create or replace function public.create_video_job(
  p_title      text,
  p_video_type text,
  p_category   text,
  p_script     text,
  p_look       text default null,
  p_cenario    text default null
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

  insert into public.videos
    (user_id, title, video_type, category, script, status, look, cenario)
  values (
    v_user,
    coalesce(nullif(btrim(p_title), ''), 'Vídeo sem título'),
    p_video_type,
    nullif(btrim(p_category), ''),
    btrim(p_script),
    'processing',
    nullif(btrim(p_look), ''),
    nullif(btrim(p_cenario), '')
  )
  returning * into v_video;

  return v_video;
end;
$$;
