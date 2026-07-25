import { crawlSite } from './crawl/crawler.mjs';
import { IcpScoutError, errorDetails } from './errors.mjs';
import { rerankWithOpenAiCompatible } from './llm/rerank.mjs';
import { createRunId, saveRun } from './output/files.mjs';
import { scoreLead } from './scoring.mjs';
import { cleanText, ensureHttpUrl, mapLimit, unique } from './util.mjs';

const AGGREGATOR_DOMAINS = new Set([
  'capterra.com', 'crunchbase.com', 'facebook.com', 'g2.com', 'glassdoor.com', 'instagram.com',
  'linkedin.com', 'medium.com', 'reddit.com', 'twitter.com', 'wikipedia.org', 'x.com', 'yelp.com',
  'youtube.com',
]);

/** @param {string} hostname */
function normalizedHostname(hostname) {
  return hostname.toLowerCase().replace(/^www\./, '');
}

/** @param {string} hostname */
function isAggregator(hostname) {
  const normalized = normalizedHostname(hostname);
  return [...AGGREGATOR_DOMAINS].some((domain) => normalized === domain || normalized.endsWith(`.${domain}`));
}

/** @param {{ url: string, title?: string, snippet?: string, source?: string }[]} results */
function normalizeSearchResults(results) {
  const seen = new Set();
  const output = [];
  for (const result of results) {
    try {
      const url = new URL(result.url);
      const hostname = normalizedHostname(url.hostname);
      if (isAggregator(hostname) || seen.has(hostname)) continue;
      seen.add(hostname);
      output.push({
        url: url.href,
        title: cleanText(result.title, 300),
        snippet: cleanText(result.snippet, 1_000),
        source: cleanText(result.source, 80),
      });
    } catch {
      // Ignore malformed provider results.
    }
  }
  return output;
}

/**
 * @param {{
 *   targets: { url: string, title?: string, snippet?: string, source?: string }[],
 *   query: string,
 *   provider: string,
 *   icp: Record<string, any>,
 *   crawl: Record<string, any>,
 *   minScore?: number,
 *   output?: { save?: boolean, directory?: string },
 *   llm?: { model?: string, baseUrl?: string, apiKey?: string },
 *   onProgress?: (event: Record<string, any>) => void,
 * }} input
 */
async function runTargets(input) {
  const startedAt = Date.now();
  const errors = [];
  const onProgress = input.onProgress ?? (() => {});
  onProgress({ type: 'crawl:start', count: input.targets.length });

  const results = await mapLimit(input.targets, input.crawl.concurrency ?? 3, async (target, index) => {
    onProgress({ type: 'site:start', index: index + 1, total: input.targets.length, url: target.url });
    try {
      const crawled = await crawlSite(target.url, {
        maxPages: input.crawl.maxPages,
        timeoutMs: input.crawl.timeoutMs,
        maxBytes: input.crawl.maxBytes,
        respectRobots: input.crawl.respectRobots,
        verifyMx: input.crawl.verifyMx,
        allowPrivate: input.crawl.allowPrivate,
      });
      if (target.snippet) {
        crawled.lead.evidence.push({
          field: 'search_snippet',
          value: target.snippet,
          sourceUrl: target.url,
          quote: target.snippet,
        });
      }
      const scored = scoreLead(crawled.lead, `${target.snippet ?? ''}\n${crawled.documentText}`, input.icp);
      const lead = {
        ...crawled.lead,
        score: scored.score,
        scoreBreakdown: scored.breakdown,
        reasons: scored.reasons,
      };
      onProgress({ type: 'site:done', index: index + 1, total: input.targets.length, url: target.url, score: lead.score });
      return lead;
    } catch (error) {
      const details = errorDetails(error);
      errors.push({ url: target.url, ...details });
      onProgress({ type: 'site:error', index: index + 1, total: input.targets.length, url: target.url, error: details.message });
      return null;
    }
  });

  let scoredLeads = results.filter(Boolean).sort((a, b) => b.score - a.score || a.company.localeCompare(b.company));
  if (input.llm?.model) {
    onProgress({ type: 'rerank:start', count: scoredLeads.length });
    scoredLeads = await rerankWithOpenAiCompatible(scoredLeads, input.icp, input.llm);
    scoredLeads.sort((a, b) => b.score - a.score || a.company.localeCompare(b.company));
    onProgress({ type: 'rerank:done', count: scoredLeads.length });
  }

  const minimum = Number(input.minScore ?? input.icp.minScore ?? 0);
  const qualified = scoredLeads.filter((lead) => lead.score >= minimum);
  const run = {
    schemaVersion: 1,
    id: createRunId(input.query || input.targets.map((target) => target.url).join(',')),
    createdAt: new Date().toISOString(),
    query: input.query,
    provider: input.provider,
    icp: input.icp,
    options: {
      crawl: input.crawl,
      minScore: minimum,
      llmModel: input.llm?.model ?? null,
    },
    stats: {
      discovered: input.targets.length,
      scanned: scoredLeads.length,
      qualified: qualified.length,
      filteredOut: scoredLeads.length - qualified.length,
      errors: errors.length,
      durationMs: Date.now() - startedAt,
    },
    leads: qualified,
    allScores: scoredLeads.map((lead) => ({ company: lead.company, domain: lead.domain, score: lead.score })),
    errors,
  };

  if (input.output?.save !== false) {
    run.savedTo = await saveRun(run, input.output?.directory ?? '.icpscout/runs');
  }
  onProgress({ type: 'complete', run });
  return run;
}

/**
 * @param {{
 *   query: string,
 *   provider: { name: string, search: (query: string, options?: { limit?: number }) => Promise<any[]> },
 *   limit?: number,
 *   icp: Record<string, any>,
 *   crawl: Record<string, any>,
 *   minScore?: number,
 *   output?: { save?: boolean, directory?: string },
 *   llm?: { model?: string, baseUrl?: string, apiKey?: string },
 *   onProgress?: (event: Record<string, any>) => void,
 * }} input
 */
export async function discoverLeads(input) {
  const query = input.query.trim();
  if (!query) throw new Error('A discovery query is required.');
  input.onProgress?.({ type: 'search:start', query, provider: input.provider.name });
  const raw = await input.provider.search(query, { limit: Math.min(100, (input.limit ?? 20) * 2) });
  const targets = normalizeSearchResults(raw).slice(0, input.limit ?? 20);
  input.onProgress?.({ type: 'search:done', count: targets.length });
  return runTargets({ ...input, query, provider: input.provider.name, targets });
}

/**
 * @param {{
 *   urls: string[],
 *   query?: string,
 *   icp: Record<string, any>,
 *   crawl: Record<string, any>,
 *   minScore?: number,
 *   output?: { save?: boolean, directory?: string },
 *   llm?: { model?: string, baseUrl?: string, apiKey?: string },
 *   onProgress?: (event: Record<string, any>) => void,
 * }} input
 */
export async function scanWebsites(input) {
  const supplied = Array.isArray(input.urls)
    ? input.urls.map((value) => String(value).trim()).filter(Boolean)
    : [];
  if (!supplied.length) {
    throw new IcpScoutError('Provide at least one website URL to scan.', {
      code: 'NO_URLS',
    });
  }
  const urls = unique(supplied.map(ensureHttpUrl));
  const targets = urls.map((url) => ({ url, title: '', snippet: '', source: 'direct' }));
  return runTargets({ ...input, query: input.query ?? '', provider: 'direct', targets });
}
