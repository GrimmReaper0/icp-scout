import assert from 'node:assert/strict';
import test from 'node:test';
import { detectTechnologies } from '../src/crawl/tech.mjs';

test('detectTechnologies identifies evidence-backed web stack signals', () => {
  const technologies = detectTechnologies(
    '<script src="https://cdn.shopify.com/theme.js"></script><script src="https://static.klaviyo.com/onsite.js"></script>',
    { 'cf-ray': 'abc123', 'x-powered-by': 'Next.js' },
  );
  const names = technologies.map((item) => item.name);
  assert.ok(names.includes('Shopify'));
  assert.ok(names.includes('Klaviyo'));
  assert.ok(names.includes('Cloudflare'));
  assert.ok(names.includes('Next.js'));
  assert.ok(technologies.every((item) => item.evidence.length > 0));
});

test('detectTechnologies identifies BigCommerce storefront signals', () => {
  const html = `
    <script>window.BCData = { csrf_token: "x" };</script>
    <link href="https://cdn11.bigcommerce.com/s-abc123/stencil/style.css" rel="stylesheet">
  `;
  const technologies = detectTechnologies(html);
  const bigcommerce = technologies.find((item) => item.name === 'BigCommerce');
  assert.ok(bigcommerce, 'expected BigCommerce detection');
  assert.equal(bigcommerce.confidence, 'high');
  assert.match(bigcommerce.evidence, /bigcommerce|BCData/i);
});
