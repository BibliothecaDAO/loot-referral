import { describe, expect, it } from 'vitest';
import { buildLeaderboard } from '@/lib/leaderboard';

describe('buildLeaderboard', () => {
  it('merges points with referral usernames and players', () => {
    const pointsRows = [
      { address: '0xA', direct_games: 2, level2_games: 1, level3_games: 0, points_total: '2.3' },
      { address: '0xB', direct_games: 1, level2_games: 0, level3_games: 0, points_total: 1 },
    ];
    const referralRows = [
      { referrer_address: '0xA', referrer_username: 'alpha' },
      { referrer_address: '0xA', referrer_username: null },
      { referrer_address: '0xB', referrer_username: 'bravo' },
      { referrer_address: '0xB', referrer_username: 'ignored' },
    ];

    const result = buildLeaderboard(pointsRows, referralRows);

    expect(result).toHaveLength(2);
    expect(result[0].referrer_address).toBe('0xA');
    expect(result[0].players).toBe(2);
    expect(result[0].referrer_username).toBe('alpha');
    expect(result[0].points).toBe(2.3);
    expect(result[0].rank).toBe(1);

    expect(result[1].referrer_address).toBe('0xB');
    expect(result[1].players).toBe(2);
    expect(result[1].referrer_username).toBe('bravo');
    expect(result[1].rank).toBe(2);
  });
});
