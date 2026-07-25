import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createStarterConfig, deriveIcp, normalizeConfig } from '../src/config.mjs';

test('normalizeConfig clamps unsafe ranges and normalizes lists', () => {
  const config = normalizeConfig({
    query: '  Shopify brands  ',
    include: 'beauty, skincare,beauty',
    minScore: 900,
    search: { limit: 'not-a-number' },
    crawl: { maxPages: 99, concurrency: 0, timeoutMs: 1, maxBytes: 'invalid' },
  });
  assert.equal(config.query, 'Shopify brands');
  assert.deepEqual(config.include, ['beauty', 'skincare']);
  assert.equal(config.minScore, 100);
  assert.equal(config.crawl.maxPages, 12);
  assert.equal(config.crawl.concurrency, 1);
  assert.equal(config.crawl.timeoutMs, 1000);
  assert.equal(config.search.limit, 20);
  assert.equal(config.crawl.maxBytes, 1_500_000);
  assert.deepEqual(deriveIcp(config).include, ['beauty', 'skincare']);
});

test('createStarterConfig writes a schema-linked usable config', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'icp-scout-config-'));
  const path = join(directory, 'icp.json');
  await createStarterConfig(path);
  const value = JSON.parse(await readFile(path, 'utf8'));
  const schema = JSON.parse(await readFile(join(directory, 'icp-scout.schema.json'), 'utf8'));
  assert.equal(value.$schema, './icp-scout.schema.json');
  assert.equal(schema.title, 'ICP Scout configuration');
  assert.equal(value.search.provider, 'searxng');
});
