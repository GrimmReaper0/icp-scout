# Search providers

Search is optional. Use `scan` when you already have domains. Use a provider only when ICP Scout should discover candidate companies from a plain-language query.

## SearXNG

SearXNG is the default because it can be self-hosted and exposes a simple JSON response.

Start the repository configuration:

```bash
docker compose up -d searxng
```

Confirm JSON output:

```bash
curl "http://localhost:8080/search?q=shopify+skincare&format=json"
```

Then discover:

```bash
SEARXNG_URL=http://localhost:8080 \
node src/cli.mjs discover "independent Shopify skincare brands in Singapore"
```

The bundled SearXNG port binds to `127.0.0.1`. Do not expose an unprotected metasearch instance publicly without reviewing SearXNG's deployment guidance.

## Brave Search

Set a key for one command:

```bash
BRAVE_SEARCH_API_KEY=... \
node src/cli.mjs discover "open-source observability startups in Europe" --provider brave
```

ICP Scout sends the key in the provider's subscription header and does not persist it in run files.

## Writing an adapter

A provider has a name and one search method:

```js
export class ExampleProvider {
  constructor(options) {
    this.name = 'example';
    this.fetcher = options.fetcher;
  }

  async search(query, { limit = 20 } = {}) {
    // Fetch provider data and return only HTTP(S) results.
    return [
      {
        url: 'https://company.example/',
        title: 'Company',
        snippet: 'Public result excerpt',
        source: 'example'
      }
    ].slice(0, limit);
  }
}
```

Provider requirements:

- fail early when a required URL or credential is missing;
- bound response time and response size;
- return only HTTP(S) URLs;
- clean title and snippet text;
- support an injected fetcher so tests remain offline;
- never place secrets in errors or result objects.

Register the provider in `src/providers/index.mjs`, update the configuration schema and CLI help, then add an offline test.
