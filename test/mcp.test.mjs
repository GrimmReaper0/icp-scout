import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import test from 'node:test';

function runMcp(messages) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['src/cli.mjs', 'mcp'], {
      cwd: new URL('..', import.meta.url),
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.once('error', reject);
    child.once('close', (code) => {
      if (code !== 0) reject(new Error(`MCP exited ${code}: ${stderr}`));
      else resolve(stdout.trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line)));
    });
    for (const message of messages) child.stdin.write(`${JSON.stringify(message)}\n`);
    child.stdin.end();
  });
}

test('MCP server negotiates protocol and exposes typed tools on stdout only', async () => {
  const replies = await runMcp([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    { jsonrpc: '2.0', id: 3, method: 'ping', params: {} },
  ]);
  assert.equal(replies.length, 3);
  assert.equal(replies[0].result.protocolVersion, '2025-11-25');
  assert.equal(replies[0].result.serverInfo.name, 'icp-scout');
  const names = replies[1].result.tools.map((tool) => tool.name);
  assert.deepEqual(names, ['discover_leads', 'scan_websites', 'list_runs', 'get_run']);
  assert.deepEqual(replies[2].result, {});
});
