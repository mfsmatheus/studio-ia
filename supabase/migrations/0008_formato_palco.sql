-- ----------------------------------------------------------------------------
--  0008 — o formato palco: você na tela COM a animação
--
--  Os três formatos de antes faziam uma coisa cada: o clone põe a pessoa no
--  quadro, o motion desenha, o b-roll monta imagem de banco. O palco junta
--  os dois primeiros no mesmo quadro — rosto embaixo, gráfico e frase em
--  cima — e é o que os reels de referência fazem.
--
--  Nada de coluna nova: o palco usa `look` e `cenario` da 0006 e da 0007, e
--  create_video_job continua com a mesma assinatura. Só o custo e a lista de
--  tipos válidos precisam saber do nome novo.
--
--  5 créditos: o caro é o avatar do HeyGen, que no clone custa 4; o render
--  no servidor é o resto. Precisa bater com src/lib/formatos.ts.
-- ----------------------------------------------------------------------------

create or replace function public.credit_cost(p_video_type text)
returns integer
language sql
immutable
as $$
  select case p_video_type
           when 'clone'  then 4
           when 'palco'  then 5
           when 'motion' then 2
           when 'broll'  then 1
         end;
$$;

alter table public.videos drop constraint if exists videos_video_type_check;

alter table public.videos
  add constraint videos_video_type_check
  check (video_type in ('clone', 'broll', 'motion', 'palco'));

comment on constraint videos_video_type_check on public.videos is
  'Formatos válidos. palco = avatar falando com a animação em volta (0008).';
