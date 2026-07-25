import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRobots } from '../src/crawl/robots.mjs';

test('parseRobots uses the most specific matching user-agent group', () => {
  const policy = parseRobots(`
User-agent: *
Disallow: /private

User-agent: icpscout
Disallow: /research
Allow: /research/public
Crawl-delay: 2
`);
  assert.equal(policy.isAllowed('/private'), true);
  assert.equal(policy.isAllowed('/research/notes'), false);
  assert.equal(policy.isAllowed('/research/public/report'), true);
  assert.equal(policy.crawlDelay, 2);
});

test('allow wins ties and wildcard patterns are supported', () => {
  const policy = parseRobots('User-agent: *\nDisallow: /files/*\nAllow: /files/public$\n');
  assert.equal(policy.isAllowed('/files/secret'), false);
  assert.equal(policy.isAllowed('/files/public'), true);
  assert.equal(policy.isAllowed('/files/public/more'), false);
});
