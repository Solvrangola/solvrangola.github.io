-- SOLVRA — projetos concluídos (clientes e parceiros)
-- Aplicar com: npm run db:migrate

create table if not exists public.projects (
  id text primary key,
  slug text not null unique,
  title text not null default '',
  client text not null default '',
  client_type text not null default 'Empresa',
  sector text not null default '',
  year text not null default '',
  summary text not null default '',
  description text not null default '',
  cover text not null default '',
  accent text not null default '',
  tags text[] not null default '{}',
  results jsonb not null default '[]'::jsonb,
  services text[] not null default '{}',
  gallery jsonb not null default '[]'::jsonb,
  url text not null default '',
  published boolean not null default false,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_published_idx on public.projects (published, featured desc, year desc);
create index if not exists projects_updated_idx on public.projects (updated_at desc);

alter table public.projects enable row level security;

drop policy if exists projects_public_read on public.projects;
create policy projects_public_read on public.projects
  for select to public using (published);

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    grant select on public.projects to anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant select on public.projects to authenticated;
  end if;
end
$$;
