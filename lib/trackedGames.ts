import { normalizeStarknetAddress } from './starknet';

export function normalizeGameAddress(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  return normalizeStarknetAddress(value);
}

export function parseNonNegativeInteger(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const n = Math.floor(value);
    return n >= 0 ? n : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (!/^\d+$/.test(trimmed)) return null;
    const n = Number.parseInt(trimmed, 10);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }
  return null;
}

export function computeScanFromBlock(startBlock: number, lastScannedBlock: number): number {
  const next = lastScannedBlock + 1;
  return next < startBlock ? startBlock : next;
}

export function clampLastScannedForStartBlock(lastScannedBlock: number, startBlock: number): number {
  if (startBlock > lastScannedBlock) {
    return startBlock - 1;
  }
  return lastScannedBlock;
}
