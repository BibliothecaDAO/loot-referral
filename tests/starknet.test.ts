import { describe, expect, it } from 'vitest';
import { isValidStarknetAddress, normalizeFeltHex, normalizeStarknetAddress, parseBlockNumber } from '@/lib/starknet';

describe('starknet address helpers', () => {
  it('validates address format', () => {
    expect(isValidStarknetAddress('0x1')).toBe(true);
    expect(isValidStarknetAddress('0xabc123')).toBe(true);
    expect(isValidStarknetAddress('0x')).toBe(false);
    expect(isValidStarknetAddress('abc')).toBe(false);
    expect(isValidStarknetAddress('0x' + 'f'.repeat(65))).toBe(false);
  });

  it('normalizes felt hex values', () => {
    expect(normalizeFeltHex('0x000abc')).toBe('0xabc');
    expect(normalizeFeltHex('abc')).toBe('0xabc');
    expect(normalizeFeltHex('')).toBeNull();
  });

  it('normalizes starknet addresses with validation', () => {
    expect(normalizeStarknetAddress('0x0001')).toBe('0x1');
    expect(normalizeStarknetAddress('0x')).toBeNull();
  });
});

describe('parseBlockNumber', () => {
  it('parses decimal and hex values', () => {
    expect(parseBlockNumber('10')).toBe(10);
    expect(parseBlockNumber('0xa')).toBe(10);
    expect(parseBlockNumber('a')).toBe(10);
    expect(parseBlockNumber(25)).toBe(25);
  });

  it('returns null for invalid values', () => {
    expect(parseBlockNumber('')).toBeNull();
    expect(parseBlockNumber('0xzz')).toBeNull();
    expect(parseBlockNumber(null)).toBeNull();
  });
});
