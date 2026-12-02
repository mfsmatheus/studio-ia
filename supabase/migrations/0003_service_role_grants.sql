-- ============================================================================
--  Permissões de service_role
--
--  SINTOMA QUE ISSO CORRIGE
--  O callback do n8n (/api/webhooks/video-ready) respondia:
--      500 — {"error":"permission denied for table videos"}
--  e o vídeo ficava preso em "Renderizando..." para sempre, com o crédito
--  gasto, mesmo com o fal.ai tendo entregado o arquivo.
--
--  CAUSA
--  O schema.sql original contava com os grants automáticos que o Supabase
--  dava a `service_role` em tabelas novas. Em projetos criados com o sistema
--  novo de chaves (sb_publishable_ / sb_secret_) isso não acontece: a role
--  nasce só com REFERENCES, TRIGGER e TRUNCATE — nenhum privilégio de dados.
--
--  Não aparece cedo porque todo o app usa `authenticated`. A primeira coisa
--  que usa `service_role` é o callback do n8n, lá no fim do fluxo.
--
--  Para conferir, antes e depois:
--    select grantee, privilege_type
--      from information_schema.role_table_grants
--     where table_schema = 'public' and table_name = 'videos'
--     order by grantee, privilege_type;
-- ============================================================================

grant usage on schema public to service_role;

grant select, insert, update, delete
   on public.profiles,
      public.videos,
      public.purchases,
      public.billing_events,
      public.credited_payments
   to service_role;

grant usage, select on all sequences in schema public to service_role;

-- Tabelas e sequences criadas daqui em diante já nascem com a permissão.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

alter default privileges in schema public
  grant usage, select on sequences to service_role;

-- ============================================================================
--  `authenticated` precisa de DELETE em `videos`
--
--  A policy `videos_delete_own` existe desde o schema.sql, mas policy sem
--  grant não vale nada: o Postgres recusa antes de avaliar o RLS. Sem isto,
--  o botão de apagar do card responde "permission denied for table videos".
--
--  Continua seguro: a policy restringe a exclusão às linhas do próprio dono.
-- ============================================================================

grant delete on public.videos to authenticated;

-- ============================================================================
--  Nota sobre RLS
--
--  `service_role` ignora RLS — é o comportamento esperado e é o que permite
--  ao n8n escrever em nome de qualquer usuário. O RLS continua valendo para
--  `authenticated`, que é por onde o app roda. Os grants acima não afetam
--  nenhuma policy.
-- ============================================================================
