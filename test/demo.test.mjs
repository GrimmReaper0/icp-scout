import assert from 'node:assert/strict';
import test from 'node:test';
import { runDemo } from '../src/demo/run.mjs';

test('offline demo exercises real crawling, extraction, ranking, and evidence', async () => {
  const events = [];
  const run = await runDemo({ save: false, onProgress: (event) => events.push(event.type) });
  assert.equal(run.provider, 'direct');
  assert.equal(run.stats.scanned, 4);
  assert.equal(run.stats.errors, 0);
  assert.equal(run.leads[0].company, 'Sunbird Botanics');
  assert.ok(run.leads[0].score >= 85);
  assert.ok(run.leads[0].emails.some((email) => email.address === 'hello@sunbirdbotanics.co'));
  assert.ok(run.leads[0].technologies.some((technology) => technology.name === 'Shopify'));
  assert.ok(run.leads[0].evidence.every((item) => item.sourceUrl.startsWith('https://')));
  assert.ok(events.includes('complete'));
});

test('scanWebsites rejects an empty target list', async () => {
  const { scanWebsites } = await import('../src/pipeline.mjs');
  await assert.rejects(scanWebsites({ urls: [], icp: {}, crawl: {}, output: { save: false } }), /at least one website/i);
});
