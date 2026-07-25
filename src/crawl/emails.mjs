import { resolveMx } from 'node:dns/promises';
import { mapLimit, unique } from '../util.mjs';

const FILE_EXTENSIONS = new Set([
  'avif', 'bmp', 'css', 'gif', 'ico', 'jpeg', 'jpg', 'js', 'json', 'map', 'mp3', 'mp4',
  'pdf', 'png', 'svg', 'webp', 'woff', 'woff2', 'xml', 'zip',
]);
const ROLE_LOCALS = /^(admin|business|careers?|contact|customers?|hello|help|hi|info|jobs?|marketing|media|office|partners?|press|sales|support|team)$/i;

/** @param {string} text */
function deobfuscate(text) {
  return text
    .replace(/\s*(?:\[|\()\s*at\s*(?:\]|\))\s*/gi, '@')
    .replace(/\s*(?:\[|\()\s*dot\s*(?:\]|\))\s*/gi, '.');
}

/** @param {string} email */
export function isLikelyEmail(email) {
  if (email.length > 254) return false;
  const [local, domain, ...rest] = email.toLowerCase().split('@');
  if (!local || !domain || rest.length || local.length > 64) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)) return false;
  if (!/^[a-z0-9.-]+$/i.test(domain) || domain.startsWith('.') || domain.endsWith('.')) return false;
  if (domain.includes('..') || !domain.includes('.')) return false;
  const extension = domain.split('.').at(-1) ?? '';
  if (extension.length < 2 || FILE_EXTENSIONS.has(extension)) return false;
  if (['example.com', 'email.com', 'domain.com', 'sentry.io'].includes(domain)) return false;
  if (/^(noreply|no-reply|donotreply|do-not-reply)$/i.test(local)) return false;
  return true;
}

/** @param {string} text */
export function extractEmails(text) {
  const normalized = deobfuscate(text);
  const matches = normalized.match(/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?/gi) ?? [];
  return unique(
    matches
      .map((email) => email.replace(/[),.;:!?]+$/, '').toLowerCase())
      .filter(isLikelyEmail),
  ).map((address) => ({
    address,
    type: ROLE_LOCALS.test(address.split('@')[0] ?? '') ? 'role' : 'named',
    mx: null,
  }));
}

/**
 * @param {{ address: string, type: string, mx: boolean | null }[]} emails
 * @param {number} [concurrency]
 */
export async function verifyEmailMx(emails, concurrency = 4) {
  const domains = unique(emails.map((email) => email.address.split('@')[1]).filter(Boolean));
  const statusEntries = await mapLimit(domains, concurrency, async (domain) => {
    try {
      const records = await resolveMx(domain);
      return [domain, records.length > 0];
    } catch {
      return [domain, false];
    }
  });
  const status = new Map(statusEntries);
  return emails.map((email) => ({
    ...email,
    mx: status.get(email.address.split('@')[1] ?? '') ?? false,
  }));
}
