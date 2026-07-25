import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'company', 'companies', 'for', 'from',
  'in', 'into', 'is', 'it', 'of', 'on', 'or', 'our', 'that', 'the', 'their', 'to', 'using',
  'we', 'web', 'website', 'websites', 'who', 'with', 'you', 'your', 'find', 'looking', 'business',
  'businesses', 'best', 'top', 'near', 'based', 'service', 'services',
]);

/** @param {number} value @param {number} min @param {number} max */
export function clamp(value, min, max) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return min;
  return Math.min(max, Math.max(min, numeric));
}

/** @param {string} value */
export function slugify(value) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'run';
}

/** @param {string} value */
export function tokenize(value) {
  return [...new Set(
    value
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .split(/[^a-z0-9+#.]+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 1 && !STOP_WORDS.has(token)),
  )];
}

/** @template T @param {T[]} values */
export function unique(values) {
  return [...new Set(values)];
}

/** @param {string | string[] | undefined | null} value */
export function listValue(value) {
  if (!value) return [];
  const values = Array.isArray(value) ? value : [value];
  return unique(
    values
      .flatMap((item) => String(item).split(','))
      .map((item) => item.trim())
      .filter(Boolean),
  );
}

/** @param {number} milliseconds */
export function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/**
 * Run async work with bounded concurrency while preserving input order.
 * @template T, R
 * @param {T[]} items
 * @param {number} limit
 * @param {(item: T, index: number) => Promise<R>} worker
 * @returns {Promise<R[]>}
 */
export async function mapLimit(items, limit, worker) {
  const safeLimit = clamp(Math.floor(limit || 1), 1, 32);
  /** @type {R[]} */
  const results = new Array(items.length);
  let cursor = 0;

  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      const item = items[index];
      if (item !== undefined) results[index] = await worker(item, index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(safeLimit, items.length) }, () => run()));
  return results;
}

/** @param {unknown} value */
export function isPlainObject(value) {
  if (!value || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** @param {unknown} value @param {number} [maxLength] */
export function cleanText(value, maxLength = 20_000) {
  return String(value ?? '')
    .replace(/\u0000/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/** @param {string} text @param {string} needle @param {number} [radius] */
export function snippetAround(text, needle, radius = 90) {
  const normalized = cleanText(text, 100_000);
  const index = normalized.toLowerCase().indexOf(needle.toLowerCase());
  if (index < 0) return normalized.slice(0, radius * 2);
  const start = Math.max(0, index - radius);
  const end = Math.min(normalized.length, index + needle.length + radius);
  return `${start > 0 ? '…' : ''}${normalized.slice(start, end)}${end < normalized.length ? '…' : ''}`;
}

/** @param {string} value */
export function shortHash(value) {
  return createHash('sha256').update(value).digest('hex').slice(0, 10);
}

/** @param {string} path */
export async function readJson(path) {
  const text = await readFile(path, 'utf8');
  return JSON.parse(text);
}

/** @param {string} path @param {unknown} value */
export async function writeJson(path, value) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

/** @param {unknown} value @param {number} [fallback] */
export function numberValue(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** @param {unknown} value @param {boolean} [fallback] */
export function booleanValue(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return fallback;
}

/** @param {string} value */
export function ensureHttpUrl(value) {
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** @param {string} value */
export function terminalWidth(value) {
  return value.replace(/\u001b\[[0-9;]*m/g, '').length;
}
