import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import cors from 'cors';
import express from 'express';

const execFileAsync = promisify(execFile);
const app = express();

app.use(cors());
app.use(express.json());

const port = Number(process.env.PORT ?? '4791');
const browserApp = process.env.BROWSER_APP ?? 'Google Chrome';

const APP_URLS: Record<string, string> = {
  netflix: 'https://www.netflix.com/browse',
  prime: 'https://www.primevideo.com/',
  youtube: 'https://www.youtube.com/tv',
  hotstar: 'https://www.hotstar.com/',
  jiocinema: 'https://www.jiocinema.com/',
  plex: 'https://app.plex.tv/desktop',
};

const SEARCH_URLS: Record<string, (q: string) => string> = {
  netflix: (q) => `https://www.netflix.com/search?q=${encodeURIComponent(q)}`,
  prime: (q) => `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${encodeURIComponent(q)}`,
  youtube: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
  hotstar: (q) => `https://www.hotstar.com/in/explore?search_query=${encodeURIComponent(q)}`,
  jiocinema: (q) => `https://www.jiocinema.com/search?text=${encodeURIComponent(q)}`,
  plex: (q) => `https://watch.plex.tv/search?q=${encodeURIComponent(q)}`,
};

function ensureMac(): void {
  if (process.platform !== 'darwin') {
    throw new Error('This controller currently supports macOS only.');
  }
}

async function openUrl(url: string): Promise<void> {
  ensureMac();
  try {
    await execFileAsync('open', ['-a', browserApp, url]);
  } catch {
    await execFileAsync('open', [url]);
  }
}

async function runAppleScript(script: string): Promise<void> {
  ensureMac();
  await execFileAsync('osascript', ['-e', script]);
}

function activeBrowserScript(body: string): string {
  return `tell application "System Events"\n  if exists process "${browserApp}" then\n    tell process "${browserApp}"\n      ${body}\n    end tell\n  end if\nend tell`;
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, browserApp, platform: process.platform });
});

app.get('/apps', (_req, res) => {
  res.json({ apps: Object.keys(APP_URLS) });
});

app.get('/open', async (req, res) => {
  try {
    const appId = String(req.query.app ?? '').toLowerCase();
    const target = APP_URLS[appId];
    if (!target) {
      res.status(400).send(`Unknown app id: ${appId}`);
      return;
    }
    await openUrl(target);
    res.send(`Opened ${appId}: ${target}`);
  } catch (error) {
    res.status(500).send(error instanceof Error ? error.message : 'Failed to open app');
  }
});

app.get('/search', async (req, res) => {
  try {
    const appId = String(req.query.app ?? '').toLowerCase();
    const q = String(req.query.q ?? '').trim();
    if (!q) {
      res.status(400).send('Missing query: q');
      return;
    }

    const builder = SEARCH_URLS[appId];
    if (!builder) {
      res.status(400).send(`Unknown app id: ${appId}`);
      return;
    }

    const target = builder(q);
    await openUrl(target);
    res.send(`Search for ${appId}: ${q}`);
  } catch (error) {
    res.status(500).send(error instanceof Error ? error.message : 'Failed to search app');
  }
});

app.get('/playpause', async (_req, res) => {
  try {
    await runAppleScript(
      activeBrowserScript('key code 49'),
    );
    res.send('Play/Pause key sent');
  } catch (error) {
    res.status(500).send(error instanceof Error ? error.message : 'Failed to send play/pause');
  }
});

app.get('/mute', async (_req, res) => {
  try {
    await runAppleScript('set volume with output muted');
    res.send('Muted system output');
  } catch (error) {
    res.status(500).send(error instanceof Error ? error.message : 'Failed to mute');
  }
});

app.get('/volume', async (req, res) => {
  try {
    const value = Number(req.query.set);
    if (!Number.isFinite(value)) {
      res.status(400).send('Provide /volume?set=<0-100>');
      return;
    }
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    const outputVolume = Math.round(clamped / 12.5);
    await runAppleScript(`set volume output volume ${outputVolume * 12}`);
    res.send(`Volume set to ${clamped}`);
  } catch (error) {
    res.status(500).send(error instanceof Error ? error.message : 'Failed to set volume');
  }
});

app.get('/fullscreen', async (_req, res) => {
  try {
    await runAppleScript(
      activeBrowserScript('keystroke "f" using {control down, command down}'),
    );
    res.send('Fullscreen toggle sent');
  } catch (error) {
    res.status(500).send(error instanceof Error ? error.message : 'Failed fullscreen toggle');
  }
});

app.get('/home', async (_req, res) => {
  try {
    await runAppleScript(
      activeBrowserScript('keystroke "1" using {command down, shift down}'),
    );
    res.send('Home shortcut sent');
  } catch (error) {
    res.status(500).send(error instanceof Error ? error.message : 'Failed to open home');
  }
});

app.listen(port, () => {
  // Keep startup log concise for local automation.
  console.log(`tv-os-mini controller listening on http://127.0.0.1:${port}`);
});
