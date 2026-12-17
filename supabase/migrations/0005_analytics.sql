-- SOLVRA — analítica de interação e comentários dos visitantes

create table if not exists public.events (
  id bigserial primary key,
  type text not null check (type in ('view', 'click', 'download', 'search', 'form', 'outbound')),
  path text not null default '',
  label text not null default '',
  target text not null default '',
  referrer text not null default '',
  device text not null default '',
  country text not null default '',
  session text not null default '',
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;

create index if not exists events_created_idx on public.events (created_at desc);
create index if not exists events_type_idx on public.events (type, created_at desc);
create index if not exists events_path_idx on public.events (path);

create table if not exists public.comments (
  id text primary key,
  path text not null,
  page_title text not null default '',
  name text not null,
  email text not null default '',
  body text not null,
  status text not null default 'pendente' check (status in ('pendente', 'aprovado', 'rejeitado')),
  created_at timestamptz not null default now()
);

alter table public.comments enable row level security;

create index if not exists comments_status_idx on public.comments (status, created_at desc);
create index if not exists comments_path_idx on public.comments (path, status, created_at desc);
