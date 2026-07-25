import { scanWebsites } from 'icp-scout';

const run = await scanWebsites({
  urls: ['https://example.com'],
  query: 'independent B2B software companies',
  icp: {
    description: 'independent B2B software companies',
    include: ['software', 'B2B'],
    exclude: ['agency', 'directory'],
    minScore: 35,
  },
  crawl: {
    maxPages: 3,
    concurrency: 2,
    timeoutMs: 12_000,
    maxBytes: 1_500_000,
    respectRobots: true,
    verifyMx: false,
    allowPrivate: false,
  },
  minScore: 35,
  output: { save: false },
});

console.log(JSON.stringify(run.leads, null, 2));
