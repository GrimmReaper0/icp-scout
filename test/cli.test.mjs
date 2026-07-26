import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import test from 'node:test';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const cwd = new URL('..', import.meta.url);

test('CLI exposes help and a machine-readable offline demo', async () => {
  const help = await execFileAsync(process.execPath, ['src/cli.mjs', 'help'], { cwd });
  assert.match(help.stdout, /discover <ICP query>/);
  assert.match(help.stdout, /mcp/);

  const demo = await execFileAsync(process.execPath, ['src/cli.mjs', 'demo', '--no-save', '--json', '--quiet'], { cwd });
  const run = JSON.parse(demo.stdout);
  assert.equal(run.stats.scanned, 4);
  assert.equal(run.leads[0].company, 'Sunbird Botanics');
  assert.equal(demo.stderr, '');

  const ndjson = await execFileAsync(process.execPath, ['src/cli.mjs', 'demo', '--no-save', '--format', 'ndjson', '--quiet'], { cwd });
  const leads = ndjson.stdout.trim().split('\n').map((line) => JSON.parse(line));
  assert.equal(leads.length, 4);
  assert.equal(leads[0].company, 'Sunbird Botanics');
  assert.equal(ndjson.stderr, '');
});
