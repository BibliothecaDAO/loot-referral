create or replace function update_referral_points(
  p_referee_address varchar,
  p_game_count integer,
  p_new_block bigint
)
returns void
language plpgsql
as $$
declare
  v_upline text[];
  v_game_count integer := coalesce(p_game_count, 0);
  v_addr text;
  v_direct integer;
  v_level2 integer;
  v_level3 integer;
  v_points numeric;
begin
  update referrals
  set
    games_played = games_played + v_game_count,
    last_checked_block = p_new_block,
    has_played = (games_played + v_game_count) > 0
  where referee_address = lower(p_referee_address);

  select upline_addresses into v_upline
  from referrals
  where referee_address = lower(p_referee_address);

  if v_upline is null or array_length(v_upline, 1) is null then
    return;
  end if;

  if v_game_count <= 0 then
    return;
  end if;

  for i in 1..least(array_length(v_upline, 1), 3) loop
    v_addr := v_upline[i];
    if v_addr is null then
      continue;
    end if;

    v_direct := case when i = 1 then v_game_count else 0 end;
    v_level2 := case when i = 2 then v_game_count else 0 end;
    v_level3 := case when i = 3 then v_game_count else 0 end;
    v_points := case
      when i = 1 then v_game_count * 1.0
      when i = 2 then v_game_count * 0.3
      when i = 3 then v_game_count * 0.1
      else 0
    end;

    insert into referral_points (address, direct_games, level2_games, level3_games, points_total)
    values (v_addr, v_direct, v_level2, v_level3, v_points)
    on conflict (address) do update
      set
        direct_games = referral_points.direct_games + excluded.direct_games,
        level2_games = referral_points.level2_games + excluded.level2_games,
        level3_games = referral_points.level3_games + excluded.level3_games,
        points_total = referral_points.points_total + excluded.points_total;
  end loop;
end;
$$;
