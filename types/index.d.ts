export type EmailFinding = {
  address: string;
  type: 'role' | 'named';
  mx: boolean | null;
};

export type TechnologyFinding = {
  name: string;
  confidence: 'medium' | 'high';
  evidence: string;
};

export type Evidence = {
  field: string;
  value: string;
  sourceUrl: string;
  quote: string;
};

export type Lead = {
  company: string;
  domain: string;
  website: string;
  description: string;
  locations: string[];
  emails: EmailFinding[];
  phones: string[];
  socials: Record<string, string>;
  technologies: TechnologyFinding[];
  score: number;
  scoreBreakdown: Record<string, number>;
  reasons: string[];
  evidence: Evidence[];
  pagesScanned: Array<{ url: string; title: string; bytes: number }>;
  warnings: Array<{ url: string; message: string }>;
  lastChecked: string;
  llm?: { score: number; reason: string; model: string };
};

export type IcpDefinition = {
  name?: string;
  description?: string;
  include?: string[];
  mustHave?: string[];
  exclude?: string[];
  locations?: string[];
  technologies?: string[];
  minScore?: number;
};

export type CrawlOptions = {
  maxPages?: number;
  concurrency?: number;
  timeoutMs?: number;
  maxBytes?: number;
  respectRobots?: boolean;
  verifyMx?: boolean;
  allowPrivate?: boolean;
};

export type SearchResult = { url: string; title?: string; snippet?: string; source?: string };
export interface SearchProvider {
  name: string;
  search(query: string, options?: { limit?: number }): Promise<SearchResult[]>;
}

export type ScoutRun = {
  schemaVersion: 1;
  id: string;
  createdAt: string;
  query: string;
  provider: string;
  icp: IcpDefinition;
  options: Record<string, unknown>;
  stats: {
    discovered: number;
    scanned: number;
    qualified: number;
    filteredOut: number;
    errors: number;
    durationMs: number;
  };
  leads: Lead[];
  allScores: Array<{ company: string; domain: string; score: number }>;
  errors: Array<{ url: string; message: string; code?: string; hint?: string }>;
  savedTo?: string;
};

export const DEFAULT_CONFIG: Readonly<Record<string, unknown>>;
export function normalizeConfig(raw?: unknown): Record<string, any>;
export function loadConfig(path?: string): Promise<Record<string, any>>;
export function mergeConfig(base: Record<string, any>, overrides?: Record<string, unknown>): Record<string, any>;
export function deriveIcp(config: Record<string, any>): IcpDefinition;
export function createStarterConfig(path?: string): Promise<string>;

export function crawlSite(inputUrl: string, options?: CrawlOptions): Promise<{ lead: Lead; documentText: string }>;
export function extractEmails(text: string): EmailFinding[];
export function isLikelyEmail(email: string): boolean;
export function verifyEmailMx(emails: EmailFinding[], concurrency?: number): Promise<EmailFinding[]>;
export function assertSafeUrl(input: string | URL, options?: { allowPrivate?: boolean; resolveDns?: (hostname: string) => Promise<string[]> }): Promise<URL>;
export function fetchText(input: string | URL, options?: Record<string, unknown>): Promise<{ url: string; status: number; ok: boolean; headers: Record<string, string>; text: string; bytes: number }>;
export function isBlockedHostname(hostname: string): boolean;
export function isBlockedIp(ip: string): boolean;
export function extractJsonLd(html: string): unknown[];
export function extractPage(html: string, inputUrl: string | URL): Record<string, any>;
export function htmlToText(html: string): string;
export function parseRobots(text: string, userAgent?: string): { crawlDelay: number | null; rules: unknown[]; isAllowed(path: string): boolean };
export function detectTechnologies(html: string, headers?: Record<string, string>): TechnologyFinding[];
export function runDemo(options?: { save?: boolean; directory?: string; onProgress?: (event: Record<string, unknown>) => void }): Promise<ScoutRun>;
export function rerankWithOpenAiCompatible(leads: Lead[], icp: IcpDefinition, options?: Record<string, string>): Promise<Lead[]>;
export function runMcpServer(options?: { runDirectory?: string }): Promise<void>;
export function leadsToCsv(leads: Lead[]): string;
export function leadsToNdjson(leads: Lead[]): string;
export function createRunId(query: string): string;
export function exportRun(run: ScoutRun, outputPath: string, format?: 'json' | 'csv' | 'ndjson'): Promise<string>;
export function listRuns(directory?: string): Promise<Array<{ id: string; query: string; createdAt: string; leadCount: number; provider: string }>>;
export function readRun(id: string, directory?: string): Promise<ScoutRun>;
export function saveRun(run: ScoutRun, directory?: string): Promise<string>;
export function discoverLeads(input: { query: string; provider: SearchProvider; limit?: number; icp: IcpDefinition; crawl: CrawlOptions; minScore?: number; output?: { save?: boolean; directory?: string }; llm?: Record<string, string>; onProgress?: (event: Record<string, unknown>) => void }): Promise<ScoutRun>;
export function scanWebsites(input: { urls: string[]; query?: string; icp: IcpDefinition; crawl: CrawlOptions; minScore?: number; output?: { save?: boolean; directory?: string }; llm?: Record<string, string>; onProgress?: (event: Record<string, unknown>) => void }): Promise<ScoutRun>;
export class BraveProvider implements SearchProvider { name: string; constructor(options?: Record<string, unknown>); search(query: string, options?: { limit?: number }): Promise<SearchResult[]>; }
export class SearxngProvider implements SearchProvider { name: string; constructor(options?: Record<string, unknown>); search(query: string, options?: { limit?: number }): Promise<SearchResult[]>; }
export function createProvider(name: string, options?: Record<string, unknown>): SearchProvider;
export function scoreLead(lead: Partial<Lead>, documentText: string, icp: IcpDefinition): { score: number; breakdown: Record<string, number>; reasons: string[]; matches: Record<string, unknown> };
export function startDashboard(options?: { host?: string; port?: number; runDirectory?: string; quiet?: boolean }): Promise<{ server: unknown; url: string; close(): Promise<void> }>;
