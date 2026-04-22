import { describe, expect, test } from 'vitest';
import { canonicalizePhone, extractPhoneCandidate } from '../../src/core/phone.js';

describe('phone utils', () => {
  test('extracts a visible phone candidate that starts with plus', () => {
    expect(extractPhoneCandidate('+55 84 9975-0506')).toBe('+55 84 9975-0506');
  });

  test('returns null for empty or invalid content', () => {
    expect(extractPhoneCandidate('')).toBeNull();
    expect(extractPhoneCandidate('Gabriel Silverio')).toBeNull();
  });

  test('canonicalizes formatted phone strings for deduplication', () => {
    expect(canonicalizePhone('+55 84 9975-0506')).toBe('+558499750506');
    expect(canonicalizePhone(' +353 87 297 4442 ')).toBe('+353872974442');
  });
});
