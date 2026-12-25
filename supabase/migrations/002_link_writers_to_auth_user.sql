-- Link writers to Supabase Auth users (one writer per user)

alter table public.writers
  add column if not exists user_id uuid unique references auth.users(id) on delete cascade;

create index if not exists writers_user_id_idx on public.writers(user_id);
