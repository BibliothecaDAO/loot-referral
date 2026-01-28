create table if not exists referral_points (
  address varchar(66) primary key,
  direct_games integer not null default 0,
  level2_games integer not null default 0,
  level3_games integer not null default 0,
  points_total numeric not null default 0
);
