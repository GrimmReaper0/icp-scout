# Security policy

## Supported versions

Security fixes are applied to the latest released minor version.

| Version | Supported |
|---|---|
| 0.1.x | Yes |
| Older | No |

## Reporting a vulnerability

Please do not open a public issue for a vulnerability that could expose local files, private-network services, credentials, or other users' data.

Use GitHub's private vulnerability reporting for this repository. Include:

- affected version and command or API route;
- a minimal reproduction;
- expected and observed behavior;
- realistic impact;
- any suggested fix or regression test.

You should receive an acknowledgement within five business days. Timelines for a fix depend on severity and reproducibility.

## Security model

ICP Scout accepts untrusted URLs in its CLI, dashboard, and MCP interfaces. Its default safeguards include DNS validation, private and reserved network blocking, redirect revalidation, bounded responses, strict protocols, limited pages, robots.txt handling, output encoding, a restrictive dashboard CSP, and local-only dashboard binding.

`--allow-private` intentionally relaxes network protections for systems you control. Do not expose a dashboard configured with private-network access to untrusted users.
