create table if not exists verify_state (
  state_key text primary key,
  last_scanned_block bigint not null default 0,
  updated_at timestamptz not null default now()
);
