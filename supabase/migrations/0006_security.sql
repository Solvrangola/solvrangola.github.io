-- Endurecimento de segurança: escrita só pelo servidor e registo de eventos suspeitos.

-- 1. O browser (chave anon) só precisa de leitura pública, já limitada por RLS.
--    Toda a escrita passa pelo servidor, que usa a ligação Postgres.
revoke insert, update, delete, truncate, references, trigger
  on all tables in schema public from anon, authenticated;

-- 2. Tabela interna de migrações: fechada e fora do alcance do cliente.
alter table public.schema_migrations enable row level security;
revoke all on public.schema_migrations from anon, authenticated;

-- 3. Eventos de segurança (tentativas de login, limites, CSRF).
create table if not exists public.security_events (
  id bigserial primary key,
  kind text not null,
  path text not null default '',
  ip text not null default '',
  user_agent text not null default '',
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists security_events_created_idx
  on public.security_events (created_at desc);

alter table public.security_events enable row level security;
revoke all on public.security_events from anon, authenticated;
revoke all on sequence public.security_events_id_seq from anon, authenticated;
