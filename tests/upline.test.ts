import { describe, expect, it } from 'vitest';
import { buildUplineAddresses } from '@/lib/referralUpline';

describe('buildUplineAddresses', () => {
  it('builds upline with only referrer when no upline', () => {
    expect(buildUplineAddresses('0x01')).toEqual(['0x1']);
  });

  it('builds upline with referrer + two levels', () => {
    const result = buildUplineAddresses('0x10', ['0x20', '0x30']);
    expect(result).toEqual(['0x10', '0x20', '0x30']);
  });

  it('truncates to three levels', () => {
    const result = buildUplineAddresses('0x10', ['0x20', '0x30', '0x40']);
    expect(result).toEqual(['0x10', '0x20', '0x30']);
  });

  it('dedupes addresses', () => {
    const result = buildUplineAddresses('0x10', ['0x10', '0x20']);
    expect(result).toEqual(['0x10', '0x20']);
  });
});
