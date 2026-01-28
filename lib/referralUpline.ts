import { normalizeStarknetAddress } from './starknet';

export function buildUplineAddresses(referrerAddress: string, referrerUpline?: string[] | null): string[] {
  const normalizedReferrer = normalizeStarknetAddress(referrerAddress);
  if (!normalizedReferrer) return [];

  const normalizedUpline = (referrerUpline || [])
    .map((addr) => (typeof addr === 'string' ? normalizeStarknetAddress(addr) : null))
    .filter((addr): addr is string => !!addr);

  const seen = new Set<string>();
  const combined = [normalizedReferrer, ...normalizedUpline].filter((addr) => {
    if (seen.has(addr)) return false;
    seen.add(addr);
    return true;
  });

  return combined.slice(0, 3);
}
