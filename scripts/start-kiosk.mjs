#!/usr/bin/env node

import { execFileSync } from 'node:child_process';

const targetUrl = process.env.TV_UI_URL ?? 'http://127.0.0.1:5173';

function canOpen(appName) {
  try {
    execFileSync('open', ['-Ra', appName], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

try {
  if (canOpen('Google Chrome')) {
    execFileSync('open', ['-a', 'Google Chrome', '--args', '--start-fullscreen', '--app=' + targetUrl]);
    console.log(`Launched Google Chrome in fullscreen app mode: ${targetUrl}`);
    process.exit(0);
  }

  if (canOpen('Chromium')) {
    execFileSync('open', ['-a', 'Chromium', '--args', '--start-fullscreen', '--app=' + targetUrl]);
    console.log(`Launched Chromium in fullscreen app mode: ${targetUrl}`);
    process.exit(0);
  }

  execFileSync('open', ['-a', 'Safari', targetUrl]);
  console.log('Chrome/Chromium not found. Opened Safari.');
  console.log('For kiosk-like mode in Safari: View -> Enter Full Screen (Control+Command+F).');
} catch (error) {
  console.error('Failed to launch kiosk browser:', error instanceof Error ? error.message : error);
  process.exit(1);
}
