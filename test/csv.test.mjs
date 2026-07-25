import assert from 'node:assert/strict';
import test from 'node:test';
import { leadsToCsv } from '../src/output/csv.mjs';

test('leadsToCsv escapes spreadsheet-sensitive and quoted values', () => {
  const csv = leadsToCsv([{
    company: '  =HYPERLINK("bad")',
    domain: 'acme.co',
    website: 'https://acme.co',
    score: 91,
    description: 'A "quoted", company',
    locations: ['Singapore'],
    emails: [{ address: 'hello@acme.co' }],
    phones: [],
    technologies: [{ name: 'Shopify' }],
    reasons: ['Strong fit'],
    evidence: [{ sourceUrl: 'https://acme.co/about' }],
  }]);
  assert.match(csv, /company,domain,website,score/);
  assert.match(csv, /'  =HYPERLINK/);
  assert.match(csv, /"A ""quoted"", company"/);
  assert.match(csv, /hello@acme.co/);
});
