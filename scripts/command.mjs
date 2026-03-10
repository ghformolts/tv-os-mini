#!/usr/bin/env node

const apiBase = (process.env.TV_API_BASE_URL ?? 'http://127.0.0.1:4791').replace(/\/$/, '');
const input = process.argv.slice(2).join(' ').trim().toLowerCase();

if (!input) {
  console.error('Usage: npm run command -- "open netflix"');
  process.exit(1);
}

const appAliases = {
  netflix: 'netflix',
  prime: 'prime',
  'prime video': 'prime',
  youtube: 'youtube',
  hotstar: 'hotstar',
  'disney+ hotstar': 'hotstar',
  jiocinema: 'jiocinema',
  plex: 'plex',
};

function buildPath(text) {
  if (text.startsWith('open ')) {
    const appText = text.slice(5).trim();
    const app = appAliases[appText];
    if (!app) throw new Error(`Unknown app name: ${appText}`);
    return `/open?app=${encodeURIComponent(app)}`;
  }

  if (text.startsWith('search ')) {
    const [, appText, ...queryParts] = text.split(' ');
    const app = appAliases[appText];
    if (!app || queryParts.length === 0) {
      throw new Error('Usage: search <app> <query>');
    }
    return `/search?app=${encodeURIComponent(app)}&q=${encodeURIComponent(queryParts.join(' '))}`;
  }

  if (text === 'play' || text === 'pause' || text === 'playpause') return '/playpause';
  if (text === 'mute') return '/mute';
  if (text === 'fullscreen') return '/fullscreen';
  if (text === 'home' || text === 'back') return '/home';

  const volumeMatch = text.match(/^volume\s+(\d{1,3})$/);
  if (volumeMatch) {
    const level = Math.max(0, Math.min(100, Number(volumeMatch[1])));
    return `/volume?set=${level}`;
  }

  throw new Error(`Unsupported command: ${text}`);
}

try {
  const path = buildPath(input);
  const response = await fetch(`${apiBase}${path}`);
  const message = await response.text();

  if (!response.ok) {
    console.error(`Error ${response.status}: ${message}`);
    process.exit(1);
  }

  console.log(message);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Unknown command failure');
  process.exit(1);
}
