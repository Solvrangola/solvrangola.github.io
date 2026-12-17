-- SOLVRA — endurecimento para produção
-- Limites persistentes, registo de auditoria, pesquisa em texto integral,
-- restrições de integridade e bucket de armazenamento.

-- ---------------------------------------------------------------------------
-- 1. Limites de utilização persistentes (partilhados por todas as instâncias)
-- ---------------------------------------------------------------------------
create table if not exists public.rate_limits (
  key text primary key,
  hits integer not null default 0,
  window_start timestamptz not null default now()
);

alter table public.rate_limits enable row level security;

create or replace function public.rate_limit_hit(p_key text, p_max integer, p_window integer)
returns table (allowed boolean, remaining integer, reset_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.rate_limits;
begin
  insert into public.rate_limits as rl (key, hits, window_start)
  values (p_key, 1, now())
  on conflict (key) do update
    set hits = case
          when rl.window_start < now() - make_interval(secs => p_window) then 1
          else rl.hits + 1
        end,
        window_start = case
          when rl.window_start < now() - make_interval(secs => p_window) then now()
          else rl.window_start
        end
  returning * into v_row;

  return query
    select v_row.hits <= p_max,
           greatest(p_max - v_row.hits, 0),
           v_row.window_start + make_interval(secs => p_window);
end;
$$;

create or replace function public.rate_limit_reset(p_key text)
returns void
language sql
security definer
set search_path = public
as $$ delete from public.rate_limits where key = p_key; $$;

create or replace function public.rate_limit_sweep()
returns void
language sql
security definer
set search_path = public
as $$ delete from public.rate_limits where window_start < now() - interval '1 day'; $$;

revoke all on function public.rate_limit_hit(text, integer, integer) from public;
revoke all on function public.rate_limit_reset(text) from public;
revoke all on function public.rate_limit_sweep() from public;

-- ---------------------------------------------------------------------------
-- 2. Registo de auditoria (quem alterou o quê e quando)
-- ---------------------------------------------------------------------------
create table if not exists public.audit_log (
  id bigserial primary key,
  table_name text not null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  record_id text,
  actor text,
  diff jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_created_idx on public.audit_log (created_at desc);
create index if not exists audit_log_table_idx on public.audit_log (table_name, created_at desc);

alter table public.audit_log enable row level security;

create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor text := nullif(current_setting('app.actor', true), '');
begin
  if tg_op = 'DELETE' then
    insert into public.audit_log (table_name, action, record_id, actor, diff)
    values (tg_table_name, 'DELETE', to_jsonb(old) ->> 'id', v_actor, jsonb_build_object('before', to_jsonb(old)));
    return old;
  elsif tg_op = 'UPDATE' then
    insert into public.audit_log (table_name, action, record_id, actor, diff)
    values (tg_table_name, 'UPDATE', to_jsonb(new) ->> 'id', v_actor,
            jsonb_build_object('before', to_jsonb(old), 'after', to_jsonb(new)));
    return new;
  else
    insert into public.audit_log (table_name, action, record_id, actor, diff)
    values (tg_table_name, 'INSERT', to_jsonb(new) ->> 'id', v_actor, jsonb_build_object('after', to_jsonb(new)));
    return new;
  end if;
end;
$$;

drop trigger if exists apps_audit on public.apps;
create trigger apps_audit after insert or update or delete on public.apps
  for each row execute function public.audit_row_change();

drop trigger if exists news_audit on public.news;
create trigger news_audit after insert or update or delete on public.news
  for each row execute function public.audit_row_change();

drop trigger if exists gallery_audit on public.gallery;
create trigger gallery_audit after insert or update or delete on public.gallery
  for each row execute function public.audit_row_change();

drop trigger if exists settings_audit on public.site_settings;
create trigger settings_audit after update on public.site_settings
  for each row execute function public.audit_row_change();

drop trigger if exists admins_audit on public.admins;
create trigger admins_audit after insert or update or delete on public.admins
  for each row execute function public.audit_row_change();

-- ---------------------------------------------------------------------------
-- 3. Pesquisa em texto integral (português)
-- ---------------------------------------------------------------------------
alter table public.apps add column if not exists search tsvector
  generated always as (
    to_tsvector('portuguese',
      coalesce(name, '') || ' ' || coalesce(tagline, '') || ' ' || coalesce(summary, '') || ' ' ||
      coalesce(description, '') || ' ' || coalesce(category, ''))
  ) stored;

create index if not exists apps_search_idx on public.apps using gin (search);

alter table public.news add column if not exists search tsvector
  generated always as (
    to_tsvector('portuguese',
      coalesce(title, '') || ' ' || coalesce(excerpt, '') || ' ' || coalesce(body, '') || ' ' || coalesce(category, ''))
  ) stored;

create index if not exists news_search_idx on public.news using gin (search);

-- ---------------------------------------------------------------------------
-- 4. Restrições de integridade
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'apps_slug_fmt') then
    alter table public.apps add constraint apps_slug_fmt
      check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$') not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'news_slug_fmt') then
    alter table public.news add constraint news_slug_fmt
      check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$') not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'messages_body_len') then
    alter table public.messages add constraint messages_body_len
      check (char_length(body) between 1 and 5000) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'messages_name_len') then
    alter table public.messages add constraint messages_name_len
      check (char_length(name) between 1 and 160) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'messages_email_fmt') then
    alter table public.messages add constraint messages_email_fmt
      check (email ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$') not valid;
  end if;
end $$;

alter table public.apps validate constraint apps_slug_fmt;
alter table public.news validate constraint news_slug_fmt;
alter table public.messages validate constraint messages_body_len;
alter table public.messages validate constraint messages_name_len;
alter table public.messages validate constraint messages_email_fmt;

create index if not exists messages_unread_idx on public.messages (read, created_at desc);

-- ---------------------------------------------------------------------------
-- 5. Bucket de armazenamento (quando existe o esquema storage do Supabase)
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public)
    values ('media', 'media', true)
    on conflict (id) do update set public = true;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 6. Privilégios: nada de tabelas internas expostas ao cliente
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.schema_migrations, public.rate_limits, public.audit_log from anon;
    revoke all on sequence public.audit_log_id_seq from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on public.schema_migrations, public.rate_limits, public.audit_log from authenticated;
    revoke all on sequence public.audit_log_id_seq from authenticated;
  end if;
end $$;
