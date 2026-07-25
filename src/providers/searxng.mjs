import { IcpScoutError } from '../errors.mjs';
import { clamp, cleanText } from '../util.mjs';
import { fetchText } from '../crawl/fetch-safe.mjs';

export class SearxngProvider {
  /** @param {{ baseUrl: string, timeoutMs?: number, fetcher?: typeof fetchText }} options */
  constructor(options) {
    if (!options.baseUrl) {
      throw new IcpScoutError('SearXNG URL is missing.', {
        code: 'MISSING_SEARXNG_URL',
        hint: 'Run `docker compose up -d searxng` or set SEARXNG_URL.',
      });
    }
    this.name = 'searxng';
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.fetcher = options.fetcher ?? fetchText;
  }

  /** @param {string} query @param {{ limit?: number }} [options] */
  async search(query, options = {}) {
    const limit = clamp(Math.floor(options.limit ?? 20), 1, 100);
    const url = new URL('/search', this.baseUrl);
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'json');
    url.searchParams.set('categories', 'general');
    url.searchParams.set('language', 'auto');
    url.searchParams.set('safesearch', '1');

    const response = await this.fetcher(url, {
      allowPrivate: true,
      timeoutMs: this.timeoutMs,
      maxBytes: 3_000_000,
      headers: { accept: 'application/json' },
    });
    if (!response.ok) {
      throw new IcpScoutError(`SearXNG returned HTTP ${response.status}.`, {
        code: 'SEARCH_PROVIDER_ERROR',
        hint: 'Confirm JSON output is enabled in your SearXNG settings.',
      });
    }

    let data;
    try {
      data = JSON.parse(response.text);
    } catch (error) {
      throw new IcpScoutError('SearXNG did not return valid JSON.', {
        code: 'SEARCH_PROVIDER_ERROR',
        cause: error,
      });
    }

    return (Array.isArray(data.results) ? data.results : [])
      .flatMap((result) => {
        if (!result || typeof result !== 'object') return [];
        const item = /** @type {Record<string, unknown>} */ (result);
        const url = String(item.url ?? '');
        if (!/^https?:\/\//i.test(url)) return [];
        return [{
          url,
          title: cleanText(item.title, 300),
          snippet: cleanText(item.content, 1_000),
          source: cleanText(item.engine ?? 'searxng', 80),
        }];
      })
      .slice(0, limit);
  }
}
