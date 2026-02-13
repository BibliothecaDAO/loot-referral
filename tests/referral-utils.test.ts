// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from 'vitest';
import { parseReferralFromUrl, saveReferralToStorage, getReferralFromStorage, clearReferralFromStorage } from '@/lib/referral';

beforeEach(() => {
  localStorage.clear();
});

describe('referral utilities', () => {
  it('parses valid referral from URL', () => {
    const url = 'https://example.com/?ref=0x000abc';
    expect(parseReferralFromUrl(url)).toBe('0xabc');
  });

  it('returns null for invalid referral', () => {
    const url = 'https://example.com/?ref=not-an-address';
    expect(parseReferralFromUrl(url)).toBeNull();
  });

  it('stores and retrieves referral from localStorage', () => {
    saveReferralToStorage('0x1');
    expect(getReferralFromStorage()).toBe('0x1');
    clearReferralFromStorage();
    expect(getReferralFromStorage()).toBeNull();
  });
});
