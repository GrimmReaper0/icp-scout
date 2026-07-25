import { IcpScoutError } from '../errors.mjs';
import { clamp, cleanText } from '../util.mjs';
import { fetchText } from '../crawl/fetch-safe.mjs';

export class BraveProvider {
  /** @param {{ apiKey: string, timeoutMs?: number, fetcher?: typeof fetchText }} options */
  constructor(options) {
    if (!options.apiKey) {
      throw new IcpScoutError('Brave Search API key is missing.', {
        code: 'MISSING_BRAVE_API_KEY',
        hint: 'Set BRAVE_SEARCH_API_KEY or use the self-hosted SearXNG provider.',
      });
    }
    this.name = 'brave';
    this.apiKey = options.apiKey;
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.fetcher = options.fetcher ?? fetchText;
  }

  /** @param {string} query @param {{ limit?: number }} [options] */
  async search(query, options = {}) {
    const limit = clamp(Math.floor(options.limit ?? 20), 1, 20);
    const url = new URL('https://api.search.brave.com/res/v1/web/search');
    url.searchParams.set('q', query);
    url.searchParams.set('count', String(limit));
    url.searchParams.set('safesearch', 'moderate');
    url.searchParams.set('text_decorations', 'false');

    const response = await this.fetcher(url, {
      timeoutMs: this.timeoutMs,
      maxBytes: 3_000_000,
      headers: {
        accept: 'application/json',
        'x-subscription-token': this.apiKey,
      },
    });
    if (!response.ok) {
      throw new IcpScoutError(`Brave Search returned HTTP ${response.status}.`, {
        code: 'SEARCH_PROVIDER_ERROR',
      });
    }

    let data;
    try {
      data = JSON.parse(response.text);
    } catch (error) {
      throw new IcpScoutError('Brave Search did not return valid JSON.', {
        code: 'SEARCH_PROVIDER_ERROR',
        cause: error,
      });
    }
    const results = data.web?.results;
    return (Array.isArray(results) ? results : [])
      .flatMap((result) => {
        if (!result || typeof result !== 'object') return [];
        const item = /** @type {Record<string, unknown>} */ (result);
        const url = String(item.url ?? '');
        if (!/^https?:\/\//i.test(url)) return [];
        return [{
          url,
          title: cleanText(item.title, 300),
          snippet: cleanText(item.description, 1_000),
          source: 'brave',
        }];
      })
      .slice(0, limit);
  }
}
