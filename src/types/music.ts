export type RepeatMode = 'none' | 'all' | 'one';
export type PlaylistTab = 'all' | 'favorites';
export type SleepTimerMinutes = 15 | 30 | 45 | 60;
export type BackendMode = 'supabase' | 'local';

export interface Track {
  id: string;
  titre: string;
  duree: string;
  durationSeconds: number;
  url_mp3: string;
  storage_path?: string | null;
  source: 'supabase' | 'local-upload';
  created_at?: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  bucket: string;
}
