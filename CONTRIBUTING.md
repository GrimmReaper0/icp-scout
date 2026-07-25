# Contributing to ICP Scout

Thank you for making public-web company research more inspectable.

## The contribution standard

A good ICP Scout contribution is small enough to review, includes a fixture or test, and preserves the core promise: **a user should be able to see why a result exists**.

Particularly useful contributions include:

- technology signatures supported by stable page or header evidence;
- extraction improvements with real, anonymized HTML fixtures;
- crawler edge cases with a reproducible local test;
- search-provider adapters that return the common result shape;
- scoring changes with before-and-after examples;
- accessibility, keyboard, and small-screen dashboard improvements;
- documentation that removes a real setup failure.

Please do not submit guessed personal emails, CAPTCHA bypasses, authentication bypasses, stealth fingerprints, or features designed to ignore site-owner controls.

## Set up

```bash
git clone https://github.com/GrimmReaper0/icp-scout.git
cd icp-scout
npm run check
npm run demo
```

The project has no package dependencies. Node.js 20.11+ is required.

## Make a change

1. Open an issue for behavior changes or larger additions.
2. Keep the public API backward compatible when possible.
3. Add or update tests under `test/`.
4. Run `npm run check` and `npm run smoke`.
5. Update documentation and `CHANGELOG.md` when user-visible behavior changes.
6. Use a focused pull-request title, such as `feat(tech): detect BigCommerce storefronts`.

## Provider contract

Search providers expose:

```js
{
  name: 'provider-name',
  async search(query, { limit }) {
    return [{ url, title, snippet, source }];
  }
}
```

Provider code should validate configuration early, limit response size, return only HTTP(S) URLs, and include tests with an injected fetcher.

## Technology signatures

A signature belongs in `src/crawl/tech.mjs` when:

- it has at least one reasonably specific public HTML or HTTP-header pattern;
- it does not require executing site JavaScript;
- false positives are unlikely;
- the test records the exact signal that triggered it.

One broad brand word in visible copy is usually not enough.

## Commit and pull-request hygiene

- Never commit API keys, cookies, personal lead lists, or saved `.icpscout` runs.
- Do not add a dependency for functionality available clearly in the Node.js standard library.
- Explain the trade-off before adding any runtime dependency.
- Keep generated output out of commits unless it is a documented example fixture.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
