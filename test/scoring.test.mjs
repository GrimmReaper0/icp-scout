import assert from 'node:assert/strict';
import test from 'node:test';
import { scoreLead } from '../src/scoring.mjs';

const lead = {
  company: 'Sunbird Botanics',
  domain: 'sunbird.co',
  description: 'Independent direct-to-consumer skincare brand in Singapore.',
  technologies: [{ name: 'Shopify' }],
  locations: ['Singapore'],
  emails: [{ address: 'hello@sunbird.co', mx: true }],
  phones: [],
  socials: {},
  evidence: Array.from({ length: 8 }, (_, index) => ({ field: 'signal', value: String(index) })),
};

test('scoreLead rewards fit and explains every dimension', () => {
  const result = scoreLead(lead, 'beauty skincare refillable serum', {
    description: 'independent skincare beauty brand Singapore using Shopify',
    include: ['direct-to-consumer', 'skincare'],
    mustHave: ['shopify'],
    exclude: ['agency'],
    locations: ['Singapore'],
    technologies: ['Shopify'],
  });
  assert.ok(result.score >= 85, `score was ${result.score}`);
  assert.ok(result.reasons.some((reason) => reason.startsWith('Required:')));
  assert.ok(result.breakdown.technology > 0);
});

test('scoreLead applies strong explicit exclusion penalties', () => {
  const result = scoreLead({ ...lead, company: 'Sunbird Agency' }, 'ecommerce agency consultancy', {
    description: 'shopify skincare Singapore',
    mustHave: ['shopify'],
    exclude: ['agency', 'consultancy'],
    locations: ['Singapore'],
    technologies: ['Shopify'],
  });
  assert.equal(result.breakdown.exclusions, -60);
  assert.ok(result.reasons.some((reason) => reason.includes('Excluded signal')));
});
