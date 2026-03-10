import { useCallback, useEffect, useMemo, useState } from 'react';

type Tile = {
  id: string;
  name: string;
  subtitle: string;
  accent: string;
};

type StatusState = {
  title: string;
  detail: string;
  ts: string;
};

const API_BASE =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? 'http://127.0.0.1:4791';
const SHOW_PLEX = import.meta.env.VITE_ENABLE_PLEX === 'true';
const GRID_COLUMNS = 3;

const baseTiles: Tile[] = [
  { id: 'netflix', name: 'Netflix', subtitle: 'Watch trending now', accent: '#e50914' },
  { id: 'prime', name: 'Prime Video', subtitle: 'Originals and movies', accent: '#00a8e1' },
  { id: 'youtube', name: 'YouTube', subtitle: 'Creators and channels', accent: '#ff0000' },
  {
    id: 'hotstar',
    name: 'Disney+ Hotstar',
    subtitle: 'Sports and TV series',
    accent: '#1f80e0',
  },
  {
    id: 'jiocinema',
    name: 'JioCinema',
    subtitle: 'Stable landing page flow',
    accent: '#8f44fd',
  },
];

const plexTile: Tile = {
  id: 'plex',
  name: 'Plex',
  subtitle: 'Local library',
  accent: '#d9a300',
};

const controlActions = [
  { id: 'playpause', label: 'Play/Pause' },
  { id: 'mute', label: 'Mute' },
  { id: 'fullscreen', label: 'Fullscreen' },
  { id: 'home', label: 'Home' },
];

async function callApi(path: string): Promise<{ ok: boolean; body: string }> {
  try {
    const response = await fetch(`${API_BASE}${path}`);
    const body = await response.text();
    return { ok: response.ok, body };
  } catch (error) {
    return { ok: false, body: error instanceof Error ? error.message : 'Unknown error' };
  }
}

export function App() {
  const tiles = useMemo(() => (SHOW_PLEX ? [...baseTiles, plexTile] : baseTiles), []);
  const [focusIndex, setFocusIndex] = useState(0);
  const [query, setQuery] = useState('');
  const [volume, setVolume] = useState(50);
  const [status, setStatus] = useState<StatusState>({
    title: 'Ready',
    detail: `Controller API: ${API_BASE}`,
    ts: new Date().toLocaleTimeString(),
  });

  const updateStatus = useCallback((title: string, detail: string) => {
    setStatus({ title, detail, ts: new Date().toLocaleTimeString() });
  }, []);

  const openTile = useCallback(
    async (tile: Tile) => {
      const result = await callApi(`/open?app=${encodeURIComponent(tile.id)}`);
      updateStatus(result.ok ? `Opened ${tile.name}` : `Failed opening ${tile.name}`, result.body);
    },
    [updateStatus],
  );

  const searchTile = useCallback(async () => {
    const tile = tiles[focusIndex];
    if (!query.trim()) {
      updateStatus('Search skipped', 'Type something before searching.');
      return;
    }
    const result = await callApi(
      `/search?app=${encodeURIComponent(tile.id)}&q=${encodeURIComponent(query)}`,
    );
    updateStatus(result.ok ? `Search in ${tile.name}` : `Search failed for ${tile.name}`, result.body);
  }, [focusIndex, query, tiles, updateStatus]);

  const runControl = useCallback(
    async (action: string) => {
      const endpoint = action === 'home' ? '/home' : `/${action}`;
      const result = await callApi(endpoint);
      updateStatus(result.ok ? `Action: ${action}` : `Action failed: ${action}`, result.body);
    },
    [updateStatus],
  );

  const adjustVolume = useCallback(
    async (delta: number) => {
      const next = Math.max(0, Math.min(100, volume + delta));
      const result = await callApi(`/volume?set=${next}`);
      if (result.ok) {
        setVolume(next);
      }
      updateStatus(result.ok ? 'Volume updated' : 'Volume update failed', `${result.body} (volume=${next})`);
    },
    [updateStatus, volume],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setFocusIndex((prev) => Math.min(tiles.length - 1, prev + 1));
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setFocusIndex((prev) => Math.max(0, prev - 1));
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setFocusIndex((prev) => Math.min(tiles.length - 1, prev + GRID_COLUMNS));
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setFocusIndex((prev) => Math.max(0, prev - GRID_COLUMNS));
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        void openTile(tiles[focusIndex]);
      }
      if (event.key === 'Escape' || event.key === 'Backspace') {
        event.preventDefault();
        void runControl('home');
      }
      if (event.key === ' ') {
        event.preventDefault();
        void runControl('playpause');
      }
      if (event.key === 'm' || event.key === 'M') {
        event.preventDefault();
        void runControl('mute');
      }
      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        void adjustVolume(5);
      }
      if (event.key === '-') {
        event.preventDefault();
        void adjustVolume(-5);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adjustVolume, focusIndex, openTile, runControl, tiles]);

  return (
    <main className="shell">
      <header className="hero">
        <h1>TV OS Mini</h1>
        <p>Arrow keys to move, Enter to open, Esc for home</p>
      </header>

      <section className="tiles" aria-label="App Launcher">
        {tiles.map((tile, index) => (
          <button
            key={tile.id}
            type="button"
            className={`tile ${index === focusIndex ? 'focused' : ''}`}
            style={{ ['--accent' as string]: tile.accent }}
            onMouseEnter={() => setFocusIndex(index)}
            onClick={() => void openTile(tile)}
          >
            <span className="tile-name">{tile.name}</span>
            <span className="tile-subtitle">{tile.subtitle}</span>
          </button>
        ))}
      </section>

      <section className="controls">
        <div className="search-row">
          <input
            aria-label="Search query"
            value={query}
            placeholder="Search current app"
            onChange={(event) => setQuery(event.target.value)}
          />
          <button type="button" onClick={() => void searchTile()}>
            Search
          </button>
        </div>
        <div className="button-row">
          {controlActions.map((action) => (
            <button key={action.id} type="button" onClick={() => void runControl(action.id)}>
              {action.label}
            </button>
          ))}
        </div>
      </section>

      <aside className="status">
        <h2>Now Playing / Status</h2>
        <p className="status-title">{status.title}</p>
        <p className="status-detail">{status.detail}</p>
        <p className="status-ts">Updated: {status.ts}</p>
      </aside>
    </main>
  );
}
