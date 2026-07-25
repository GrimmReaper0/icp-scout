import { IcpScoutError, errorMessage } from '../errors.mjs';
import { cleanText, clamp, sleep, unique } from '../util.mjs';
import { detectTechnologies } from './tech.mjs';
import { extractPage } from './html.mjs';
import { verifyEmailMx } from './emails.mjs';
import { fetchText } from './fetch-safe.mjs';
import { getRobotsPolicy } from './robots.mjs';

const RELEVANT_PATH = /\b(about|company|contact|customers|locations|our-story|story|team|who-we-are)\b/i;
const LOW_VALUE_PATH = /\b(account|blog|cart|checkout|cookie|faq|legal|login|privacy|search|shop|signin|signup|terms)\b/i;
const FILE_PATH = /\.(?:avi|css|csv|docx?|gif|ico|jpe?g|js|json|mp3|mp4|pdf|png|svg|webp|xlsx?|xml|zip)(?:$|\?)/i;

/** @param {string} title @param {string} domain */
function companyNameFromTitle(title, domain) {
  const first = title.split(/\s+[|–—•]\s+|\s+-\s+/)[0]?.trim() ?? '';
  if (first && first.length <= 100 && !/^(home|welcome)$/i.test(first)) return first;
  const label = domain.split('.')[0] ?? domain;
  return label
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/** @param {string} hostname */
function publicDomain(hostname) {
  return hostname.toLowerCase().replace(/^www\./, '');
}

/** @param {string} href @param {URL} site */
function linkPriority(href, site) {
  try {
    const url = new URL(href);
    if (url.origin !== site.origin || FILE_PATH.test(url.pathname)) return -100;
    if (url.pathname === '/' || url.href === site.href) return -50;
    if (LOW_VALUE_PATH.test(url.pathname)) return -20;
    if (RELEVANT_PATH.test(url.pathname)) return 100 - url.pathname.split('/').length;
    return 10 - url.pathname.split('/').length;
  } catch {
    return -100;
  }
}

/**
 * Crawl a public company website and produce source-backed facts.
 * @param {string} inputUrl
 * @param {{
 *   maxPages?: number,
 *   timeoutMs?: number,
 *   maxBytes?: number,
 *   respectRobots?: boolean,
 *   verifyMx?: boolean,
 *   allowPrivate?: boolean,
 *   fetcher?: typeof fetchText,
 *   robotsLoader?: typeof getRobotsPolicy,
 *   onPage?: (event: { url: string, index: number, total: number }) => void,
 * }} [options]
 */
export async function crawlSite(inputUrl, options = {}) {
  const maxPages = clamp(Math.floor(options.maxPages ?? 4), 1, 12);
  const fetcher = options.fetcher ?? fetchText;
  const robotsLoader = options.robotsLoader ?? getRobotsPolicy;
  let startUrl;
  try {
    startUrl = new URL(inputUrl);
  } catch {
    throw new IcpScoutError(`Invalid website URL: ${inputUrl}`, { code: 'INVALID_URL' });
  }

  const fetchOptions = {
    allowPrivate: options.allowPrivate ?? false,
    timeoutMs: options.timeoutMs ?? 12_000,
    maxBytes: options.maxBytes ?? 1_500_000,
  };
  const robots = options.respectRobots === false
    ? { isAllowed: () => true, crawlDelay: null, rules: [] }
    : await robotsLoader(startUrl, fetchOptions);

  if (!robots.isAllowed(`${startUrl.pathname}${startUrl.search}`)) {
    throw new IcpScoutError(`robots.txt does not allow crawling ${startUrl.href}`, {
      code: 'ROBOTS_DISALLOWED',
    });
  }

  const queue = [startUrl.href];
  const seen = new Set();
  const pages = [];
  const warnings = [];
  /** @type {Map<string, { address: string, type: string, mx: boolean | null }>} */
  const emails = new Map();
  const phones = new Set();
  const locations = new Set();
  const technologies = new Map();
  /** @type {Record<string, string>} */
  const socials = {};
  const evidence = [];
  let canonicalSite = startUrl;
  let lastRequestAt = 0;

  while (queue.length && pages.length < maxPages) {
    const requestedUrl = queue.shift();
    if (!requestedUrl || seen.has(requestedUrl)) continue;
    seen.add(requestedUrl);
    const parsedRequested = new URL(requestedUrl);
    if (!robots.isAllowed(`${parsedRequested.pathname}${parsedRequested.search}`)) continue;

    const robotsDelayMs = robots.crawlDelay === null ? 150 : clamp(robots.crawlDelay * 1_000, 0, 30_000);
    const elapsed = Date.now() - lastRequestAt;
    if (lastRequestAt && elapsed < robotsDelayMs) await sleep(robotsDelayMs - elapsed);

    options.onPage?.({ url: requestedUrl, index: pages.length + 1, total: maxPages });
    let response;
    try {
      lastRequestAt = Date.now();
      response = await fetcher(requestedUrl, fetchOptions);
    } catch (error) {
      if (!pages.length) throw error;
      warnings.push({ url: requestedUrl, message: errorMessage(error) });
      continue;
    }
    if (!response.ok) {
      const message = `HTTP ${response.status}`;
      if (!pages.length) {
        throw new IcpScoutError(`Could not fetch ${requestedUrl}: ${message}`, {
          code: 'HTTP_ERROR',
        });
      }
      warnings.push({ url: requestedUrl, message });
      continue;
    }

    const contentType = response.headers['content-type'] ?? '';
    if (contentType && !/(text\/html|application\/xhtml\+xml|text\/plain)/i.test(contentType)) {
      warnings.push({ url: requestedUrl, message: `Skipped content type ${contentType}` });
      continue;
    }

    const finalUrl = new URL(response.url);
    if (!pages.length) canonicalSite = finalUrl;
    if (finalUrl.origin !== canonicalSite.origin) {
      warnings.push({ url: finalUrl.href, message: 'Skipped cross-origin redirect target.' });
      continue;
    }

    const page = extractPage(response.text, finalUrl);
    const pageTech = detectTechnologies(response.text, response.headers);
    pages.push({
      url: finalUrl.href,
      title: page.title,
      description: page.description,
      text: page.text,
      parsed: page,
      bytes: response.bytes,
    });

    for (const email of page.emails) {
      emails.set(email.address, email);
      const item = page.evidence.emails.find((entry) => entry.value === email.address);
      evidence.push({
        field: 'email',
        value: email.address,
        sourceUrl: finalUrl.href,
        quote: item?.quote ?? email.address,
      });
    }
    for (const phone of page.phones) phones.add(phone);
    for (const location of page.locations) {
      locations.add(location);
      evidence.push({ field: 'location', value: location, sourceUrl: finalUrl.href, quote: location });
    }
    for (const [provider, url] of Object.entries(page.socials)) {
      if (!socials[provider]) socials[provider] = url;
    }
    for (const technology of pageTech) {
      if (!technology) continue;
      technologies.set(technology.name, technology);
      evidence.push({
        field: 'technology',
        value: technology.name,
        sourceUrl: finalUrl.href,
        quote: technology.evidence,
      });
    }
    if (page.evidence.description) {
      evidence.push({
        field: 'description',
        value: page.evidence.description.value,
        sourceUrl: finalUrl.href,
        quote: page.evidence.description.quote,
      });
    }

    const candidates = page.links
      .map((href) => ({ href, priority: linkPriority(href, canonicalSite) }))
      .filter((candidate) => candidate.priority > 0 && !seen.has(candidate.href))
      .sort((a, b) => b.priority - a.priority)
      .map((candidate) => candidate.href);
    for (const candidate of candidates) {
      if (!queue.includes(candidate)) queue.push(candidate);
    }
  }

  if (!pages.length) {
    throw new IcpScoutError(`No readable HTML pages found at ${inputUrl}`, {
      code: 'NO_READABLE_PAGES',
    });
  }

  const homepage = pages[0];
  const homepageData = homepage.parsed;
  let finalEmails = [...emails.values()];
  if (options.verifyMx && finalEmails.length) finalEmails = await verifyEmailMx(finalEmails);

  const domain = publicDomain(canonicalSite.hostname);
  const company =
    homepageData.organizationName ||
    homepageData.siteName ||
    companyNameFromTitle(homepage.title, domain);
  const description =
    homepageData.description ||
    pages.find((page) => page.description)?.description ||
    cleanText(homepage.text, 320);
  evidence.unshift({
    field: 'company',
    value: company,
    sourceUrl: homepage.url,
    quote: homepage.title || company,
  });

  return {
    lead: {
      company,
      domain,
      website: canonicalSite.origin,
      description,
      locations: [...locations],
      emails: finalEmails,
      phones: [...phones],
      socials,
      technologies: [...technologies.values()],
      score: 0,
      scoreBreakdown: {},
      reasons: [],
      evidence: evidence
        .filter((item, index, all) =>
          index === all.findIndex((candidate) =>
            candidate.field === item.field && candidate.value === item.value && candidate.sourceUrl === item.sourceUrl,
          ),
        )
        .slice(0, 60),
      pagesScanned: pages.map((page) => ({ url: page.url, title: page.title, bytes: page.bytes })),
      warnings,
      lastChecked: new Date().toISOString(),
    },
    documentText: cleanText(pages.map((page) => `${page.title}\n${page.description}\n${page.text}`).join('\n'), 160_000),
  };
}
