import {createClient, Session, SupabaseClient} from '@supabase/supabase-js';
import {BackendMode, SupabaseConfig, Track} from '../types/music';
import {
  deleteLocalUploadedTrack,
  getAudioDurationFromFile,
  getLocalUploadedTracks,
  parseDurationToSeconds,
  sanitizeFilename,
  saveLocalUploadedTrack,
} from './localTrackStore';

const SUPABASE_CONFIG_KEY = 'dm_supabase_config_v1';

let cachedClient: SupabaseClient | null = null;
let cachedClientSignature = '';

export function getSupabaseConfig(): SupabaseConfig {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const envKey =
    (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
    '';
  const envBucket = (import.meta.env.VITE_SUPABASE_BUCKET as string | undefined)?.trim() || 'mp3-tracks';

  try {
    const stored = localStorage.getItem(SUPABASE_CONFIG_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<SupabaseConfig>;
      if (parsed.url && parsed.anonKey) {
        return {
          url: parsed.url.trim(),
          anonKey: parsed.anonKey.trim(),
          bucket: (parsed.bucket || envBucket || 'mp3-tracks').trim(),
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  return {
    url: envUrl,
    anonKey: envKey,
    bucket: envBucket,
  };
}

export function isSupabaseConfigured(cfg = getSupabaseConfig()): boolean {
  return Boolean(
    cfg.url &&
      cfg.url.startsWith('http') &&
      !cfg.url.includes('TON-PROJET') &&
      cfg.anonKey &&
      !cfg.anonKey.includes('TA_CLE'),
  );
}

export function getBackendMode(): BackendMode {
  return isSupabaseConfigured() ? 'supabase' : 'local';
}

export function saveSupabaseConfig(cfg: SupabaseConfig): void {
  localStorage.setItem(
    SUPABASE_CONFIG_KEY,
    JSON.stringify({
      url: cfg.url.trim(),
      anonKey: cfg.anonKey.trim(),
      bucket: cfg.bucket.trim() || 'mp3-tracks',
    }),
  );
  cachedClient = null;
  cachedClientSignature = '';
}

export function clearSupabaseConfig(): void {
  localStorage.removeItem(SUPABASE_CONFIG_KEY);
  cachedClient = null;
  cachedClientSignature = '';
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!isSupabaseConfigured(cfg)) return null;
  const sig = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedClientSignature === sig) {
    return cachedClient;
  }
  cachedClient = createClient(cfg.url, cfg.anonKey);
  cachedClientSignature = sig;
  return cachedClient;
}

export async function fetchTracks(): Promise<{tracks: Track[]; mode: BackendMode; warning?: string}> {
  const sb = getSupabaseClient();
  if (sb) {
    try {
      const {data, error} = await sb
        .from('tracks')
        .select('id,titre,duree,url_mp3,storage_path,created_at')
        .order('created_at', {ascending: true});

      if (error) throw error;
      const mapped: Track[] = (data || []).map((row) => ({
        id: String(row.id),
        titre: String(row.titre),
        duree: String(row.duree || '00:00'),
        durationSeconds: parseDurationToSeconds(String(row.duree || '00:00')),
        url_mp3: String(row.url_mp3),
        storage_path: row.storage_path ? String(row.storage_path) : null,
        source: 'supabase',
        created_at: row.created_at ? String(row.created_at) : undefined,
      }));
      return {tracks: mapped, mode: 'supabase'};
    } catch (err) {
      const localUploads = await getLocalUploadedTracks();
      return {
        tracks: localUploads,
        mode: 'local',
        warning: err instanceof Error ? err.message : 'Connexion Supabase indisponible — mode local actif.',
      };
    }
  }

  const localUploads = await getLocalUploadedTracks();
  return {
    tracks: localUploads,
    mode: 'local',
  };
}

export async function getAdminSession(): Promise<Session | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const {data} = await sb.auth.getSession();
  return data.session;
}

export async function signInSupabaseAdmin(email: string, password: string): Promise<{error?: string}> {
  const sb = getSupabaseClient();
  if (!sb) return {error: 'Supabase non configuré.'};
  const {error} = await sb.auth.signInWithPassword({email: email.trim(), password});
  if (error) return {error: 'Identifiants invalides ou compte introuvable.'};
  return {};
}

export async function signOutSupabaseAdmin(): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;
  await sb.auth.signOut();
}

export async function uploadTrackFile(
  file: File,
  customTitle?: string,
): Promise<{track?: Track; error?: string}> {
  const {duree, durationSeconds} = await getAudioDurationFromFile(file);
  const cleanName = file.name.replace(/\.(mp3|m4a|wav|ogg)$/i, '');
  const titre = customTitle?.trim() ? customTitle.trim() : cleanName;

  const sb = getSupabaseClient();
  const cfg = getSupabaseConfig();

  if (sb) {
    const storagePath = `${Date.now()}_${sanitizeFilename(file.name)}`;
    const {error: uploadErr} = await sb.storage
      .from(cfg.bucket)
      .upload(storagePath, file, {contentType: file.type || 'audio/mpeg', upsert: false});

    if (uploadErr) {
      return {error: `Erreur upload Storage : ${uploadErr.message}`};
    }

    const {data: pub} = sb.storage.from(cfg.bucket).getPublicUrl(storagePath);
    const {data: inserted, error: dbErr} = await sb
      .from('tracks')
      .insert({
        titre,
        duree,
        url_mp3: pub.publicUrl,
        storage_path: storagePath,
      })
      .select()
      .single();

    if (dbErr) {
      return {error: `Erreur base de données : ${dbErr.message}`};
    }

    return {
      track: {
        id: String(inserted.id),
        titre: String(inserted.titre),
        duree: String(inserted.duree),
        durationSeconds,
        url_mp3: String(inserted.url_mp3),
        storage_path: storagePath,
        source: 'supabase',
      },
    };
  }

  // Local IndexedDB fallback upload
  try {
    const localTrack = await saveLocalUploadedTrack(file, titre, duree, durationSeconds);
    return {track: localTrack};
  } catch (err) {
    return {error: err instanceof Error ? err.message : 'Impossible de sauvegarder le MP3 en local.'};
  }
}

export async function deleteTrack(track: Track): Promise<{error?: string}> {
  if (track.source === 'supabase') {
    const sb = getSupabaseClient();
    const cfg = getSupabaseConfig();
    if (!sb) return {error: 'Client Supabase indisponible.'};

    if (track.storage_path) {
      await sb.storage.from(cfg.bucket).remove([track.storage_path]);
    }
    const {error} = await sb.from('tracks').delete().eq('id', track.id);
    if (error) return {error: error.message};
    return {};
  }

  if (track.source === 'local-upload') {
    await deleteLocalUploadedTrack(track.id);
    return {};
  }

  return {};
}
