-- Email sending support: unsubscribe tracking and atomic send claims

alter table public.writers
  add column if not exists unsubscribed_at timestamptz;

alter table public.letters
  add column if not exists claimed_at timestamptz;

create index if not exists letters_unsent_due_idx
  on public.letters(send_date)
  where sent_at is null;
