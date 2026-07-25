import assert from 'node:assert/strict';
import test from 'node:test';
import { BraveProvider } from '../src/providers/brave.mjs';
import { SearxngProvider } from '../src/providers/searxng.mjs';

function response(body) {
  return { ok: true, status: 200, text: JSON.stringify(body) };
}

test('SearxngProvider normalizes public search results', async () => {
  let requested;
  const provider = new SearxngProvider({
    baseUrl: 'http://localhost:8080',
    fetcher: async (url, options) => {
      requested = { url: String(url), options };
      return response({ results: [
        { url: 'https://acme.co/', title: ' Acme ', content: ' Public company ', engine: 'bing' },
        { url: 'javascript:alert(1)', title: 'Bad' },
      ] });
    },
  });
  const results = await provider.search('skincare brands', { limit: 5 });
  assert.equal(results.length, 1);
  assert.deepEqual(results[0], { url: 'https://acme.co/', title: 'Acme', snippet: 'Public company', source: 'bing' });
  assert.match(requested.url, /format=json/);
  assert.equal(requested.options.allowPrivate, true);
});

test('BraveProvider sends its key in a header and caps count', async () => {
  let requested;
  const provider = new BraveProvider({
    apiKey: 'test-key',
    fetcher: async (url, options) => {
      requested = { url: String(url), options };
      return response({ web: { results: [{ url: 'https://acme.co', title: 'Acme', description: 'A company' }] } });
    },
  });
  const results = await provider.search('acme', { limit: 50 });
  assert.equal(results.length, 1);
  assert.equal(requested.options.headers['x-subscription-token'], 'test-key');
  assert.match(requested.url, /count=20/);
});
