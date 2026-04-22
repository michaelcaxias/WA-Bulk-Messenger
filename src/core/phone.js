const PHONE_CANDIDATE_REGEX = /^\+\d[\d\s-]{7,}\d$/;

export function extractPhoneCandidate(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  return PHONE_CANDIDATE_REGEX.test(text) ? text : null;
}

export function canonicalizePhone(value) {
  const candidate = extractPhoneCandidate(value);

  if (!candidate) {
    return null;
  }

  const digits = candidate.replace(/[^\d]/g, '');
  return digits ? `+${digits}` : null;
}
