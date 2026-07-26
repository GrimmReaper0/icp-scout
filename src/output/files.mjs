import { randomBytes } from 'node:crypto';
import { mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { IcpScoutError } from '../errors.mjs';
import { leadsToCsv } from './csv.mjs';
import { leadsToNdjson } from './ndjson.mjs';
import { slugify } from '../util.mjs';

/** @param {string} query */
export function createRunId(query) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `${timestamp}-${slugify(query).slice(0, 28)}-${randomBytes(3).toString('hex')}`;
}

/** @param {Record<string, any>} run @param {string} directory */
export async function saveRun(run, directory = '.icpscout/runs') {
  const absoluteDirectory = resolve(directory);
  await mkdir(absoluteDirectory, { recursive: true });
  const path = join(absoluteDirectory, `${run.id}.json`);
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(run, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  await rename(temporary, path);
  return path;
}

/** @param {string} directory */
export async function listRuns(directory = '.icpscout/runs') {
  const absoluteDirectory = resolve(directory);
  let names;
  try {
    names = await readdir(absoluteDirectory);
  } catch {
    return [];
  }
  const entries = await Promise.all(
    names
      .filter((name) => name.endsWith('.json'))
      .map(async (name) => {
        const path = join(absoluteDirectory, name);
        try {
          const data = JSON.parse(await readFile(path, 'utf8'));
          const metadata = await stat(path);
          return {
            id: data.id ?? basename(name, '.json'),
            query: data.query ?? '',
            createdAt: data.createdAt ?? metadata.mtime.toISOString(),
            leadCount: data.stats?.qualified ?? data.leads?.length ?? 0,
            provider: data.provider ?? 'scan',
          };
        } catch {
          return null;
        }
      }),
  );
  return entries.filter(Boolean).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

/** @param {string} id @param {string} directory */
export async function readRun(id, directory = '.icpscout/runs') {
  if (!/^[a-z0-9_.-]+$/i.test(id)) {
    throw new IcpScoutError('Invalid run id.', { code: 'INVALID_RUN_ID' });
  }
  const path = join(resolve(directory), `${id.replace(/\.json$/i, '')}.json`);
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    throw new IcpScoutError(`Run not found: ${id}`, { code: 'RUN_NOT_FOUND', cause: error });
  }
}

/** @param {Record<string, any>} run @param {string} outputPath @param {'json' | 'csv' | 'ndjson'} [format] */
export async function exportRun(run, outputPath, format) {
  const absolute = resolve(outputPath);
  await mkdir(dirname(absolute), { recursive: true });
  const extension = extname(absolute).toLowerCase();
  const selectedFormat = format ?? (extension === '.csv' ? 'csv' : extension === '.ndjson' ? 'ndjson' : 'json');
  const content = selectedFormat === 'csv'
    ? leadsToCsv(run.leads ?? [])
    : selectedFormat === 'ndjson'
      ? leadsToNdjson(run.leads ?? [])
      : `${JSON.stringify(run, null, 2)}\n`;
  await writeFile(absolute, content, 'utf8');
  return absolute;
}
