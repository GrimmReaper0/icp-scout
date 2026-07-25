# Frequently asked questions

## Is this an Apollo replacement?

It replaces a different part of the workflow. ICP Scout discovers and qualifies companies from current public first-party evidence. It does not ship a proprietary people-and-contact database, enrichment marketplace, sequencer, or sales CRM.

## Is it free?

The project is MIT licensed. Direct URL scanning and the offline demo need no paid service. Discovery requires either your own SearXNG instance or a supported search API. Infrastructure and provider costs remain yours.

## Does it verify emails?

It extracts addresses already published on public pages. Optional MX checks only determine whether the domain advertises mail exchange records. They do not prove that a mailbox exists, accepts messages, belongs to a person, or has consented to outreach.

## Why does a company with a missing required signal still appear?

`mustHave` contributes a high-weight scoring dimension and missing signals are reported. Qualification is controlled by `minScore`, allowing evidence to remain inspectable instead of silently deleting borderline companies. Use a higher threshold or explicit post-filter when a criterion is absolute.

## Why did a site fail to scan?

Common causes are robots rules, DNS failure, private or reserved destinations, non-HTML content, request timeout, response-size limits, HTTP errors, or a JavaScript-only site with little useful server-rendered content. Check the run's `errors` and per-lead `warnings`.

## Does it execute JavaScript?

No. Static HTML and JSON-LD make the core faster, safer, and dependency-free. Browser rendering may become an optional adapter later, but it will not be the default crawler.

## Can I scan localhost?

Use `--allow-private` only for systems you control. Private-network targets are blocked by default because URLs can enter through the dashboard and MCP tools.

## Where are runs stored?

By default, `.icpscout/runs` under the current working directory. Each run is one JSON file. Change the directory in config or with the relevant interface option.

## Why not use an LLM for all scoring?

Deterministic scoring is fast, cheap, reproducible, and inspectable. An optional OpenAI-compatible reranker exists for teams that want a model judgment on top, but it is not required.
