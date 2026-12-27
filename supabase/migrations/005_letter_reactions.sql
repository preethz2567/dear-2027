alter table public.letters
  add column if not exists reaction text check (
    reaction in ('loved_it', 'made_me_smile', 'needed_this', 'not_quite_me')
  ),
  add column if not exists reacted_at timestamptz;
