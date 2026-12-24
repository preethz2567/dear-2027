-- Initial schema for Dear 2027
-- Two tables: writers and letters
-- RLS enabled with no public policies (server-side secret key access only)

create extension if not exists pgcrypto;

create table if not exists public.writers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 50),
  email text not null unique,
  note text not null check (char_length(note) between 1 and 1000),
  frequency text not null check (frequency in ('monthly', 'random')),
  avatar jsonb not null default '{}'::jsonb,
  confirmed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.letters (
  id uuid primary key default gen_random_uuid(),
  writer_id uuid not null references public.writers(id) on delete cascade,
  send_date date not null,
  subject text,
  body text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists letters_writer_id_idx on public.letters(writer_id);
create index if not exists letters_send_date_idx on public.letters(send_date);

alter table public.writers enable row level security;
alter table public.letters enable row level security;
