import { cleanText, snippetAround, unique } from '../util.mjs';
import { extractEmails } from './emails.mjs';

const ENTITY_MAP = {
  amp: '&', apos: "'", gt: '>', hellip: '…', lt: '<', nbsp: ' ', quot: '"',
};

/** @param {string} value */
export function decodeEntities(value) {
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
    const normalized = entity.toLowerCase();
    if (normalized.startsWith('#x')) {
      const code = Number.parseInt(normalized.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    if (normalized.startsWith('#')) {
      const code = Number.parseInt(normalized.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITY_MAP[normalized] ?? match;
  });
}

/** @param {string} tag @param {string} name */
function attribute(tag, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = tag.match(new RegExp(`\\s${escaped}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return decodeEntities(match?.[1] ?? match?.[2] ?? match?.[3] ?? '');
}

/** @param {string} html @param {string[]} names */
function metaContent(html, names) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = (attribute(tag, 'name') || attribute(tag, 'property')).toLowerCase();
    if (names.includes(key)) return cleanText(attribute(tag, 'content'), 1_000);
  }
  return '';
}

/** @param {string} html */
export function htmlToText(html) {
  return cleanText(
    decodeEntities(
      html
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<(script|style|noscript|template|svg|canvas)\b[\s\S]*?<\/\1>/gi, ' ')
        .replace(/<(br|hr)\b[^>]*>/gi, '\n')
        .replace(/<\/(p|div|section|article|main|header|footer|li|h[1-6]|tr)>/gi, '\n')
        .replace(/<[^>]+>/g, ' '),
    )
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      .replace(/\n{3,}/g, '\n\n'),
    80_000,
  );
}

/** @param {unknown} node @param {Record<string, unknown>[]} output */
function flattenJsonLd(node, output) {
  if (Array.isArray(node)) {
    for (const item of node) flattenJsonLd(item, output);
    return;
  }
  if (!node || typeof node !== 'object') return;
  const record = /** @type {Record<string, unknown>} */ (node);
  output.push(record);
  if (record['@graph']) flattenJsonLd(record['@graph'], output);
}

/** @param {string} html */
export function extractJsonLd(html) {
  const records = [];
  const regex = /<script\b[^>]*type\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json'|application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(regex)) {
    const raw = (match[1] ?? '').trim().replace(/^<!--|-->$/g, '').trim();
    if (!raw || raw.length > 500_000) continue;
    try {
      flattenJsonLd(JSON.parse(raw), records);
    } catch {
      // Broken JSON-LD is common; ignore it rather than failing the crawl.
    }
  }
  return records;
}

/** @param {Record<string, unknown>[]} records */
function organizationData(records) {
  const organization = records.find((record) => {
    const type = record['@type'];
    const values = Array.isArray(type) ? type : [type];
    return values.some((value) =>
      ['Organization', 'Corporation', 'LocalBusiness', 'Store', 'OnlineStore', 'Brand'].includes(String(value)),
    );
  });
  if (!organization) return { name: '', description: '', locations: [], phones: [], urls: [] };

  const address = organization.address;
  const addresses = Array.isArray(address) ? address : [address];
  const locations = addresses.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const item = /** @type {Record<string, unknown>} */ (entry);
    return [item.addressLocality, item.addressRegion, item.addressCountry]
      .filter(Boolean)
      .map(String);
  });
  const phones = [organization.telephone].flat().filter(Boolean).map(String);
  const urls = [organization.url, organization.sameAs].flat(2).filter(Boolean).map(String);
  return {
    name: cleanText(organization.name, 200),
    description: cleanText(organization.description, 1_000),
    locations: unique(locations.map((location) => cleanText(location, 120))),
    phones: unique(phones.map((phone) => cleanText(phone, 80))),
    urls: unique(urls),
  };
}

/** @param {string} html @param {URL} pageUrl */
function extractLinks(html, pageUrl) {
  const links = [];
  for (const tag of html.match(/<a\b[^>]*>/gi) ?? []) {
    const href = attribute(tag, 'href');
    if (!href || /^(mailto:|tel:|javascript:|data:|#)/i.test(href)) continue;
    try {
      const url = new URL(href, pageUrl);
      if (['http:', 'https:'].includes(url.protocol)) links.push(url.href.split('#')[0]);
    } catch {
      // Ignore malformed links.
    }
  }
  return unique(links);
}

/** @param {string} html */
function extractMailtoAndTel(html) {
  const mailto = [];
  const phones = [];
  for (const tag of html.match(/<a\b[^>]*>/gi) ?? []) {
    const href = attribute(tag, 'href');
    if (/^mailto:/i.test(href)) mailto.push(decodeURIComponent(href.replace(/^mailto:/i, '').split('?')[0] ?? ''));
    if (/^tel:/i.test(href)) phones.push(decodeURIComponent(href.replace(/^tel:/i, '').split('?')[0] ?? ''));
  }
  return { mailto, phones };
}

/** @param {string[]} urls */
function socialLinks(urls) {
  const providers = {
    linkedin: /(^|\.)linkedin\.com$/i,
    instagram: /(^|\.)instagram\.com$/i,
    facebook: /(^|\.)facebook\.com$/i,
    x: /(^|\.)(x|twitter)\.com$/i,
    youtube: /(^|\.)youtube\.com$/i,
    github: /(^|\.)github\.com$/i,
    tiktok: /(^|\.)tiktok\.com$/i,
  };
  const output = {};
  for (const value of urls) {
    try {
      const url = new URL(value);
      for (const [provider, pattern] of Object.entries(providers)) {
        if (pattern.test(url.hostname) && !output[provider]) output[provider] = url.href;
      }
    } catch {
      // Ignore malformed social URLs.
    }
  }
  return output;
}

/**
 * @param {string} html
 * @param {string | URL} inputUrl
 */
export function extractPage(html, inputUrl) {
  const pageUrl = inputUrl instanceof URL ? inputUrl : new URL(inputUrl);
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
  const title = cleanText(decodeEntities(titleMatch.replace(/<[^>]+>/g, ' ')), 300);
  const siteName = metaContent(html, ['og:site_name', 'application-name']);
  const metaDescription = metaContent(html, ['description', 'og:description', 'twitter:description']);
  const text = htmlToText(html);
  const jsonLd = extractJsonLd(html);
  const organization = organizationData(jsonLd);
  const links = extractLinks(html, pageUrl);
  const direct = extractMailtoAndTel(html);
  const emails = extractEmails(`${text}\n${direct.mailto.join('\n')}`);
  const phones = unique([...direct.phones, ...organization.phones]).filter(Boolean).slice(0, 10);
  const allExternalUrls = unique([...links, ...organization.urls]);

  return {
    title,
    siteName,
    description: metaDescription || organization.description,
    organizationName: organization.name,
    text,
    links,
    emails,
    phones,
    locations: organization.locations,
    socials: socialLinks(allExternalUrls),
    evidence: {
      description: metaDescription
        ? { value: metaDescription, quote: metaDescription }
        : organization.description
          ? { value: organization.description, quote: organization.description }
          : null,
      emails: emails.map((email) => ({
        value: email.address,
        quote: snippetAround(`${text}\n${direct.mailto.join(' ')}`, email.address, 70),
      })),
    },
  };
}
