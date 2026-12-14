-- KnowledgeBase AI database schema
-- Run this whole file once in the Supabase SQL Editor.
--
-- WARNING: section 1 deletes any existing "documents" and "document_chunks"
-- tables and every "match_documents" function from an earlier version of this
-- project. Documents must be loaded again afterwards (npm run seed).

-- 1. Reset ---------------------------------------------------------------

do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'match_documents'
  loop
    execute 'drop function ' || fn.signature;
  end loop;
end $$;

drop table if exists public.document_chunks cascade;
drop table if exists public.documents cascade;

-- 2. Extension -----------------------------------------------------------

create extension if not exists vector with schema extensions;

-- 3. Tables --------------------------------------------------------------

-- owner_id is null for shared documents (loaded by the seed script).
-- For visitor uploads it holds the random id stored in that browser's cookie.
create table public.documents (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  file_type   text,
  total_pages integer not null default 0,
  owner_id    text,
  created_at  timestamptz not null default now()
);

create table public.document_chunks (
  id          bigint generated always as identity primary key,
  document_id uuid not null references public.documents(id) on delete cascade,
  content     text not null,
  page_number integer not null,
  chunk_index integer not null,
  embedding   extensions.vector(768) not null,
  created_at  timestamptz not null default now()
);

-- 4. Indexes -------------------------------------------------------------

create index documents_owner_idx on public.documents (owner_id);
create index document_chunks_document_idx on public.document_chunks (document_id);
create index document_chunks_embedding_idx
  on public.document_chunks
  using hnsw (embedding extensions.vector_cosine_ops);

-- 5. Row level security --------------------------------------------------
-- No policies are created on purpose. The browser never talks to Supabase.
-- Only the server, using the secret key, can read or write these tables.

alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;

-- Supabase no longer grants new tables to the API roles automatically, so the
-- server role gets explicit access. anon and authenticated get nothing.
grant select, insert, update, delete on public.documents to service_role;
grant select, insert, update, delete on public.document_chunks to service_role;
grant usage, select on all sequences in schema public to service_role;

-- 6. Search function -----------------------------------------------------
-- Returns the most similar chunks the given visitor is allowed to see:
-- shared documents (owner_id is null) plus that visitor's own uploads.

create or replace function public.match_documents(
  query_embedding    extensions.vector(768),
  match_count        integer default 6,
  filter_document_id uuid default null,
  visitor_id         text default null
)
returns table (
  id            bigint,
  document_id   uuid,
  content       text,
  page_number   integer,
  chunk_index   integer,
  similarity    double precision,
  document_name text
)
language sql
stable
set search_path = public, extensions
as $$
  select
    c.id,
    c.document_id,
    c.content,
    c.page_number,
    c.chunk_index,
    1 - (c.embedding <=> query_embedding) as similarity,
    d.name as document_name
  from public.document_chunks c
  join public.documents d on d.id = c.document_id
  where (d.owner_id is null or d.owner_id = visitor_id)
    and (filter_document_id is null or c.document_id = filter_document_id)
  order by c.embedding <=> query_embedding
  limit least(greatest(match_count, 1), 20);
$$;

-- Only the server (secret / service role key) may call the function.
revoke all on function public.match_documents(extensions.vector, integer, uuid, text)
  from public, anon, authenticated;
grant execute on function public.match_documents(extensions.vector, integer, uuid, text)
  to service_role;

-- Ask the Supabase API layer to pick up the new function straight away.
notify pgrst, 'reload schema';

-- 7. Optional cleanup ----------------------------------------------------
-- Visitor uploads stay until the visitor deletes them. To remove private
-- uploads older than 7 days (shared documents are never touched), run:
--
--   delete from public.documents
--   where owner_id is not null and created_at < now() - interval '7 days';
