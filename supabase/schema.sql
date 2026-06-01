-- A executer dans Supabase > SQL Editor

create table if not exists public.tracker_state (
  id text primary key default 'shared',
  state jsonb not null default '{"months":{},"selectedMonth":""}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.tracker_state (id, state)
values ('shared', '{"months":{},"selectedMonth":""}'::jsonb)
on conflict (id) do nothing;

alter table public.tracker_state enable row level security;

-- Pas d'acces public direct : uniquement via API Vercel (service role).
