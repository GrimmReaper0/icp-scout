import assert from 'node:assert/strict';
import test from 'node:test';
import { assertSafeUrl, fetchText, isBlockedHostname, isBlockedIp } from '../src/crawl/fetch-safe.mjs';

test('private, loopback, link-local, and reserved destinations are blocked', () => {
  for (const ip of ['127.0.0.1', '10.0.0.5', '172.16.1.1', '192.168.1.1', '169.254.1.1', '198.51.100.4', '203.0.113.9', '::1', '[::1]', '::ffff:7f00:1', 'fc00::1', 'fe80::1', '2001:db8::1']) {
    assert.equal(isBlockedIp(ip), true, ip);
  }
  assert.equal(isBlockedIp('93.184.216.34'), false);
  assert.equal(isBlockedIp('2001:4860:4860::8888'), false);
  assert.equal(isBlockedHostname('metadata.google.internal'), true);
  assert.equal(isBlockedHostname('example.com'), false);
});

test('assertSafeUrl validates DNS results', async () => {
  const safe = await assertSafeUrl('https://example.test/path', {
    resolveDns: async () => ['93.184.216.34'],
  });
  assert.equal(safe.hostname, 'example.test');
  await assert.rejects(
    assertSafeUrl('https://internal.test/', { resolveDns: async () => ['10.0.0.7'] }),
    /private or reserved/i,
  );
});



test('assertSafeUrl accepts a public IPv6 literal without DNS lookup', async () => {
  const safe = await assertSafeUrl('https://[2001:4860:4860::8888]/');
  assert.equal(safe.hostname, '[2001:4860:4860::8888]');
  await assert.rejects(assertSafeUrl('http://[::ffff:127.0.0.1]/'), /private or reserved/i);
});

test('fetchText revalidates redirect targets to reduce SSRF risk', async () => {
  const fetchImpl = async () => new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/admin' } });
  await assert.rejects(
    fetchText('https://example.test/', {
      fetchImpl,
      resolveDns: async () => ['93.184.216.34'],
    }),
    /private or reserved/i,
  );
});

test('fetchText enforces a bounded response size', async () => {
  const fetchImpl = async () => new Response('x'.repeat(101), { status: 200, headers: { 'content-type': 'text/html' } });
  await assert.rejects(
    fetchText('https://example.test/', {
      fetchImpl,
      resolveDns: async () => ['93.184.216.34'],
      maxBytes: 100,
    }),
    /exceeds/i,
  );
});
