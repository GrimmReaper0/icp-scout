import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createRunId, exportRun, listRuns, readRun, saveRun } from '../src/output/files.mjs';

function sampleRun(id = 'sample-run') {
  return {
    id,
    createdAt: '2026-07-25T00:00:00.000Z',
    query: 'shopify skincare',
    provider: 'direct',
    stats: { qualified: 1 },
    leads: [{ company: 'Acme', domain: 'acme.co', website: 'https://acme.co', score: 90 }],
  };
}

test('run persistence is atomic, listable, readable, and exportable', async () => {
  const root = await mkdtemp(join(tmpdir(), 'icp-scout-runs-'));
  const run = sampleRun();
  const saved = await saveRun(run, root);
  assert.equal(JSON.parse(await readFile(saved, 'utf8')).id, 'sample-run');
  assert.deepEqual((await listRuns(root)).map((item) => item.id), ['sample-run']);
  assert.equal((await readRun('sample-run', root)).query, 'shopify skincare');

  const jsonPath = await exportRun(run, join(root, 'exports', 'run.json'));
  const csvPath = await exportRun(run, join(root, 'exports', 'run.csv'));
  assert.equal(JSON.parse(await readFile(jsonPath, 'utf8')).id, 'sample-run');
  assert.match(await readFile(csvPath, 'utf8'), /Acme,acme\.co/);

  const ndjsonPath = await exportRun(run, join(root, 'exports', 'run.ndjson'));
  const ndjsonLines = (await readFile(ndjsonPath, 'utf8')).trim().split('\n');
  assert.equal(ndjsonLines.length, 1);
  assert.equal(JSON.parse(ndjsonLines[0]).company, 'Acme');
});

test('readRun rejects path traversal', async () => {
  await assert.rejects(readRun('../secrets', '/tmp'), /Invalid run id/);
});

test('createRunId avoids collisions for simultaneous equivalent runs', () => {
  assert.notEqual(createRunId('same query'), createRunId('same query'));
});


