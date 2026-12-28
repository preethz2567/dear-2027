alter table public.occasion_deliveries
  add column if not exists reaction text
    check (reaction is null or reaction in ('loved_it', 'made_me_smile', 'needed_this', 'not_quite_me')),
  add column if not exists reacted_at timestamptz;
