-- Paste this in Supabase -> SQL Editor -> Run (takes 5 seconds)
create table if not exists public.reports (
  id text primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  source text not null,
  citizen_name text not null,
  citizen_phone text,
  raw_description text not null,
  image_url text,
  status text not null default 'OPEN',
  assigned_worker text,
  assigned_worker_id text,
  coordinates jsonb not null,
  depot_coordinates jsonb not null,
  analysis jsonb not null,
  citizen_rating integer,
  citizen_feedback text
);

-- Disable RLS for fast hackathon Realtime (or add public policies)
alter table public.reports disable row level security;

-- Enable Realtime publication
alter publication supabase_realtime add table public.reports;
