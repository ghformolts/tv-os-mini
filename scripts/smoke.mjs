#!/usr/bin/env node

import { spawn } from 'node:child_process';

const base = (process.env.TV_API_BASE_URL ?? 'http://127.0.0.1:4791').replace(/\/$/, '');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function check(path) {
  const res = await fetch(`${base}${path}`);
  const body = await res.text();
  if (!res.ok) {
    throw new Error(`${path} -> ${res.status}: ${body}`);
  }
  return body;
}

const api = spawn('node', ['api/dist/server.js'], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

let booted = false;
api.stdout.on('data', (chunk) => {
  const line = String(chunk);
  if (line.includes('controller listening')) {
    booted = true;
  }
});

api.stderr.on('data', (chunk) => {
  process.stderr.write(chunk);
});

try {
  for (let i = 0; i < 30; i += 1) {
    if (booted) break;
    await sleep(150);
  }

  await check('/health');
  await check('/apps');
  await check('/open?app=netflix');
  await check('/search?app=youtube&q=smoke-test');

  console.log('Smoke checks passed: health, apps, open, search');
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Smoke test failed');
  process.exitCode = 1;
} finally {
  api.kill('SIGTERM');
}
