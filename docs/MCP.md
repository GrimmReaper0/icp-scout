# MCP server

ICP Scout includes a Model Context Protocol server over stdio. It lets an MCP-compatible client discover companies, score known websites, and inspect saved local runs.

## Start manually

```bash
node src/cli.mjs mcp
```

The process reads one JSON-RPC message per line from stdin and writes protocol messages only to stdout.

## Client configuration

Use an absolute path.

```json
{
  "mcpServers": {
    "icp-scout": {
      "command": "node",
      "args": [
        "/absolute/path/to/icp-scout/src/cli.mjs",
        "mcp"
      ],
      "env": {
        "SEARXNG_URL": "http://localhost:8080"
      }
    }
  }
}
```

For Brave discovery, replace the environment block with `BRAVE_SEARCH_API_KEY`. Direct `scan_websites` calls need neither provider.

## Tools

### `discover_leads`

Search the public web and return qualified companies.

```json
{
  "query": "independent Shopify skincare brands in Singapore",
  "provider": "searxng",
  "limit": 20,
  "min_score": 45,
  "include": ["skincare", "direct-to-consumer"],
  "must_have": ["shopify"],
  "exclude": ["agency", "directory", "marketplace"],
  "locations": ["Singapore"],
  "technologies": ["Shopify"],
  "max_pages": 4,
  "verify_mx": false
}
```

### `scan_websites`

Score known websites without a search provider.

```json
{
  "urls": ["https://one.example", "https://two.example"],
  "query": "B2B payroll software for European companies",
  "must_have": ["payroll"],
  "locations": ["Europe"],
  "min_score": 40,
  "max_pages": 4
}
```

`allow_private` exists for local systems you control and defaults to `false`.

### `list_runs`

No arguments. Returns run IDs, query, date, provider, and lead count from the local run directory.

### `get_run`

```json
{ "id": "2026-07-25T..." }
```

## Result shape

Tool calls return both text content and structured content where supported. A lead includes:

- company, domain, website, and description;
- fit score and concise reasons;
- locations, public emails, and technologies;
- source-backed evidence;
- run statistics and non-fatal errors.

## Protocol behavior

The server currently negotiates protocol versions `2025-11-25`, `2025-06-18`, `2025-03-26`, and `2024-11-05`. Unknown requested versions fall back to the current supported version. It implements:

- `initialize`
- `notifications/initialized`
- `ping`
- `tools/list`
- `tools/call`

Unknown methods return JSON-RPC `-32601`. Tool execution errors are returned as MCP tool errors so the client can inspect the message without losing the session.

## Security notes

An MCP client can cause network requests and local run-file writes through these tools. Review tool calls, keep private-network access disabled for untrusted prompts, and do not expose credentials in prompts or saved configurations.
