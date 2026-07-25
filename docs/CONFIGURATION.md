# Configuration reference

ICP Scout accepts JSON configuration files and equivalent CLI options. Generate a starter file with:

```bash
node src/cli.mjs init
```

Use it with:

```bash
node src/cli.mjs discover --config icp-scout.config.json
node src/cli.mjs scan --file domains.txt --config icp-scout.config.json
```

## Complete example

```json
{
  "$schema": "./icp-scout.schema.json",
  "name": "Shopify skincare brands in Singapore",
  "query": "independent skincare and beauty brands based in Singapore using Shopify",
  "include": ["skincare", "beauty", "direct-to-consumer"],
  "mustHave": ["shopify"],
  "exclude": ["agency", "marketplace", "directory"],
  "locations": ["Singapore"],
  "technologies": ["Shopify"],
  "minScore": 45,
  "search": {
    "provider": "searxng",
    "limit": 25,
    "searxngUrl": "http://localhost:8080"
  },
  "crawl": {
    "maxPages": 4,
    "concurrency": 3,
    "timeoutMs": 12000,
    "maxBytes": 1500000,
    "respectRobots": true,
    "verifyMx": false,
    "allowPrivate": false
  },
  "output": {
    "directory": ".icpscout/runs",
    "save": true
  }
}
```

## ICP fields

### `name`

Human-readable label stored with the run. Maximum 120 characters.

### `query`

The discovery query sent to the configured search provider and used as the scoring description. When `include` is empty, meaningful query tokens become preferred signals.

### `include`

Signals that improve fit but are not mandatory. Examples: `direct-to-consumer`, `refillable`, `B2B`, `open source`.

### `mustHave`

Signals the ideal company should contain. Missing items are reported in reasons. The default scorer does not automatically discard a company for a missing item; use `minScore` to define qualification strictness.

### `exclude`

Explicit negative signals. Each matched term subtracts 30 points, capped at 60. Examples: `agency`, `directory`, `marketplace`, `consultancy`.

### `locations`

Desired public location claims. Location matching uses extracted structured addresses and location text.

### `technologies`

Desired detected technology names, such as `Shopify`, `HubSpot`, or `Next.js`.

### `minScore`

Inclusive qualification threshold from 0 to 100. All scanned companies remain summarized in `allScores`; full lead objects below the threshold are omitted from `leads`.

## Search fields

### `search.provider`

- `searxng` — self-hosted and default
- `brave` — hosted API using `BRAVE_SEARCH_API_KEY`

### `search.limit`

Candidate domains retained after normalization and aggregator filtering. Range: 1–100.

### `search.searxngUrl`

SearXNG base URL. It can also be supplied through `SEARXNG_URL` or `--searxng-url`.

## Crawl fields

### `crawl.maxPages`

Maximum readable pages per company. Range: 1–12. Four is a useful default because company identity, About, and Contact evidence usually appears early.

### `crawl.concurrency`

Number of company websites processed concurrently. Range: 1–12. Requests within one site remain sequential and honor crawl delay.

### `crawl.timeoutMs`

Per-request timeout. Range: 1,000–60,000 milliseconds.

### `crawl.maxBytes`

Maximum response body per page. Range: 100,000–5,000,000 bytes. Streaming is stopped when the limit is exceeded, even when the server omits `Content-Length`.

### `crawl.respectRobots`

Defaults to `true`. Keep this enabled for public-web discovery.

### `crawl.verifyMx`

Checks whether the domain of each extracted email publishes MX records. This can identify obviously non-mail domains. It does not prove that a mailbox exists, accepts mail, or belongs to the right person.

### `crawl.allowPrivate`

Defaults to `false`. Enabling this allows localhost and private-network targets. Use it only for systems you control. The offline demo enables it temporarily for its local fixture sites.

## Output fields

### `output.directory`

Directory for saved JSON runs. Default: `.icpscout/runs`.

### `output.save`

Set to `false` for ephemeral execution. CLI equivalent: `--no-save`.

## Environment variables

| Variable | Purpose |
|---|---|
| `SEARXNG_URL` | Default SearXNG base URL. |
| `BRAVE_SEARCH_API_KEY` | Brave Search API credential. |
| `LLM_BASE_URL` | Optional OpenAI-compatible API base URL. |
| `LLM_API_KEY` | Optional compatible API credential. |
| `ICP_SCOUT_HOST` | Dashboard bind host; default `127.0.0.1`. |
| `ICP_SCOUT_PORT` | Dashboard port; default `7331`. |
| `NO_COLOR` | Disable terminal color output. |

Do not commit `.env` files or saved lead runs. Both are ignored by the supplied `.gitignore`.
