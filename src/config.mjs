import { access, copyFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { IcpScoutError } from './errors.mjs';
import { clamp, isPlainObject, listValue, numberValue, readJson, tokenize } from './util.mjs';

export const DEFAULT_CONFIG = Object.freeze({
  name: 'Untitled ICP',
  query: '',
  include: [],
  mustHave: [],
  exclude: [],
  locations: [],
  technologies: [],
  minScore: 35,
  search: {
    provider: 'searxng',
    limit: 20,
    searxngUrl: '',
  },
  crawl: {
    maxPages: 4,
    concurrency: 3,
    timeoutMs: 12_000,
    maxBytes: 1_500_000,
    respectRobots: true,
    verifyMx: false,
    allowPrivate: false,
  },
  output: {
    directory: '.icpscout/runs',
    save: true,
  },
});

/** @param {unknown} raw */
export function normalizeConfig(raw = {}) {
  if (!isPlainObject(raw)) {
    throw new IcpScoutError('Configuration must be a JSON object.', { code: 'INVALID_CONFIG' });
  }

  const search = isPlainObject(raw.search) ? raw.search : {};
  const crawl = isPlainObject(raw.crawl) ? raw.crawl : {};
  const output = isPlainObject(raw.output) ? raw.output : {};

  const query = String(raw.query ?? DEFAULT_CONFIG.query).trim().slice(0, 1_000);
  const include = listValue(raw.include).slice(0, 100);
  const mustHave = listValue(raw.mustHave).slice(0, 50);
  const exclude = listValue(raw.exclude).slice(0, 100);
  const locations = listValue(raw.locations).slice(0, 50);
  const technologies = listValue(raw.technologies).slice(0, 50);

  return {
    name: String(raw.name ?? DEFAULT_CONFIG.name).trim().slice(0, 120),
    query,
    include,
    mustHave,
    exclude,
    locations,
    technologies,
    minScore: clamp(numberValue(raw.minScore, DEFAULT_CONFIG.minScore), 0, 100),
    search: {
      provider: String(search.provider ?? DEFAULT_CONFIG.search.provider).toLowerCase(),
      limit: clamp(numberValue(search.limit, DEFAULT_CONFIG.search.limit), 1, 100),
      searxngUrl: String(search.searxngUrl ?? process.env.SEARXNG_URL ?? '').replace(/\/$/, ''),
    },
    crawl: {
      maxPages: clamp(numberValue(crawl.maxPages, DEFAULT_CONFIG.crawl.maxPages), 1, 12),
      concurrency: clamp(numberValue(crawl.concurrency, DEFAULT_CONFIG.crawl.concurrency), 1, 12),
      timeoutMs: clamp(numberValue(crawl.timeoutMs, DEFAULT_CONFIG.crawl.timeoutMs), 1_000, 60_000),
      maxBytes: clamp(numberValue(crawl.maxBytes, DEFAULT_CONFIG.crawl.maxBytes), 100_000, 5_000_000),
      respectRobots: crawl.respectRobots !== false,
      verifyMx: crawl.verifyMx === true,
      allowPrivate: crawl.allowPrivate === true,
    },
    output: {
      directory: String(output.directory ?? DEFAULT_CONFIG.output.directory),
      save: output.save !== false,
    },
  };
}

/** @param {string | undefined} path */
export async function loadConfig(path) {
  if (!path) return normalizeConfig({});
  const absolute = resolve(path);
  try {
    return normalizeConfig(await readJson(absolute));
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new IcpScoutError(`Invalid JSON in ${path}: ${error.message}`, {
        code: 'INVALID_CONFIG_JSON',
      });
    }
    if (error instanceof IcpScoutError) throw error;
    throw new IcpScoutError(`Could not read configuration: ${path}`, {
      code: 'CONFIG_NOT_FOUND',
      hint: 'Run `icp-scout init` to create a starter configuration.',
      cause: error,
    });
  }
}

/**
 * @param {ReturnType<typeof normalizeConfig>} base
 * @param {Record<string, unknown>} overrides
 */
export function mergeConfig(base, overrides = {}) {
  return normalizeConfig({
    ...base,
    ...overrides,
    search: { ...base.search, ...(isPlainObject(overrides.search) ? overrides.search : {}) },
    crawl: { ...base.crawl, ...(isPlainObject(overrides.crawl) ? overrides.crawl : {}) },
    output: { ...base.output, ...(isPlainObject(overrides.output) ? overrides.output : {}) },
  });
}

/** @param {ReturnType<typeof normalizeConfig>} config */
export function deriveIcp(config) {
  const queryTerms = tokenize(config.query);
  return {
    name: config.name,
    description: config.query,
    include: config.include.length ? config.include : queryTerms,
    mustHave: config.mustHave,
    exclude: config.exclude,
    locations: config.locations,
    technologies: config.technologies,
    minScore: config.minScore,
  };
}

/** @param {string} [path] */
export async function createStarterConfig(path = 'icp-scout.config.json') {
  const absolute = resolve(path);
  try {
    await access(absolute);
    throw new IcpScoutError(`${path} already exists.`, { code: 'CONFIG_EXISTS' });
  } catch (error) {
    if (error instanceof IcpScoutError) throw error;
  }

  const starter = {
    $schema: './icp-scout.schema.json',
    name: 'Shopify skincare brands in Singapore',
    query: 'independent skincare and beauty brands based in Singapore using Shopify',
    include: ['skincare', 'beauty', 'direct-to-consumer'],
    mustHave: ['shopify'],
    exclude: ['agency', 'marketplace', 'directory'],
    locations: ['Singapore'],
    technologies: ['Shopify'],
    minScore: 45,
    search: {
      provider: 'searxng',
      limit: 25,
      searxngUrl: 'http://localhost:8080',
    },
    crawl: {
      maxPages: 4,
      concurrency: 3,
      timeoutMs: 12000,
      maxBytes: 1500000,
      respectRobots: true,
      verifyMx: false,
      allowPrivate: false,
    },
    output: {
      directory: '.icpscout/runs',
      save: true,
    },
  };
  await writeFile(absolute, `${JSON.stringify(starter, null, 2)}\n`, 'utf8');

  const schemaTarget = join(dirname(absolute), 'icp-scout.schema.json');
  try {
    await access(schemaTarget);
  } catch {
    await copyFile(new URL('../icp-scout.schema.json', import.meta.url), schemaTarget);
  }
  return absolute;
}
