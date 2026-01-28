create table if not exists tracked_games (
  id uuid primary key default gen_random_uuid(),
  address varchar(66) not null,
  label text,
  start_block bigint not null,
  last_scanned_block bigint not null default -1,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists tracked_games_address_key on tracked_games (address);
create index if not exists tracked_games_enabled_idx on tracked_games (enabled);
alter table tracked_games
  add constraint tracked_games_start_block_check check (start_block >= 0);
