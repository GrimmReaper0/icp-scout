import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { startDashboard } from '../src/server/server.mjs';

test('dashboard serves a CSP-protected UI and health API', async () => {
  const runDirectory = await mkdtemp(join(tmpdir(), 'icp-scout-dashboard-'));
  const dashboard = await startDashboard({ host: '127.0.0.1', port: 0, runDirectory, quiet: true });
  try {
    const health = await fetch(`${dashboard.url}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true, version: '0.1.0' });

    const page = await fetch(dashboard.url);
    const html = await page.text();
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-security-policy'), /default-src 'self'/);
    assert.match(html, /ICP Scout/);
    assert.match(html, /Search the public web/);
  } finally {
    await dashboard.close();
  }
});
