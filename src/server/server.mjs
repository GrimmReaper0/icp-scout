import { randomBytes } from 'node:crypto';
import http from 'node:http';
import { deriveIcp, mergeConfig, normalizeConfig } from '../config.mjs';
import { errorDetails } from '../errors.mjs';
import { listRuns, readRun } from '../output/files.mjs';
import { discoverLeads, scanWebsites } from '../pipeline.mjs';
import { createProvider } from '../providers/index.mjs';
import { listValue } from '../util.mjs';
import { dashboardHtml } from './dashboard.mjs';

/** @param {http.ServerResponse} response @param {number} status @param {unknown} body */
function json(response, status, body) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  response.end(`${JSON.stringify(body)}\n`);
}

/** @param {http.IncomingMessage} request */
async function readBody(request) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > 1_000_000) throw new Error('Request body is too large.');
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

/** @param {Record<string, any>} body */
function requestConfig(body) {
  return mergeConfig(normalizeConfig({}), {
    query: body.query ?? '',
    include: listValue(body.include),
    mustHave: listValue(body.mustHave),
    exclude: listValue(body.exclude),
    locations: listValue(body.locations),
    technologies: listValue(body.technologies),
    minScore: body.minScore ?? 35,
    search: {
      provider: body.provider ?? 'searxng',
      limit: body.limit ?? 20,
      searxngUrl: body.searxngUrl ?? process.env.SEARXNG_URL ?? 'http://localhost:8080',
    },
    crawl: {
      maxPages: body.maxPages ?? 4,
      concurrency: body.concurrency ?? 3,
      timeoutMs: body.timeoutMs ?? 12_000,
      respectRobots: true,
      verifyMx: body.verifyMx === true,
      allowPrivate: body.allowPrivate === true,
    },
  });
}

/**
 * @param {{ host?: string, port?: number, runDirectory?: string, quiet?: boolean }} [options]
 */
export async function startDashboard(options = {}) {
  const host = options.host ?? process.env.ICP_SCOUT_HOST ?? '127.0.0.1';
  const port = Number(options.port ?? process.env.ICP_SCOUT_PORT ?? 7331);
  const runDirectory = options.runDirectory ?? '.icpscout/runs';
  const server = http.createServer(async (request, response) => {
    const nonce = randomBytes(16).toString('base64');
    response.setHeader('content-security-policy', `default-src 'self'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`);
    response.setHeader('referrer-policy', 'no-referrer');
    response.setHeader('x-frame-options', 'DENY');
    const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);

    try {
      if (request.method === 'GET' && url.pathname === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
        response.end(dashboardHtml(nonce));
        return;
      }
      if (request.method === 'GET' && url.pathname === '/api/health') {
        json(response, 200, { ok: true, version: '0.1.0' });
        return;
      }
      if (request.method === 'GET' && url.pathname === '/api/runs') {
        json(response, 200, { runs: await listRuns(runDirectory) });
        return;
      }
      if (request.method === 'GET' && url.pathname.startsWith('/api/runs/')) {
        const id = decodeURIComponent(url.pathname.slice('/api/runs/'.length));
        json(response, 200, await readRun(id, runDirectory));
        return;
      }
      if (request.method === 'POST' && url.pathname === '/api/discover') {
        const body = await readBody(request);
        const config = requestConfig(body);
        const provider = createProvider(config.search.provider, {
          searxngUrl: config.search.searxngUrl,
          braveApiKey: process.env.BRAVE_SEARCH_API_KEY,
          timeoutMs: config.crawl.timeoutMs,
        });
        const run = await discoverLeads({
          query: config.query,
          provider,
          limit: config.search.limit,
          icp: deriveIcp(config),
          crawl: config.crawl,
          minScore: config.minScore,
          output: { save: true, directory: runDirectory },
        });
        json(response, 200, run);
        return;
      }
      if (request.method === 'POST' && url.pathname === '/api/scan') {
        const body = await readBody(request);
        const config = requestConfig(body);
        const run = await scanWebsites({
          urls: Array.isArray(body.urls) ? body.urls.map(String).slice(0, 100) : [],
          query: config.query,
          icp: deriveIcp(config),
          crawl: config.crawl,
          minScore: config.minScore,
          output: { save: true, directory: runDirectory },
        });
        json(response, 200, run);
        return;
      }
      json(response, 404, { error: 'Not found.' });
    } catch (error) {
      const details = errorDetails(error);
      json(response, details.code === 'RUN_NOT_FOUND' ? 404 : 400, { error: details.message, ...details });
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  const address = server.address();
  const actualPort = address && typeof address !== 'string' ? address.port : port;
  const url = `http://${host.includes(':') ? `[${host}]` : host}:${actualPort}`;
  if (!options.quiet) process.stdout.write(`ICP Scout dashboard: ${url}\n`);
  return { server, url, close: () => new Promise((resolve) => server.close(() => resolve())) };
}
