# Roadmap

The roadmap is organized around one promise: **make company discovery more verifiable without turning the project into an opaque data platform.**

## 0.2 — Better evidence

- [ ] Evidence deduplication by normalized claim and canonical source
- [ ] Confidence levels for location and organization-name extraction
- [ ] More Schema.org organization and product fields
- [ ] Configurable evidence requirements per ICP
- [ ] Run-to-run evidence diffs
- [ ] HTML fixture corpus for difficult real-world pages

## 0.3 — Better discovery

- [ ] Additional self-hosted search adapters
- [ ] Query expansion that remains visible in run metadata
- [ ] Candidate allow and block lists
- [ ] Domain-country hints and language selection
- [ ] Search-result cache with explicit expiry

## 0.4 — Better workflows

- [ ] Saved ICP profiles in the dashboard
- [ ] Compare two runs
- [ ] Evidence review and manual accept/reject state
- [ ] Webhook and NDJSON output
- [ ] Import from CSV with column mapping
- [ ] Optional SQLite adapter while retaining plain-file mode

## 1.0 criteria

- Stable run and lead schemas with migration documentation
- Stable JavaScript API and provider contract
- Browser accessibility review
- Documented performance envelope and crawl budget model
- Security review of all user-controlled network and file paths
- At least two maintained discovery providers
- Reproducible release process and signed provenance

## Explicit non-goals

These are not planned:

- guessed or pattern-generated personal emails;
- mailbox probing disguised as verification;
- bulk sending or sequence automation;
- CAPTCHA or authentication bypass;
- stealth browser fingerprinting;
- a closed, proprietary lead database inside the open-source project.

## Choosing issues

Issues labeled `good first issue` should be independently testable in under a few files. Issues labeled `needs evidence` require a fixture or measurement before implementation. Security-sensitive changes should begin with a design discussion.
