# Changelog

All notable changes to ICP Scout are documented here. The project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- BigCommerce storefront detection signatures with fixture coverage

### Planned

- Pluggable extraction signatures
- Saved ICP profiles in the dashboard
- Additional self-hosted search adapters
- Evidence-diffing between repeat runs

## [0.1.0] - 2026-07-25

### Added

- Zero-runtime-dependency Node.js CLI and public JavaScript API
- Evidence-first company crawling and structured extraction
- Deterministic, explainable ICP scoring with explicit exclusion penalties
- SearXNG and Brave Search provider adapters
- Public email extraction and optional MX-domain checks
- Technology, location, social, phone, metadata, and JSON-LD signals
- JSON and spreadsheet-safe CSV exports
- Local dashboard with strict Content Security Policy
- MCP stdio server with four tools and protocol-version negotiation
- Offline four-site demo that exercises the real pipeline
- SSRF defenses, redirect revalidation, robots.txt handling, and bounded responses
- Twenty-eight unit, integration, protocol, CLI, and server tests
