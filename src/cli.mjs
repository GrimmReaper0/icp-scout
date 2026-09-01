#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import process from 'node:process';
import { createStarterConfig, deriveIcp, loadConfig, mergeConfig } from './config.mjs';
import { runDemo } from './demo/run.mjs';
import { errorDetails } from './errors.mjs';
import { runMcpServer } from './mcp/server.mjs';
import { exportRun, listRuns, readRun } from './output/files.mjs';
import { colors, formatRun } from './output/terminal.mjs';
import { discoverLeads, scanWebsites } from './pipeline.mjs';
import { createProvider } from './providers/index.mjs';
import { startDashboard } from './server/server.mjs';
import { booleanValue, listValue, numberValue } from './util.mjs';

const VERSION = '0.1.0';
const HELP = `
ICP Scout — Search the public web. Find companies that fit. Keep the evidence.

USAGE
  icp-scout <command> [arguments] [options]

COMMANDS
  demo                         Run the offline, zero-key demo
  discover <ICP query>         Search, crawl, score, and save matching companies
  scan <url...>                Score known websites against an ICP
  serve                        Start the local dashboard (default: 127.0.0.1:7331)
  mcp                          Start the MCP stdio server
  init [path]                  Create a starter JSON configuration
  runs                         List saved runs
  show <run-id>                Print one saved run

COMMON OPTIONS
  -c, --config <file>          JSON configuration file
  -o, --output <file>          Also export the result as .json, .csv, or .ndjson
      --format <json|csv|ndjson> Output format (defaults to file extension)
      --json                   Print machine-readable JSON
      --no-save                Do not save under .icpscout/runs
      --min-score <0-100>      Minimum fit score (default: 35)
      --include <a,b>          Preferred phrases
      --must-have <a,b>        Required phrases
      --exclude <a,b>          Negative phrases
      --locations <a,b>        Desired locations
      --technologies <a,b>     Desired technologies
      --max-pages <1-12>       Pages crawled per site (default: 4)
      --concurrency <1-12>     Websites crawled concurrently (default: 3)
      --verify-mx              Check whether discovered email domains have MX records
      --allow-private          Permit localhost/private-network scans (off by default)

DISCOVERY OPTIONS
  -p, --provider <name>        searxng or brave
  -n, --limit <count>          Candidate websites to crawl (default: 20)
      --searxng-url <url>      SearXNG endpoint (or set SEARXNG_URL)
      --llm-model <model>      Optional OpenAI-compatible reranker

EXAMPLES
  npm run demo
  icp-scout init
  icp-scout discover "independent Shopify skincare brands in Singapore" \\
    --must-have shopify --exclude agency --locations Singapore
  icp-scout scan example.com another.com --config icp-scout.config.json
  icp-scout serve
  icp-scout mcp
`;

/** @param {string[]} argv */
function parseArgs(argv) {
  const aliases = { c: 'config', o: 'output', p: 'provider', n: 'limit', h: 'help', v: 'version' };
  const booleanFlags = new Set(['json', 'help', 'version', 'verify-mx', 'allow-private', 'quiet', 'no-save']);
  const valueFlags = new Set(['config', 'output', 'provider', 'limit', 'format']);
  const options = {};
  const positionals = [];
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--') {
      positionals.push(...argv.slice(index + 1));
      break;
    }
    if (!token.startsWith('-') || token === '-') {
      positionals.push(token);
      continue;
    }
    const short = token.startsWith('--') ? null : token.slice(1);
    const [rawKey, inline] = token.startsWith('--') ? token.slice(2).split(/=(.*)/s, 2) : [aliases[short] ?? short, undefined];
    const key = aliases[rawKey] ?? rawKey;
    if (booleanFlags.has(key)) {
      options[key] = true;
      continue;
    }
    if (valueFlags.has(key)) {
      const value = inline !== undefined ? inline : argv[index + 1];
      if (value === undefined || value.startsWith('-')) throw new Error(`Option --${key} requires a value.`);
      options[key] = value;
      if (inline === undefined) index += 1;
      continue;
    }
    const value = inline !== undefined ? inline : argv[index + 1];
    if (value === undefined || value.startsWith('-')) throw new Error(`Option --${key} requires a value.`);
    options[key] = value;
    if (inline === undefined) index += 1;
  }
  return { positionals, options };
}

/** @param {ReturnType<typeof parseArgs>['options']} options */
async function buildConfig(options) {
  const base = await loadConfig(options.config);
  return mergeConfig(base, {
    query: options.query ?? base.query,
    include: options.include ? listValue(options.include) : base.include,
    mustHave: options['must-have'] ? listValue(options['must-have']) : base.mustHave,
    exclude: options.exclude ? listValue(options.exclude) : base.exclude,
    locations: options.locations ? listValue(options.locations) : base.locations,
    technologies: options.technologies ? listValue(options.technologies) : base.technologies,
    minScore: options['min-score'] ?? base.minScore,
    search: {
      provider: options.provider ?? base.search.provider,
      limit: options.limit ?? base.search.limit,
      searxngUrl: options['searxng-url'] ?? base.search.searxngUrl,
    },
    crawl: {
      maxPages: options['max-pages'] ?? base.crawl.maxPages,
      concurrency: options.concurrency ?? base.crawl.concurrency,
      timeoutMs: options.timeout ?? base.crawl.timeoutMs,
      verifyMx: options['verify-mx'] ? true : base.crawl.verifyMx,
      allowPrivate: options['allow-private'] ? true : base.crawl.allowPrivate,
    },
    output: { save: !options['no-save'], directory: base.output.directory },
  });
}

/** @param {Record<string, any>} event @param {boolean} quiet */
function progress(event, quiet) {
  if (quiet) return;
  if (event.type === 'search:start') process.stderr.write(`Searching with ${event.provider}…\n`);
  if (event.type === 'search:done') process.stderr.write(`Found ${event.count} candidate websites.\n`);
  if (event.type === 'site:start') process.stderr.write(`[${event.index}/${event.total}] ${event.url}\n`);
  if (event.type === 'site:done') process.stderr.write(`  fit ${event.score}\n`);
  if (event.type === 'site:error') process.stderr.write(`  skipped: ${event.error}\n`);
  if (event.type === 'rerank:start') process.stderr.write('Applying optional model reranker…\n');
}

/** @param {Record<string, any>} run @param {Record<string, any>} options */
async function printRun(run, options) {
  if (options.output) run.exportedTo = await exportRun(run, options.output, options.format);
  if (options.json) process.stdout.write(`${JSON.stringify(run, null, 2)}\n`);
  else process.stdout.write(`${formatRun(run)}\n`);
  if (run.exportedTo && !options.json) process.stdout.write(`${colors.dim('Exported:')} ${run.exportedTo}\n`);
}

/** @param {string[]} args */
async function main(args) {
  const parsed = parseArgs(args);
  const [command = 'help', ...positionals] = parsed.positionals;
  const options = parsed.options;
  if (options.help || command === 'help') {
    process.stdout.write(HELP);
    return;
  }
  if (options.version || command === 'version') {
    process.stdout.write(`${VERSION}\n`);
    return;
  }
  if (command === 'init') {
    const path = positionals[0] ?? 'icp-scout.config.json';
    const created = await createStarterConfig(path);
    process.stdout.write(`Created ${created}\nNext: docker compose up -d searxng && icp-scout discover --config ${path}\n`);
    return;
  }
  if (command === 'demo') {
    const run = await runDemo({
      save: !options['no-save'],
      onProgress: (event) => progress(event, booleanValue(options.quiet)),
    });
    await printRun(run, options);
    return;
  }
  if (command === 'discover') {
    const query = positionals.join(' ').trim();
    const config = await buildConfig({ ...options, ...(query ? { query } : {}) });
    if (!config.query) throw new Error('Give discover an ICP query or set query in the config file.');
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
      output: config.output,
      llm: options['llm-model'] ? {
        model: String(options['llm-model']),
        baseUrl: process.env.LLM_BASE_URL,
        apiKey: process.env.LLM_API_KEY,
      } : undefined,
      onProgress: (event) => progress(event, booleanValue(options.quiet) || booleanValue(options.json)),
    });
    await printRun(run, options);
    return;
  }
  if (command === 'scan') {
    const config = await buildConfig(options);
    let urls = positionals;
    if (options.file) {
      const text = await readFile(resolve(String(options.file)), 'utf8');
      urls = [...urls, ...text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith('#'))];
    }
    if (!urls.length) throw new Error('Provide one or more URLs, or use --file domains.txt.');
    const run = await scanWebsites({
      urls,
      query: config.query,
      icp: deriveIcp(config),
      crawl: config.crawl,
      minScore: config.minScore,
      output: config.output,
      llm: options['llm-model'] ? {
        model: String(options['llm-model']),
        baseUrl: process.env.LLM_BASE_URL,
        apiKey: process.env.LLM_API_KEY,
      } : undefined,
      onProgress: (event) => progress(event, booleanValue(options.quiet) || booleanValue(options.json)),
    });
    await printRun(run, options);
    return;
  }
  if (command === 'serve') {
    await startDashboard({
      host: String(options.host ?? process.env.ICP_SCOUT_HOST ?? '127.0.0.1'),
      port: numberValue(options.port, Number(process.env.ICP_SCOUT_PORT ?? 7331)),
      runDirectory: String(options['run-directory'] ?? '.icpscout/runs'),
    });
    return;
  }
  if (command === 'mcp') {
    await runMcpServer({ runDirectory: String(options['run-directory'] ?? '.icpscout/runs') });
    return;
  }
  if (command === 'runs') {
    const runs = await listRuns(String(options['run-directory'] ?? '.icpscout/runs'));
    if (options.json) process.stdout.write(`${JSON.stringify({ runs }, null, 2)}\n`);
    else if (!runs.length) process.stdout.write('No saved runs.\n');
    else for (const run of runs) process.stdout.write(`${run.id}\t${run.leadCount}\t${run.provider}\t${run.query}\n`);
    return;
  }
  if (command === 'show') {
    const id = positionals[0];
    if (!id) throw new Error('Provide a run id.');
    const run = await readRun(id, String(options['run-directory'] ?? '.icpscout/runs'));
    await printRun(run, options);
    return;
  }
  throw new Error(`Unknown command: ${command}\nRun icp-scout help for usage.`);
}

main(process.argv.slice(2)).catch((error) => {
  const details = errorDetails(error);
  process.stderr.write(`${colors.red('Error:')} ${details.message}\n`);
  if (details.hint) process.stderr.write(`${colors.dim('Hint:')} ${details.hint}\n`);
  process.exitCode = 1;
});


