#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { access, readdir, readFile, stat } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const root = fileURLToPath(new URL('..', import.meta.url));
const ignored = new Set(['.git', 'node_modules', '.icpscout']);
const textExtensions = new Set(['.cjs', '.css', '.html', '.js', '.json', '.md', '.mjs', '.svg', '.txt', '.yml', '.yaml']);
const errors = [];
let checked = 0;

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const output = [];
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) output.push(...await walk(path));
    else output.push(path);
  }
  return output;
}

const files = await walk(root);
for (const file of files) {
  const rel = relative(root, file);
  const metadata = await stat(file);
  if (metadata.size > 2_000_000) errors.push(`${rel}: file exceeds 2 MB`);

  if (extname(file) === '.mjs') {
    try {
      await execFileAsync(process.execPath, ['--check', file]);
    } catch (error) {
      errors.push(`${rel}: JavaScript syntax check failed\n${error.stderr ?? error.message}`);
    }
  }

  if (extname(file) === '.json') {
    try {
      JSON.parse(await readFile(file, 'utf8'));
    } catch (error) {
      errors.push(`${rel}: invalid JSON (${error.message})`);
    }
  }

  if (textExtensions.has(extname(file)) || ['Dockerfile', 'Makefile', 'LICENSE'].includes(basename(file))) {
    const text = await readFile(file, 'utf8');
    if (/^(<{7}|={7}|>{7})/m.test(text)) errors.push(`${rel}: unresolved merge marker`);
    if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text)) errors.push(`${rel}: private key material detected`);
    if (/\bsk-[A-Za-z0-9_-]{20,}\b/.test(text)) errors.push(`${rel}: probable API key detected`);

    if (extname(file) === '.md') {
      const targets = [
        ...[...text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)].map((match) => match[1]),
        ...[...text.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)].map((match) => match[1]),
      ];
      for (const rawTarget of targets) {
        const target = rawTarget.trim().replace(/^<|>$/g, '').split(/\s+["']/)[0];
        if (!target || /^(?:[a-z]+:|#|\/\/)/i.test(target)) continue;
        const local = target.split('#')[0].split('?')[0];
        if (!local) continue;
        let decoded;
        try { decoded = decodeURIComponent(local); } catch { decoded = local; }
        try {
          await access(resolve(dirname(file), decoded));
        } catch {
          errors.push(`${rel}: broken local link ${target}`);
        }
      }
    }
  }
  checked += 1;
}

try {
  const packageJson = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  const packageLock = JSON.parse(await readFile(join(root, 'package-lock.json'), 'utf8'));
  if (packageLock.version !== packageJson.version) errors.push('package-lock.json: version differs from package.json');
  const versionFiles = ['src/cli.mjs', 'src/mcp/server.mjs', 'src/server/server.mjs'];
  for (const versionFile of versionFiles) {
    const source = await readFile(join(root, versionFile), 'utf8');
    if (!source.includes(packageJson.version)) errors.push(`${versionFile}: does not contain package version ${packageJson.version}`);
  }
} catch (error) {
  errors.push(`package metadata check failed: ${error.message}`);
}

if (errors.length) {
  console.error(`Repository check failed with ${errors.length} issue(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Repository check passed (${checked} files inspected).`);
}
