import { describe, expect, it } from 'vitest';
import { countPaidEntriesForReferees } from '@/lib/verify/referralEvents';

const makeEvent = (block: number, player: string) => ({
  block_number: block,
  data: [player],
});

describe('countPaidEntriesForReferees', () => {
  it('counts only events after last checked block', () => {
    const events = [
      makeEvent(10, '0x01'),
      makeEvent(12, '0x01'),
      makeEvent(9, '0x02'),
      makeEvent(15, '0x02'),
    ];

    const lastChecked = new Map([
      ['0x1', 10],
      ['0x2', 10],
    ]);

    const counts = countPaidEntriesForReferees(events, lastChecked, 0);

    expect(counts.get('0x1')).toBe(1);
    expect(counts.get('0x2')).toBe(1);
  });

  it('ignores events for unknown referees', () => {
    const events = [makeEvent(20, '0x03')];
    const lastChecked = new Map([['0x1', 0]]);

    const counts = countPaidEntriesForReferees(events, lastChecked, 0);
    expect(counts.size).toBe(0);
  });
});
