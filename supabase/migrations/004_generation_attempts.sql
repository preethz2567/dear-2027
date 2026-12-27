-- Track send-time AI generation attempts so backup is only used after 2 failed days

alter table public.letters
  add column if not exists generation_attempts integer not null default 0;
