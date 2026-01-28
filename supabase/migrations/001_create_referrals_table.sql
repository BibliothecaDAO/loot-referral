create extension if not exists "pgcrypto";

create table if not exists referrals (
  id uuid primary key default gen_random_uuid(),
  referee_address varchar(66) not null unique,
  referrer_address varchar(66),
  upline_addresses text[] not null default '{}',
  referee_username text,
  referrer_username text,
  games_played integer not null default 0,
  has_played boolean not null default false,
  last_checked_block bigint not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_referrals_referrer_address on referrals (referrer_address);
create index if not exists idx_referrals_referee_address on referrals (referee_address);
