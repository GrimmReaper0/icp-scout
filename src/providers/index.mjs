import { IcpScoutError } from '../errors.mjs';
import { BraveProvider } from './brave.mjs';
import { SearxngProvider } from './searxng.mjs';

/**
 * @param {string} name
 * @param {{ searxngUrl?: string, braveApiKey?: string, timeoutMs?: number }} [options]
 */
export function createProvider(name, options = {}) {
  const normalized = name.toLowerCase();
  if (normalized === 'searxng' || normalized === 'searx') {
    return new SearxngProvider({
      baseUrl: options.searxngUrl ?? process.env.SEARXNG_URL ?? '',
      timeoutMs: options.timeoutMs,
    });
  }
  if (normalized === 'brave') {
    return new BraveProvider({
      apiKey: options.braveApiKey ?? process.env.BRAVE_SEARCH_API_KEY ?? '',
      timeoutMs: options.timeoutMs,
    });
  }
  throw new IcpScoutError(`Unknown search provider: ${name}`, {
    code: 'UNKNOWN_PROVIDER',
    hint: 'Supported providers: searxng, brave.',
  });
}

export { BraveProvider, SearxngProvider };
