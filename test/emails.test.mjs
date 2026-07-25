import assert from 'node:assert/strict';
import test from 'node:test';
import { extractEmails, isLikelyEmail } from '../src/crawl/emails.mjs';

test('extractEmails finds normal and human-obfuscated public addresses', () => {
  const emails = extractEmails(`Talk to Hello@Acme.co or press [at] acme [dot] co. Ignore no-reply@acme.co and icon@2x.png.`);
  assert.deepEqual(emails.map((item) => item.address), ['hello@acme.co', 'press@acme.co']);
  assert.equal(emails[0].type, 'role');
});

test('isLikelyEmail rejects placeholders, files, and malformed addresses', () => {
  assert.equal(isLikelyEmail('jane@real-company.dev'), true);
  assert.equal(isLikelyEmail('person@example.com'), false);
  assert.equal(isLikelyEmail('asset@logo.svg'), false);
  assert.equal(isLikelyEmail('bad..local@company.com'), false);
});
