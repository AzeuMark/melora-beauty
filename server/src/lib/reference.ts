import crypto from 'node:crypto';

export function generateOrderReference(): string {
  return `MLR-${crypto.randomBytes(16).toString('hex').toUpperCase()}`;
}

export function generateInquiryReference(): string {
  return `INQ-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

export function generateRandomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizePhMobile(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s-]/g, '');
  if (/^\+639\d{9}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^09\d{9}$/.test(cleaned)) {
    return `+63${cleaned.slice(1)}`;
  }
  return null;
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => stableStringify(v)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys
    .filter((k) => obj[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
    .join(',')}}`;
}
