# Agent instructions

This repository is a zero-runtime-dependency Node.js project.

## Before changing code

1. Read `README.md`, `docs/ARCHITECTURE.md`, and `docs/RESPONSIBLE_USE.md`.
2. Preserve evidence provenance in every new extractor or score.
3. Preserve private-network blocking and redirect revalidation.
4. Do not add CAPTCHA bypass, stealth crawling, guessed personal emails, or authentication bypasses.

## Validation

Run:

```bash
npm run check
npm run smoke
```

New behavior requires a deterministic test under `test/`. Tests may use local HTTP servers; they must not require public internet access or paid credentials.

## Style

- ESM `.mjs`, Node.js 20.11+
- Standard-library APIs first
- JSDoc on exported and security-sensitive functions
- Explicit errors with stable codes for user-correctable failures
- Plain JSON-serializable public output
- No logging to stdout from the MCP server except JSON-RPC messages
