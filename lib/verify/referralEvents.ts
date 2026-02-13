import { normalizeFeltHex, parseBlockNumber } from '../starknet';

export type PaidEntryEvent = {
  block_number?: number | string;
  data?: string[];
};

export function extractPlayerAddress(event: PaidEntryEvent, playerIndex: number): string | null {
  if (!event?.data || event.data.length <= playerIndex) return null;
  return normalizeFeltHex(event.data[playerIndex]);
}

export function countPaidEntriesForReferees(
  events: PaidEntryEvent[],
  lastCheckedByReferee: Map<string, number>,
  playerIndex: number
): Map<string, number> {
  const counts = new Map<string, number>();

  for (const event of events) {
    const blockNumber = parseBlockNumber(event.block_number);
    if (blockNumber === null) continue;

    const playerAddress = extractPlayerAddress(event, playerIndex);
    if (!playerAddress) continue;

    const lastChecked = lastCheckedByReferee.get(playerAddress);
    if (lastChecked === undefined) continue;

    if (blockNumber <= lastChecked) continue;

    counts.set(playerAddress, (counts.get(playerAddress) || 0) + 1);
  }

  return counts;
}
