-- ============================================================================
--  0005 — estorno de crédito quando quem falha é o servidor
--
--  A fail_video_job existente decide de quem é o vídeo por auth.uid(). Isso
--  está certo para a chamada que vem do navegador, mas as duas rotas que
--  marcam um vídeo como falho rodam com a chave de serviço, onde auth.uid()
--  é nulo — e a função levanta NAO_AUTENTICADO antes de estornar qualquer
--  coisa:
--
--    /api/webhooks/video-ready   (n8n reporta falha no clone ou no b-roll)
--    /api/render/motion          (o render da animação falha ou estoura)
--
--  Resultado: desde que esses caminhos existem, um vídeo que falha deixa o
--  usuário sem o crédito. Esta função é a mesma coisa sem o auth.uid(): ela
--  tira o dono da própria linha do vídeo.
--
--  O "and status = 'processing'" é o que torna a chamada idempotente. Se o
--  n8n repetir o callback, ou se a rota e o webhook reportarem a mesma
--  falha, o segundo update não acha linha, v_type fica nulo e nada é
--  estornado duas vezes.
-- ============================================================================

create or replace function public.fail_video_job_admin(
  p_video_id uuid,
  p_reason   text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_type text;
begin
  update public.videos
     set status = 'failed',
         error_message = p_reason
   where id = p_video_id
     and status = 'processing'
  returning user_id, video_type into v_user, v_type;

  if v_type is null then
    return false;  -- já estava resolvido: nada a estornar
  end if;

  update public.profiles
     set credits = credits + coalesce(public.credit_cost(v_type), 0)
   where id = v_user;

  return true;
end;
$$;

comment on function public.fail_video_job_admin(uuid, text) is
  'Marca o vídeo como falho e devolve o crédito, sem depender de auth.uid(). '
  'Só para a chave de serviço: o dono sai da própria linha do vídeo.';

-- Ninguém além do servidor. Esta função estorna crédito sem checar quem
-- está pedindo, então exposta ao cliente seria um saque livre.
revoke all on function public.fail_video_job_admin(uuid, text) from public;
revoke all on function public.fail_video_job_admin(uuid, text) from anon;
revoke all on function public.fail_video_job_admin(uuid, text) from authenticated;
grant execute on function public.fail_video_job_admin(uuid, text) to service_role;
