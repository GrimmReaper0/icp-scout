import assert from 'node:assert/strict';
import test from 'node:test';
import { leadsToNdJson } from '../src/output/ndjson.mjs';

test('leadsToNdJson writes one JSON object per line', () => {
  const ndjson = leadsToNdJson([
    { company: 'Acme', domain: 'acme.co', score: 90 },
    { company: 'Beta', domain: 'beta.co', score: 75 },
  ]);
  const lines = ndjson.trim().split('\n');
  assert.equal(lines.length, 2);
  assert.deepEqual(JSON.parse(lines[0]), { company: 'Acme', domain: 'acme.co', score: 90 });
  assert.deepEqual(JSON.parse(lines[1]), { company: 'Beta', domain: 'beta.co', score: 75 });
});

test('leadsToNdJson handles empty leads', () => {
  assert.equal(leadsToNdJson([]), '');
});

test('leadsToNdJson escapes newlines inside values', () => {
  const ndjson = leadsToNdJson([{ company: 'A\nB', score: 50 }]);
  const parsed = JSON.parse(ndjson.trim());
  assert.equal(parsed.company, 'A\nB');
});
