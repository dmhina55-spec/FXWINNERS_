-- ============================================================================
-- FXWINNERS Complete Supabase Database Schema
-- Project Ref: uzhpsidnkumkhoqnmrlr
-- URL: https://uzhpsidnkumkhoqnmrlr.supabase.co
-- Run this in Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists pgcrypto;

-- Helper function to auto-update updated_at timestamps
create or replace function public.fxw_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Saved Candle Replay Sessions
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null default auth.uid(),
  name text not null,
  sym text not null,
  tf text not null,
  bars jsonb not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, name)
);
alter table public.sessions enable row level security;
drop policy if exists "own sessions" on public.sessions;
create policy "own sessions" on public.sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_sessions_user on public.sessions (user_id, created_at desc);

drop trigger if exists trg_sessions_updated on public.sessions;
create trigger trg_sessions_updated before update on public.sessions
  for each row execute function public.fxw_set_updated_at();

-- 2. Saved Pine Script v5 / v6 & JS Library
create table if not exists public.pine_scripts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null default auth.uid(),
  name text not null,
  language text not null default 'pine-v6',
  code text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, name)
);
alter table public.pine_scripts enable row level security;
drop policy if exists "own pine scripts" on public.pine_scripts;
create policy "own pine scripts" on public.pine_scripts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_pine_scripts_user on public.pine_scripts (user_id, updated_at desc);

drop trigger if exists trg_pine_updated on public.pine_scripts;
create trigger trg_pine_updated before update on public.pine_scripts
  for each row execute function public.fxw_set_updated_at();

-- 3. Paper Trading & Backtest Journal
create table if not exists public.paper_trades (
  id uuid primary key default gen_random_uuid(),
  trade_id text unique not null,
  user_id uuid references auth.users on delete cascade not null default auth.uid(),
  symbol text not null,
  side text not null check (side in ('LONG', 'SHORT')),
  qty numeric not null,
  entry_price numeric not null,
  exit_price numeric,
  sl_price numeric,
  tp_price numeric,
  rrr numeric,
  pnl numeric not null default 0,
  starting_capital numeric,
  ending_capital numeric,
  reason text,
  opened_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz default now()
);
alter table public.paper_trades enable row level security;
drop policy if exists "own paper trades" on public.paper_trades;
create policy "own paper trades" on public.paper_trades
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_paper_trades_user on public.paper_trades (user_id, closed_at desc);

-- 4. Equity Curve Snapshots (for drawdown & yield-per-time analytics)
create table if not exists public.equity_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null default auth.uid(),
  account_equity numeric not null,
  balance numeric not null,
  drawdown_pct numeric not null default 0,
  recorded_at timestamptz not null default now()
);
alter table public.equity_snapshots enable row level security;
drop policy if exists "own equity snapshots" on public.equity_snapshots;
create policy "own equity snapshots" on public.equity_snapshots
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_equity_user on public.equity_snapshots (user_id, recorded_at asc);

-- 5. Chart Drawings Sync (per symbol)
create table if not exists public.chart_drawings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null default auth.uid(),
  symbol text not null,
  drawings jsonb not null default '[]'::jsonb,
  updated_at timestamptz default now(),
  unique (user_id, symbol)
);
alter table public.chart_drawings enable row level security;
drop policy if exists "own chart drawings" on public.chart_drawings;
create policy "own chart drawings" on public.chart_drawings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists trg_drawings_updated on public.chart_drawings;
create trigger trg_drawings_updated before update on public.chart_drawings
  for each row execute function public.fxw_set_updated_at();

-- 6. User Workspace Preferences (favorite icons, TFs, layouts, theme, paper acct)
create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  workspace jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);
alter table public.user_workspaces enable row level security;
drop policy if exists "own workspace" on public.user_workspaces;
create policy "own workspace" on public.user_workspaces
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists trg_workspace_updated on public.user_workspaces;
create trigger trg_workspace_updated before update on public.user_workspaces
  for each row execute function public.fxw_set_updated_at();

-- 7. Private Storage Bucket for Large Replay Session JSON Files
insert into storage.buckets (id, name, public)
values ('sessions', 'sessions', false)
on conflict (id) do nothing;

drop policy if exists "fxw_sessions_owner_select" on storage.objects;
create policy "fxw_sessions_owner_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'sessions' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fxw_sessions_owner_insert" on storage.objects;
create policy "fxw_sessions_owner_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'sessions' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fxw_sessions_owner_update" on storage.objects;
create policy "fxw_sessions_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'sessions' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'sessions' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fxw_sessions_owner_delete" on storage.objects;
create policy "fxw_sessions_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'sessions' and (storage.foldername(name))[1] = auth.uid()::text);
