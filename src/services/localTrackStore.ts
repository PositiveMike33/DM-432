import {Track} from '../types/music';

const DB_NAME = 'daniel-marroquin-local-mp3s';
const STORE_NAME = 'tracks';
const DB_VERSION = 1;

interface StoredLocalTrack {
  id: string;
  titre: string;
  duree: string;
  durationSeconds: number;
  blob: Blob;
  createdAt: string;
}

const activeObjectUrls = new Map<string, string>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {keyPath: 'id'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function parseDurationToSeconds(duree: string): number {
  const parts = duree.split(':').map((p) => parseInt(p, 10));
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  return 240;
}

export function getAudioDurationFromFile(file: File): Promise<{duree: string; durationSeconds: number}> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio(url);
    const cleanup = () => URL.revokeObjectURL(url);

    audio.addEventListener('loadedmetadata', () => {
      const secs = Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0;
      cleanup();
      resolve({duree: formatTime(secs), durationSeconds: secs || 240});
    });

    audio.addEventListener('error', () => {
      cleanup();
      resolve({duree: '00:00', durationSeconds: 240});
    });
  });
}

export function sanitizeFilename(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function getLocalUploadedTracks(): Promise<Track[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<StoredLocalTrack[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredLocalTrack[]) || []);
      req.onerror = () => reject(req.error);
    });

    rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    return rows.map((row) => {
      let url = activeObjectUrls.get(row.id);
      if (!url) {
        url = URL.createObjectURL(row.blob);
        activeObjectUrls.set(row.id, url);
      }
      return {
        id: row.id,
        titre: row.titre,
        duree: row.duree,
        durationSeconds: row.durationSeconds || parseDurationToSeconds(row.duree),
        url_mp3: url,
        source: 'local-upload',
        created_at: row.createdAt,
      };
    });
  } catch {
    return [];
  }
}

export async function saveLocalUploadedTrack(file: File, titre: string, duree: string, durationSeconds: number): Promise<Track> {
  const db = await openDb();
  const id = `upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const createdAt = new Date().toISOString();
  const record: StoredLocalTrack = {
    id,
    titre,
    duree,
    durationSeconds,
    blob: file,
    createdAt,
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  const url = URL.createObjectURL(file);
  activeObjectUrls.set(id, url);

  return {
    id,
    titre,
    duree,
    durationSeconds,
    url_mp3: url,
    source: 'local-upload',
    created_at: createdAt,
  };
}

export async function deleteLocalUploadedTrack(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  const url = activeObjectUrls.get(id);
  if (url) {
    URL.revokeObjectURL(url);
    activeObjectUrls.delete(id);
  }
}

let cachedLockscreenArtwork: string | null = null;

/**
 * Generates a 512x512 Colombian-sunlit "DM" PNG DataURL for iPhone Lockscreen & AirPods Media Session.
 */
export function createLockscreenArtwork(): string {
  if (cachedLockscreenArtwork) return cachedLockscreenArtwork;
  if (typeof document === 'undefined') return '/pwa-512x512.png';

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '/pwa-512x512.png';

  const bg = ctx.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, '#132a5c');
  bg.addColorStop(1, '#081229');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Colombian stripes at top
  ctx.fillStyle = '#FCD116';
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillStyle = '#003893';
  ctx.fillRect(0, 22, 512, 11);
  ctx.fillStyle = '#CE1126';
  ctx.fillRect(0, 33, 512, 11);

  // Solar halo
  const sun = ctx.createRadialGradient(256, 230, 20, 256, 230, 195);
  sun.addColorStop(0, 'rgba(252, 209, 22, 0.36)');
  sun.addColorStop(1, 'rgba(252, 209, 22, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#FCD116';
  ctx.font = '800 132px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DM', 256, 232);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 32px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText('DANIEL MARROQUIN', 256, 344);

  ctx.fillStyle = '#B8C7E0';
  ctx.font = '600 22px "DM Sans", -apple-system, sans-serif';
  ctx.fillText('432 HZ · INSTRUMENTAL', 256, 386);

  cachedLockscreenArtwork = canvas.toDataURL('image/png');
  return cachedLockscreenArtwork;
}
