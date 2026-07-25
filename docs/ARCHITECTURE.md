# Architecture

ICP Scout is a small pipeline with explicit trust boundaries. It favors plain data, dependency injection at network edges, and source provenance over framework abstractions.

## System map

```mermaid
flowchart TD
    subgraph Inputs
      Q[Plain-language ICP]
      U[Known URLs]
      C[JSON config]
    end

    subgraph Discovery
      SX[SearXNG adapter]
      BR[Brave adapter]
      NR[Normalize and deduplicate]
    end

    subgraph Crawl boundary
      SAFE[Protocol + DNS + IP validation]
      ROB[robots.txt policy]
      FETCH[Bounded manual-redirect fetch]
      QUEUE[Relevant-page queue]
    end

    subgraph Evidence
      HTML[HTML metadata and text]
      LD[Schema.org JSON-LD]
      CONTACT[Public email, phone, social]
      TECH[Technology signatures]
    end

    subgraph Qualification
      SCORE[Deterministic weighted score]
      LLM[Optional compatible reranker]
    end

    subgraph Interfaces
      CLI[CLI]
      WEB[Local dashboard]
      MCP[MCP stdio]
      LIB[JavaScript API]
      FILES[JSON and safe CSV]
    end

    Q --> SX
    Q --> BR
    U --> NR
    C --> Q
    SX --> NR
    BR --> NR
    NR --> SAFE
    SAFE --> ROB
    ROB --> FETCH
    FETCH --> QUEUE
    QUEUE --> HTML
    HTML --> LD
    HTML --> CONTACT
    HTML --> TECH
    LD --> SCORE
    CONTACT --> SCORE
    TECH --> SCORE
    SCORE --> LLM
    LLM --> CLI
    SCORE --> CLI
    SCORE --> WEB
    SCORE --> MCP
    SCORE --> LIB
    SCORE --> FILES
```

## Core modules

| Module | Responsibility |
|---|---|
| `src/providers/` | Convert a search provider response into `{ url, title, snippet, source }`. |
| `src/crawl/fetch-safe.mjs` | Validate URL schemes, DNS answers, destination IPs, redirects, time, and response size. |
| `src/crawl/robots.mjs` | Parse applicable robots groups and expose `isAllowed(path)`. |
| `src/crawl/crawler.mjs` | Select a bounded set of same-origin, relevant public pages and aggregate findings. |
| `src/crawl/html.mjs` | Convert static HTML and JSON-LD into structured page facts. |
| `src/crawl/emails.mjs` | Extract public business emails and optionally check domain MX records. |
| `src/crawl/tech.mjs` | Detect technologies from stable HTML and header signatures. |
| `src/scoring.mjs` | Produce a deterministic fit score, breakdown, matches, missing criteria, and reasons. |
| `src/pipeline.mjs` | Orchestrate discovery or direct scans, concurrency, errors, ranking, filtering, and saving. |
| `src/server/` | Serve a local browser interface and JSON API with a restrictive CSP. |
| `src/mcp/server.mjs` | Expose the pipeline as newline-delimited JSON-RPC over stdio. |
| `src/output/` | Render terminal output and persist JSON or spreadsheet-safe CSV. |

## Data flow

1. **Input normalization.** A config is clamped to documented limits. Lists are deduplicated. Plain-language queries become fallback include terms when no explicit include list exists.
2. **Candidate discovery.** A provider returns ordinary search results. Social networks, directories, and common aggregators are removed. Domains are deduplicated.
3. **Network validation.** Each URL must be HTTP(S), contain no embedded credentials, resolve successfully, and avoid blocked destination ranges unless the operator explicitly enables private scans.
4. **Robots policy.** The crawler requests `/robots.txt`, selects the most specific applicable user-agent group, honors allow/disallow rules, and uses crawl delay when present.
5. **Bounded crawl.** The crawler follows a small same-origin queue, prioritizing About, Company, Team, Customers, Locations, and Contact pages. Binary and low-value paths are skipped.
6. **Extraction.** Every page is parsed without executing JavaScript. Metadata, visible text, JSON-LD, mailto links, public emails, phone numbers, location claims, social links, and technology signatures are collected.
7. **Scoring.** Active scoring dimensions are normalized to 100. Explicit exclusions subtract 30 points each, capped at 60. Missing required signals are recorded rather than hidden.
8. **Output.** Qualified leads retain reasons, score components, evidence excerpts, source URLs, scanned pages, warnings, and timestamps.

## Trust boundaries

### Untrusted URL input

URLs may originate from search results, users, a browser request, or an MCP client. The fetch layer therefore owns destination validation. Callers should not fetch around it.

### Untrusted HTML

HTML is treated as text. ICP Scout does not run page JavaScript, inject page HTML into its dashboard, or accept remote styles. Extracted text is JSON encoded or escaped by the output layer.

### Untrusted spreadsheet cells

Any CSV cell beginning with a character commonly interpreted as a formula is prefixed with an apostrophe before CSV escaping.

### MCP stdout

MCP stdio requires stdout to contain protocol messages only. Operational messages and progress must not be added to stdout in `src/mcp/server.mjs`.

## Why zero runtime dependencies

This is not a blanket rule that dependencies are bad. It is a product constraint that makes a security-sensitive crawler easier to audit and a CLI easier to try. Node.js already provides HTTP, DNS, streams, URL parsing, files, crypto, subprocesses, test primitives, and web-compatible fetch APIs.

A future dependency should solve a substantial, measured problem and come with a documented maintenance and supply-chain trade-off.

## Extension points

- Add a provider class under `src/providers/` and register it in `src/providers/index.mjs`.
- Add a specific technology signature and fixture in `src/crawl/tech.mjs`.
- Add a new extractor field to `extractPage`, then propagate evidence through `crawlSite`.
- Add a scoring dimension only when the signal can be shown and the weighting can be explained.
- Add an interface by consuming the public exports in `src/index.mjs`; do not duplicate the pipeline.
