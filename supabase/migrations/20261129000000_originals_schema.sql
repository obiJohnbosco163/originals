create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_date date not null,
  mood_tag text not null,
  ciphertext text not null,
  nonce text not null,
  created_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

create table if not exists public.streaks (
  user_id uuid primary key references auth.users (id) on delete cascade,
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_checkin_date date
);

create table if not exists public.badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  streak_days integer not null check (streak_days in (3, 7, 14, 30)),
  wallet_address text not null,
  badge_pda text not null unique,
  tx_signature text not null unique,
  created_at timestamptz not null default now(),
  unique (user_id, streak_days)
);

alter table public.entries enable row level security;
alter table public.streaks enable row level security;
alter table public.badges enable row level security;

create policy "Users manage their own entries"
  on public.entries for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own streaks"
  on public.streaks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own badges"
  on public.badges for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete
  on public.entries, public.streaks, public.badges
  to authenticated;
