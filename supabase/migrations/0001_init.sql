-- SOLVRA — esquema inicial (PostgreSQL / Supabase)
-- Aplicar com: npm run db:migrate

create table if not exists public.apps (
  id text primary key,
  slug text not null unique,
  name text not null,
  tagline text not null default '',
  category text not null default '',
  summary text not null default '',
  description text not null default '',
  version text not null default '',
  platforms text[] not null default '{}',
  cover text not null default '',
  icon text not null default '',
  accent text not null default '',
  featured boolean not null default false,
  published boolean not null default false,
  tags text[] not null default '{}',
  gallery jsonb not null default '[]'::jsonb,
  downloads jsonb not null default '[]'::jsonb,
  video_url text not null default '',
  blocks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists apps_published_idx on public.apps (published, featured desc, name);
create index if not exists apps_updated_idx on public.apps (updated_at desc);

create table if not exists public.news (
  id text primary key,
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  body text not null default '',
  category text not null default '',
  image text not null default '',
  author text not null default '',
  published boolean not null default false,
  date timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists news_published_idx on public.news (published, date desc);

create table if not exists public.messages (
  id text primary key,
  name text not null,
  email text not null,
  company text not null default '',
  subject text not null default '',
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists messages_created_idx on public.messages (created_at desc);

create table if not exists public.gallery (
  id text primary key,
  title text not null default '',
  caption text not null default '',
  src text not null,
  placement text not null default 'galeria'
    check (placement in ('galeria', 'carrossel', 'rodape', 'mascote')),
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists gallery_placement_idx on public.gallery (placement, position);

create table if not exists public.site_settings (
  id boolean primary key default true check (id),
  legal_name text not null default '',
  nif text not null default '',
  email text not null default '',
  sales_email text not null default '',
  support_email text not null default '',
  phone text not null default '',
  address text not null default '',
  city text not null default '',
  country text not null default '',
  hours text not null default '',
  timezone text not null default '',
  social jsonb not null default '{}'::jsonb,
  partners jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_meta (
  id boolean primary key default true check (id),
  created_at timestamptz not null default now()
);

-- Contas locais (email + palavra-passe). Usado apenas quando o Supabase Auth não está configurado.
create table if not exists public.admin_users (
  email text primary key,
  password_hash text not null default '',
  updated_at timestamptz not null default now()
);

-- Administradores do Supabase Auth autorizados a entrar no painel.
create table if not exists public.admins (
  uid uuid primary key,
  email text not null unique,
  role text not null default 'owner' check (role in ('owner', 'editor')),
  created_at timestamptz not null default now()
);

create table if not exists public.schema_migrations (
  version text primary key,
  applied_at timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists apps_touch_updated_at on public.apps;
create trigger apps_touch_updated_at before update on public.apps
  for each row execute function public.touch_updated_at();

drop trigger if exists news_touch_updated_at on public.news;
create trigger news_touch_updated_at before update on public.news
  for each row execute function public.touch_updated_at();

drop trigger if exists settings_touch_updated_at on public.site_settings;
create trigger settings_touch_updated_at before update on public.site_settings
  for each row execute function public.touch_updated_at();

alter table public.apps enable row level security;
alter table public.news enable row level security;
alter table public.messages enable row level security;
alter table public.gallery enable row level security;
alter table public.site_settings enable row level security;
alter table public.site_meta enable row level security;
alter table public.admin_users enable row level security;
alter table public.admins enable row level security;

drop policy if exists apps_public_read on public.apps;
create policy apps_public_read on public.apps
  for select to public using (published);

drop policy if exists news_public_read on public.news;
create policy news_public_read on public.news
  for select to public using (published);

drop policy if exists gallery_public_read on public.gallery;
create policy gallery_public_read on public.gallery
  for select to public using (published);

drop policy if exists settings_public_read on public.site_settings;
create policy settings_public_read on public.site_settings
  for select to public using (true);

drop policy if exists meta_public_read on public.site_meta;
create policy meta_public_read on public.site_meta
  for select to public using (true);

-- Privilégios das roles do Supabase (não existem num PostgreSQL simples).
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    grant select on public.apps, public.news, public.gallery, public.site_settings, public.site_meta to anon;
    revoke all on public.messages, public.admin_users, public.admins from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant select on public.apps, public.news, public.gallery, public.site_settings, public.site_meta to authenticated;
    revoke all on public.messages, public.admin_users, public.admins from authenticated;
  end if;
end
$$;
