import { normalizeStarknetAddress } from './starknet';

export type ReferralPointsRow = {
  address: string;
  direct_games?: number | null;
  level2_games?: number | null;
  level3_games?: number | null;
  points_total?: number | string | null;
};

export type ReferralRow = {
  referrer_address: string;
  referrer_username?: string | null;
};

export type LeaderboardEntry = {
  rank: number;
  referrer_address: string;
  referrer_username?: string;
  players: number;
  direct_games: number;
  level2_games: number;
  level3_games: number;
  points: number;
  total_points: number; // Backward compatibility for existing clients
};

function normalizeAddressKey(value: string): string {
  return normalizeStarknetAddress(value) ?? value.toLowerCase().trim();
}

export function buildLeaderboard(
  pointsRows: ReferralPointsRow[] = [],
  referralRows: ReferralRow[] = []
): LeaderboardEntry[] {
  const playersByAddress = new Map<string, number>();
  const usernameByAddress = new Map<string, string>();

  referralRows.forEach((row) => {
    if (!row?.referrer_address) return;
    const key = normalizeAddressKey(row.referrer_address);
    playersByAddress.set(key, (playersByAddress.get(key) || 0) + 1);
    if (row.referrer_username && !usernameByAddress.has(key)) {
      usernameByAddress.set(key, row.referrer_username);
    }
  });

  return pointsRows
    .map((row) => {
      const key = normalizeAddressKey(row.address);
      const pointsRaw = typeof row.points_total === 'string' ? Number(row.points_total) : row.points_total || 0;
      const points = Math.round(pointsRaw * 100) / 100;

      return {
        rank: 0,
        referrer_address: row.address,
        referrer_username: usernameByAddress.get(key),
        players: playersByAddress.get(key) || 0,
        direct_games: row.direct_games || 0,
        level2_games: row.level2_games || 0,
        level3_games: row.level3_games || 0,
        points,
        total_points: playersByAddress.get(key) || 0,
      };
    })
    .sort((a, b) => b.points - a.points)
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));
}
