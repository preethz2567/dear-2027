alter table public.writers
  add column if not exists intro_subject text,
  add column if not exists intro_body text;

create table if not exists public.occasion_deliveries (
  writer_id uuid not null references public.writers(id) on delete cascade,
  occasion_key text not null,
  sent_at timestamptz not null default now(),
  primary key (writer_id, occasion_key)
);

alter table public.occasion_deliveries enable row level security;
