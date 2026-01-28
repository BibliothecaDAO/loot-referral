import { describe, expect, it } from 'vitest';
import {
  clampLastScannedForStartBlock,
  computeScanFromBlock,
  parseNonNegativeInteger,
} from '@/lib/trackedGames';

describe('tracked games helpers', () => {
  it('parses non-negative integers from strings and numbers', () => {
    expect(parseNonNegativeInteger('42')).toBe(42);
    expect(parseNonNegativeInteger(7)).toBe(7);
    expect(parseNonNegativeInteger('0')).toBe(0);
    expect(parseNonNegativeInteger(-1)).toBeNull();
    expect(parseNonNegativeInteger('3.2')).toBeNull();
    expect(parseNonNegativeInteger('abc')).toBeNull();
  });

  it('computes scan start block correctly', () => {
    expect(computeScanFromBlock(100, -1)).toBe(100);
    expect(computeScanFromBlock(100, 90)).toBe(100);
    expect(computeScanFromBlock(100, 150)).toBe(151);
  });

  it('clamps last scanned when start block moves forward', () => {
    expect(clampLastScannedForStartBlock(5, 10)).toBe(9);
    expect(clampLastScannedForStartBlock(15, 10)).toBe(15);
  });
});
