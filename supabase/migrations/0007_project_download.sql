-- Documento descarregável (ficha técnica, dossier, PDF) por projeto.

alter table public.projects
  add column if not exists document text not null default '',
  add column if not exists document_label text not null default '';
