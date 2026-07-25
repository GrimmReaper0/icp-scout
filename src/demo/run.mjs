import { saveRun } from '../output/files.mjs';
import { scanWebsites } from '../pipeline.mjs';
import { startDemoSites } from './sites.mjs';

export const DEMO_QUERY = 'independent skincare and beauty brands based in Singapore using Shopify';

export const DEMO_ICP = {
  name: 'Shopify skincare brands in Singapore',
  description: DEMO_QUERY,
  include: ['skincare', 'beauty', 'direct-to-consumer'],
  mustHave: ['shopify'],
  exclude: ['agency', 'marketplace', 'directory'],
  locations: ['Singapore'],
  technologies: ['Shopify'],
  minScore: 35,
};

/** @param {{ save?: boolean, directory?: string, onProgress?: (event: Record<string, any>) => void }} [options] */
export async function runDemo(options = {}) {
  const demo = await startDemoSites();
  try {
    const run = await scanWebsites({
      urls: demo.sites.map((site) => site.url),
      query: DEMO_QUERY,
      icp: DEMO_ICP,
      minScore: 0,
      crawl: {
        maxPages: 3,
        concurrency: 4,
        timeoutMs: 5_000,
        maxBytes: 500_000,
        respectRobots: true,
        verifyMx: false,
        allowPrivate: true,
      },
      output: { save: false },
      onProgress: options.onProgress,
    });

    const domainByOrigin = new Map(demo.sites.map((site) => [new URL(site.url).origin, site.domain]));
    for (const lead of run.leads) {
      const demoDomain = domainByOrigin.get(lead.website);
      if (!demoDomain) continue;
      const localOrigin = lead.website;
      lead.domain = demoDomain;
      lead.website = `https://${demoDomain}`;
      lead.pagesScanned = lead.pagesScanned.map((page) => ({
        ...page,
        url: page.url.replace(localOrigin, `https://${demoDomain}`),
      }));
      lead.evidence = lead.evidence.map((item) => ({
        ...item,
        sourceUrl: item.sourceUrl.replace(localOrigin, `https://${demoDomain}`),
      }));
    }
    run.allScores = run.leads.map((lead) => ({ company: lead.company, domain: lead.domain, score: lead.score }));
    run.id = `demo-${run.id}`;
    if (options.save !== false) {
      run.savedTo = await saveRun(run, options.directory ?? '.icpscout/runs');
    }
    return run;
  } finally {
    await demo.close();
  }
}
