import assert from 'node:assert/strict';
import test from 'node:test';
import { extractJsonLd, extractPage, htmlToText } from '../src/crawl/html.mjs';

const html = `<!doctype html><html><head>
<title>Acme Botanics | Gentle skincare</title>
<meta property="og:site_name" content="Acme Botanics">
<meta name="description" content="Independent skincare made in Singapore.">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Acme Botanics","address":{"@type":"PostalAddress","addressLocality":"Singapore","addressCountry":"SG"},"sameAs":["https://instagram.com/acmebotanics"],"telephone":"+65 6000 0000"}</script>
<style>.hidden{display:none}</style></head><body>
<nav><a href="/about">About</a><a href="mailto:hello@acme.co">Email</a></nav>
<h1>Evidence-led beauty</h1><script>window.secret='ignore me'</script></body></html>`;

test('extractPage returns structured organization facts and evidence', () => {
  const page = extractPage(html, 'https://acme.co/');
  assert.equal(page.title, 'Acme Botanics | Gentle skincare');
  assert.equal(page.organizationName, 'Acme Botanics');
  assert.equal(page.description, 'Independent skincare made in Singapore.');
  assert.ok(page.links.includes('https://acme.co/about'));
  assert.deepEqual(page.emails.map((item) => item.address), ['hello@acme.co']);
  assert.ok(page.locations.some((value) => value.includes('Singapore')));
  assert.equal(page.socials.instagram, 'https://instagram.com/acmebotanics');
  assert.equal(page.phones[0], '+65 6000 0000');
});

test('htmlToText removes scripts and decodes entities', () => {
  const text = htmlToText('<p>One &amp; two</p><script>bad()</script><style>bad{}</style>');
  assert.equal(text, 'One & two');
});

test('extractJsonLd tolerates malformed records', () => {
  const records = extractJsonLd(`<script type="application/ld+json">{"name":"Good"}</script><script type="application/ld+json">{bad}</script>`);
  assert.equal(records.length, 1);
  assert.equal(records[0].name, 'Good');
});
