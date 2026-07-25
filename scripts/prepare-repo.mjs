#!/usr/bin/env node
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const username = process.argv[2]?.trim();
if (!username || !/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
  console.error('Usage: npm run prepare:repo -- <github-username>');
  process.exit(1);
}

const root = fileURLToPath(new URL('..', import.meta.url));
const ignored = new Set(['.git', 'node_modules', '.icpscout']);
const editable = new Set(['.cff', '.json', '.md', '.mjs', '.svg', '.txt', '.yml', '.yaml']);
const placeholder = ['YOUR', 'USERNAME'].join('_');
let changed = 0;

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (editable.has(extname(path)) || entry.name === 'Dockerfile') {
      const before = await readFile(path, 'utf8');
      const after = before.replaceAll(placeholder, username);
      if (after !== before) {
        await writeFile(path, after, 'utf8');
        changed += 1;
      }
    }
  }
}

await walk(root);
console.log(`Prepared ICP Scout for github.com/${username}/icp-scout (${changed} files updated).`);
