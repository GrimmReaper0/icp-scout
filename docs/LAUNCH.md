# Launch playbook

Useful code does not automatically become a visible open-source project. This playbook is designed to make ICP Scout easy to understand, easy to try, and easy to discuss without manufacturing attention.

## Positioning

Use one sentence consistently:

> ICP Scout is an open-source tool that finds companies matching a plain-language ICP and keeps the public source behind every result.

Avoid positioning it as “an AI SDR,” “Apollo killer,” or “fully automated sales.” Those claims invite the wrong comparison and obscure the differentiator: current first-party evidence with an inspectable score.

## The five-second GitHub test

Before launch, open the repository in an incognito window and verify that a new visitor can answer these immediately:

1. What does it do?
2. What is different about it?
3. Can I try it without credentials?
4. Is it maintained and safe enough to run?
5. What should I do next?

The hero, one-paragraph explanation, demo command, test badge, and dashboard preview are arranged to answer those questions in order.

## Repository setup checklist

- [ ] Run `npm run prepare:repo -- <username>`.
- [ ] Create a public GitHub repository named `icp-scout`.
- [ ] Use `Evidence-first company discovery from the public web` as the description.
- [ ] Set the website to the documentation or release page.
- [ ] Upload `assets/social-preview.png` as the social preview.
- [ ] Add topics: `lead-generation`, `prospecting`, `sales-intelligence`, `mcp`, `model-context-protocol`, `web-crawler`, `searxng`, `local-first`, `open-source`, `nodejs`.
- [ ] Enable Issues, Discussions, private vulnerability reporting, and automated security updates.
- [ ] Set `main` as the default branch and require CI for pull requests.
- [ ] Create the `v0.1.0` release from `CHANGELOG.md`.
- [ ] Confirm the one-command demo on a clean machine or GitHub Codespace.

## Seed real issues before announcing

A repository with no visible path for contributors feels closed. Open these as genuine scoped issues, not decoration:

1. `feat(tech): add BigCommerce detection with fixtures`
2. `feat(output): add newline-delimited JSON export`
3. `a11y: keyboard review of expandable evidence rows`
4. `provider: evaluate a Mojeek search adapter`
5. `docs: add three non-sales research examples`
6. `test: add fixtures for malformed JSON-LD graphs`

Label two or three as `good first issue`; leave the more architectural items unlabelled or mark them `needs design`.

## Record the launch demo

Keep the recording under 45 seconds:

1. Show an empty terminal in the repository.
2. Run `npm run demo`.
3. Pause on the ranked output.
4. Open one generated JSON result and highlight `scoreBreakdown` and `evidence`.
5. Run `npm run serve` and show the dashboard.
6. End on the sentence: `No API key. No hidden database. Every useful fact keeps its source.`

Use a large terminal font and crop out unrelated windows. The bundled offline demo makes the recording deterministic.

## Announcement copy

### Show HN

**Title**

```text
Show HN: ICP Scout – find companies that match an ICP and keep the evidence
```

**Body**

```text
I built ICP Scout because most prospecting workflows produce a spreadsheet row but make it hard to answer “why is this company here?”

You give it a plain-language ideal customer profile. It can search through self-hosted SearXNG or Brave, crawl a small set of public company pages, extract organization/contact/technology signals, and assign a deterministic score. Every useful field retains the source URL and a short excerpt.

The core has zero runtime dependencies and works as a CLI, local dashboard, JavaScript library, and MCP stdio server. It honors robots.txt by default, blocks private-network destinations, revalidates redirects, bounds downloads, and neutralizes formulas in CSV exports.

There is an offline demo that runs the real pipeline against four local fixture sites:

  git clone ...
  cd icp-scout
  npm run demo

I would especially value feedback on the scoring model, evidence shape, and which public company signals are worth adding without turning it into a people-data tool.
```

Stay in the thread. Answer technical questions directly, admit trade-offs, and convert repeated confusion into documentation or issues.

### X / Bluesky / Threads

```text
I got tired of lead tools returning a company row with no answer to “why did this match?”

So I built ICP Scout:

→ describe your ideal company
→ search + crawl public company pages
→ get a deterministic fit score
→ keep the source behind every fact

CLI, dashboard, JSON/CSV, and MCP.
Zero runtime dependencies.
Offline demo needs no key.

[demo clip]
[repository link]
```

### Relevant technical communities

Adapt the message to the community instead of cross-posting identical copy. Good angles include:

- self-hosting: SearXNG integration and local plain-file runs;
- MCP communities: an auditable real-world tool server with no framework dependency;
- Node.js: a useful CLI, crawler, dashboard, and protocol server built on the standard library;
- sales engineering and RevOps: transparent ICP qualification rather than a proprietary contact dump;
- web crawling: bounded static extraction, robots rules, and SSRF defenses.

Post only where project sharing is allowed. Lead with the technical lesson or problem, not a demand for stars.

## First 72 hours

### Before the first post

- Tag and publish the release.
- Run CI from a clean commit.
- Confirm all README images render on GitHub.
- Test clone → demo on Linux, macOS, and Windows if available.
- Prepare a two-line answer for “How is this different from Apollo?” using the FAQ.

### On launch day

- Publish one primary announcement first.
- Stay available to answer and patch.
- Log every setup failure in an issue or documentation commit.
- Pin the clearest demo, not the most promotional message.
- Thank people for specific feedback; do not ask every commenter to star.

### The next two days

- Ship one or two small fixes quickly.
- Publish a short technical write-up on a concrete challenge, such as redirect revalidation or deterministic scoring.
- Mark suitable issues as good first issues and mentor the first contributor.
- Add recurring questions to the FAQ.

## What to measure

Stars are a lagging signal, not proof of usefulness. Track:

- README visitor → demo execution, where observable through community feedback;
- clone → successful demo failures reported;
- unique contributors and issue quality;
- repeated requests for the same integration;
- releases downloaded or npm package runs;
- users returning with result examples;
- security or responsible-use concerns.

The highest-leverage early metric is whether a stranger can get a meaningful result without asking for setup help.

## What not to do

- Do not buy stars, trade stars, or use engagement rings.
- Do not invent customer logos, benchmarks, or usage numbers.
- Do not call static MX lookup “email verification.”
- Do not scrape communities to auto-promote the repository.
- Do not promise an Apollo replacement while omitting the database features Apollo sells.
- Do not let feature requests pull the project into spam delivery or guessed personal data.

## Sustainable follow-through

A spike can create visibility; maintenance creates trust. For the first month:

- publish a small release every one or two weeks;
- close or clarify stale issues visibly;
- write migration notes for output changes;
- keep the demo deterministic;
- protect the narrow product promise;
- turn high-quality community examples into anonymized fixtures—with permission.
