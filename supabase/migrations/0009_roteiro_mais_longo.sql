-- ----------------------------------------------------------------------------
--  0009 — o roteiro pode ter 750 caracteres, e o erro passa a dizer a verdade
--
--  O QUE ESTAVA ERRADO
--
--  `ede5933` levou o SCRIPT_MAX_LENGTH do app de 400 para 750, porque o
--  pedido era vídeo de 30 a 50 segundos. Mas o limite de verdade nunca
--  esteve só no app: ele está AQUI, em `create_video_job`, desde a 0004.
--  O app passou a aceitar 750, o banco continuou recusando acima de 400.
--
--  E a mensagem mentia. O código do erro é só 'ROTEIRO_LONGO'; quem
--  escreve o texto é o TypeScript, com a SUA constante. Então a tela
--  mostrava "O roteiro passa de 750 caracteres" num roteiro de 623 — o
--  número vinha do app, a recusa vinha do banco.
--
--  O QUE MUDA
--
--  1. O teto vai para 750, o mesmo de `SCRIPT_MAX_LENGTH` em
--     `src/lib/scripts.ts`. Se um dia mudar lá, tem que mudar aqui.
--  2. A exceção passa a CARREGAR o número: 'ROTEIRO_LONGO:750'. O app lê
--     esse número em vez de chutar o seu, então a mensagem nunca mais
--     pode dizer um limite que não foi o que recusou.
--
--  O drop tem SEIS argumentos: é a assinatura que a 0007 deixou. Sem ele,
--  trocar os defaults cria sobrecarga e o PostgREST devolve ambiguidade em
--  toda criação de vídeo.
-- ----------------------------------------------------------------------------

drop function if exists public.create_video_job(text, text, text, text, text, text);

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
  -- O mesmo número de SCRIPT_MAX_LENGTH em src/lib/scripts.ts.
  c_limite constant integer := 750;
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

  if char_length(p_script) > c_limite then
    raise exception 'ROTEIRO_LONGO:%', c_limite;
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
