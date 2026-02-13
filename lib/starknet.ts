export const STARKNET_ADDRESS_REGEX = /^0x[a-fA-F0-9]{1,64}$/;

export function isValidStarknetAddress(address: string): boolean {
  if (typeof address !== 'string') return false;
  const trimmed = address.trim();
  return STARKNET_ADDRESS_REGEX.test(trimmed);
}

export function normalizeFeltHex(value: any): string | null {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  if (!v) return null;
  const hex = v.startsWith('0x') ? v.slice(2) : v;
  if (!hex || !/^[0-9a-f]+$/.test(hex)) return null;
  try {
    const bn = BigInt(`0x${hex}`);
    return `0x${bn.toString(16)}`;
  } catch {
    return null;
  }
}

export function normalizeStarknetAddress(address: string): string | null {
  if (!isValidStarknetAddress(address)) return null;
  return normalizeFeltHex(address);
}

export function parseBlockNumber(value: any): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;

  const v = value.trim().toLowerCase();
  if (!v) return null;
  if (v.startsWith('0x')) {
    const n = parseInt(v, 16);
    return Number.isFinite(n) ? n : null;
  }
  if (/^\d+$/.test(v)) {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : null;
  }
  if (/^[0-9a-f]+$/.test(v)) {
    const n = parseInt(`0x${v}`, 16);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}
