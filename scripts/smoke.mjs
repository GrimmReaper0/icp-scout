#!/usr/bin/env node
import assert from 'node:assert/strict';
import { runDemo } from '../src/demo/run.mjs';

const run = await runDemo({ save: false });
assert.equal(run.stats.scanned, 4);
assert.equal(run.stats.errors, 0);
assert.equal(run.leads[0]?.company, 'Sunbird Botanics');
assert.ok(run.leads[0]?.score >= 85);
assert.ok(run.leads[0]?.evidence.length > 0);
console.log(`Smoke test passed: ${run.stats.scanned} sites scanned, top fit ${run.leads[0].score}.`);
