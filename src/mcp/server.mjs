import readline from 'node:readline';
import { deriveIcp, normalizeConfig } from '../config.mjs';
import { errorDetails } from '../errors.mjs';
import { listRuns, readRun } from '../output/files.mjs';
import { discoverLeads, scanWebsites } from '../pipeline.mjs';
import { createProvider } from '../providers/index.mjs';
import { listValue } from '../util.mjs';

const PROTOCOL_VERSION = '2025-11-25';
const LEGACY_VERSIONS = new Set(['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']);

const TOOLS = [
  {
    name: 'discover_leads',
    title: 'Discover ICP-matched companies',
    description: 'Search the public web, crawl company sites, and return ranked leads with source evidence.',
    inputSchema: {
      type: 'object',
      required: ['query'],
      properties: {
        query: { type: 'string', description: 'Plain-language ideal customer profile.' },
        provider: { type: 'string', enum: ['searxng', 'brave'], default: 'searxng' },
        limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
        min_score: { type: 'number', minimum: 0, maximum: 100, default: 35 },
        include: { type: 'array', items: { type: 'string' } },
        must_have: { type: 'array', items: { type: 'string' } },
        exclude: { type: 'array', items: { type: 'string' } },
        locations: { type: 'array', items: { type: 'string' } },
        technologies: { type: 'array', items: { type: 'string' } },
        max_pages: { type: 'integer', minimum: 1, maximum: 12, default: 4 },
        verify_mx: { type: 'boolean', default: false },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true, destructiveHint: false, idempotentHint: false },
  },
  {
    name: 'scan_websites',
    title: 'Score a website list against an ICP',
    description: 'Crawl supplied public websites and score each company against source-backed ICP criteria.',
    inputSchema: {
      type: 'object',
      required: ['urls', 'query'],
      properties: {
        urls: { type: 'array', minItems: 1, maxItems: 100, items: { type: 'string' } },
        query: { type: 'string' },
        min_score: { type: 'number', minimum: 0, maximum: 100, default: 35 },
        include: { type: 'array', items: { type: 'string' } },
        must_have: { type: 'array', items: { type: 'string' } },
        exclude: { type: 'array', items: { type: 'string' } },
        locations: { type: 'array', items: { type: 'string' } },
        technologies: { type: 'array', items: { type: 'string' } },
        max_pages: { type: 'integer', minimum: 1, maximum: 12, default: 4 },
        verify_mx: { type: 'boolean', default: false },
        allow_private: { type: 'boolean', default: false },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true, destructiveHint: false, idempotentHint: false },
  },
  {
    name: 'list_runs',
    title: 'List saved scout runs',
    description: 'List locally saved ICP Scout runs.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false, idempotentHint: true },
  },
  {
    name: 'get_run',
    title: 'Read a saved scout run',
    description: 'Read one locally saved ICP Scout run by id.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: { id: { type: 'string' } },
    },
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false, idempotentHint: true },
  },
];

/** @param {unknown} id @param {unknown} result */
function respond(id, result) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, result })}\n`);
}

/** @param {unknown} id @param {number} code @param {string} message @param {unknown} [data] */
function respondError(id, code, message, data) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, error: { code, message, ...(data ? { data } : {}) } })}\n`);
}

/** @param {Record<string, any>} args */
function configFromArgs(args) {
  return normalizeConfig({
    query: args.query ?? '',
    include: listValue(args.include),
    mustHave: listValue(args.must_have),
    exclude: listValue(args.exclude),
    locations: listValue(args.locations),
    technologies: listValue(args.technologies),
    minScore: args.min_score ?? 35,
    search: {
      provider: args.provider ?? 'searxng',
      limit: args.limit ?? 20,
      searxngUrl: process.env.SEARXNG_URL ?? 'http://localhost:8080',
    },
    crawl: {
      maxPages: args.max_pages ?? 4,
      concurrency: 3,
      timeoutMs: 12_000,
      respectRobots: true,
      verifyMx: args.verify_mx === true,
      allowPrivate: args.allow_private === true,
    },
  });
}

/** @param {Record<string, any>} run */
function toolRunResult(run) {
  const compact = {
    id: run.id,
    query: run.query,
    stats: run.stats,
    savedTo: run.savedTo,
    leads: run.leads.map((lead) => ({
      company: lead.company,
      domain: lead.domain,
      website: lead.website,
      score: lead.score,
      description: lead.description,
      locations: lead.locations,
      emails: lead.emails,
      technologies: lead.technologies,
      reasons: lead.reasons,
      evidence: lead.evidence.slice(0, 20),
    })),
    errors: run.errors,
  };
  return {
    content: [{ type: 'text', text: JSON.stringify(compact, null, 2) }],
    structuredContent: compact,
  };
}

/** @param {string} name @param {Record<string, any>} args @param {string} runDirectory */
async function callTool(name, args, runDirectory) {
  if (name === 'discover_leads') {
    const config = configFromArgs(args);
    const provider = createProvider(config.search.provider, {
      searxngUrl: config.search.searxngUrl,
      braveApiKey: process.env.BRAVE_SEARCH_API_KEY,
      timeoutMs: config.crawl.timeoutMs,
    });
    return toolRunResult(await discoverLeads({
      query: config.query,
      provider,
      limit: config.search.limit,
      icp: deriveIcp(config),
      crawl: config.crawl,
      minScore: config.minScore,
      output: { save: true, directory: runDirectory },
    }));
  }
  if (name === 'scan_websites') {
    const config = configFromArgs(args);
    return toolRunResult(await scanWebsites({
      urls: Array.isArray(args.urls) ? args.urls.map(String) : [],
      query: config.query,
      icp: deriveIcp(config),
      crawl: config.crawl,
      minScore: config.minScore,
      output: { save: true, directory: runDirectory },
    }));
  }
  if (name === 'list_runs') {
    const runs = await listRuns(runDirectory);
    return { content: [{ type: 'text', text: JSON.stringify(runs, null, 2) }], structuredContent: { runs } };
  }
  if (name === 'get_run') return toolRunResult(await readRun(String(args.id ?? ''), runDirectory));
  throw new Error(`Unknown tool: ${name}`);
}

/** @param {{ runDirectory?: string }} [options] */
export async function runMcpServer(options = {}) {
  const runDirectory = options.runDirectory ?? '.icpscout/runs';
  const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity, terminal: false });
  for await (const line of input) {
    if (!line.trim()) continue;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      respondError(null, -32700, 'Parse error');
      continue;
    }
    const id = message.id;
    const method = message.method;
    if (!method) continue;
    try {
      if (method === 'initialize') {
        const requested = String(message.params?.protocolVersion ?? PROTOCOL_VERSION);
        const protocolVersion = LEGACY_VERSIONS.has(requested) ? requested : PROTOCOL_VERSION;
        respond(id, {
          protocolVersion,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'icp-scout', version: '0.1.0' },
          instructions: 'Use discover_leads for new public-web research and scan_websites for a known domain list. Every returned fact includes source evidence.',
        });
      } else if (method === 'ping') {
        respond(id, {});
      } else if (method === 'tools/list') {
        respond(id, { tools: TOOLS });
      } else if (method === 'tools/call') {
        const name = String(message.params?.name ?? '');
        const args = message.params?.arguments && typeof message.params.arguments === 'object' ? message.params.arguments : {};
        try {
          respond(id, await callTool(name, args, runDirectory));
        } catch (error) {
          const details = errorDetails(error);
          respond(id, {
            content: [{ type: 'text', text: `${details.message}${details.hint ? `\nHint: ${details.hint}` : ''}` }],
            isError: true,
          });
        }
      } else if (String(method).startsWith('notifications/')) {
        // Notifications intentionally receive no JSON-RPC response.
      } else {
        respondError(id, -32601, `Method not found: ${method}`);
      }
    } catch (error) {
      const details = errorDetails(error);
      respondError(id, -32603, details.message, details);
    }
  }
}
