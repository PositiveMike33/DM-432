import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  HardDrive,
  LogOut,
  Music,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import {Session} from '@supabase/supabase-js';
import {BackendMode, Track} from '../types/music';
import {
  deleteTrack,
  getAdminSession,
  isSupabaseConfigured,
  signInSupabaseAdmin,
  signOutSupabaseAdmin,
  uploadTrackFile,
} from '../services/trackService';

interface AdminViewProps {
  tracks: Track[];
  backendMode: BackendMode;
  onTracksChanged: () => Promise<void>;
  onPreviewTrack: (track: Track) => void;
  onBackToPlayer: () => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  tracks,
  backendMode,
  onTracksChanged,
  onPreviewTrack,
  onBackToPlayer,
}) => {
  const supabaseEnabled = isSupabaseConfigured();

  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState<boolean>(supabaseEnabled);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginStatus, setLoginStatus] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{type: 'info' | 'success' | 'error'; text: string} | null>(
    null,
  );
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!supabaseEnabled) {
      setCheckingSession(false);
      return;
    }
    let mounted = true;
    void getAdminSession().then((s) => {
      if (mounted) {
        setSession(s);
        setCheckingSession(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, [supabaseEnabled]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setLoginStatus('Renseigne ton email et ton mot de passe.');
      return;
    }
    setIsLoggingIn(true);
    setLoginStatus('Connexion en cours...');
    const {error} = await signInSupabaseAdmin(email, password);
    if (error) {
      setLoginStatus(error);
    } else {
      const s = await getAdminSession();
      setSession(s);
      setLoginStatus('');
      await onTracksChanged();
    }
    setIsLoggingIn(false);
  };

  const handleLogout = async () => {
    await signOutSupabaseAdmin();
    setSession(null);
  };

  const ingestFilesAutomatically = async (incomingFiles: File[]) => {
    const audioFiles = incomingFiles.filter(
      (f) => f.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|aac)$/i.test(f.name),
    );
    if (!audioFiles.length) {
      setUploadStatus({type: 'error', text: 'Sélectionne uniquement des fichiers audio (.mp3).'});
      return;
    }

    setIsUploading(true);
    let addedCount = 0;

    for (let i = 0; i < audioFiles.length; i += 1) {
      const file = audioFiles[i];
      setUploadStatus({
        type: 'info',
        text: `Intégration automatique ${i + 1}/${audioFiles.length} : ${file.name}...`,
      });
      const titleForFile = audioFiles.length === 1 ? customTitle : undefined;
      const {error} = await uploadTrackFile(file, titleForFile);
      if (error) {
        setUploadStatus({type: 'error', text: error});
        setIsUploading(false);
        return;
      }
      addedCount += 1;
    }

    setCustomTitle('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    await onTracksChanged();
    setIsUploading(false);
    setUploadStatus({
      type: 'success',
      text:
        addedCount > 1
          ? `${addedCount} MP3 intégrés automatiquement dans la playlist de Daniel.`
          : 'MP3 intégré automatiquement dans la playlist de Daniel.',
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      void ingestFilesAutomatically(files);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length > 0) {
      void ingestFilesAutomatically(files);
    }
  };

  const handleConfirmDelete = async (track: Track) => {
    setDeletingId(track.id);
    const {error} = await deleteTrack(track);
    if (error) {
      setUploadStatus({type: 'error', text: error});
    } else {
      await onTracksChanged();
    }
    setDeletingId(null);
    setPendingDeleteId(null);
  };

  const isAuthorized = !supabaseEnabled || Boolean(session);

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-3xl flex-col px-5 pb-[calc(var(--safe-bottom)+32px)] pt-[calc(var(--safe-top)+18px)] lg:px-8">
      {/* Admin Top Header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#FCD116]">
            🇨🇴 Espace Admin Privé · Daniel Marroquin
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white">
            Gestion des pistes MP3
          </h1>
        </div>

        <button
          type="button"
          onClick={onBackToPlayer}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-bold text-white transition-colors hover:border-[#FCD116]/45 hover:text-[#FCD116] whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voir l&apos;app de Daniel</span>
        </button>
      </header>

      {/* Backend Mode Info Banner */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-white/12 bg-[#101F40]/75 p-4">
        {supabaseEnabled ? (
          <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-[#FCD116]" aria-hidden="true" />
        ) : (
          <HardDrive className="mt-0.5 h-5 w-5 shrink-0 text-[#FCD116]" aria-hidden="true" />
        )}
        <div className="text-xs leading-relaxed text-[#B8C7E0]">
          <p className="font-bold text-white">
            {supabaseEnabled
              ? 'Mode Supabase en direct actif'
              : 'Mode local intégré actif (intégration automatique)'}
          </p>
          <p className="mt-1">
            {supabaseEnabled
              ? 'Chaque MP3 déposé ici est envoyé automatiquement dans votre bucket Supabase et synchronisé sur l’iPhone de Daniel.'
              : 'Chaque MP3 sélectionné ou glissé ici est intégré automatiquement dans le lecteur de Daniel avec sa durée réelle. Renseignez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY pour la synchro distante.'}
          </p>
        </div>
      </div>

      {checkingSession ? (
        <div className="rounded-2xl border border-white/10 bg-[#101F40]/60 p-8 text-center text-sm text-[#B8C7E0]">
          Vérification de la session administrateur...
        </div>
      ) : !isAuthorized ? (
        /* Supabase Auth Login Form */
        <form
          onSubmit={handleLogin}
          className="flex flex-col gap-4 rounded-2xl border border-[#FCD116]/25 bg-[#101F40]/75 p-6"
        >
          <div>
            <h2 className="font-display text-lg font-bold text-white">Connexion Supabase</h2>
            <p className="mt-1 text-xs text-[#B8C7E0]">
              Connecte-toi avec ton compte administrateur Supabase pour publier de nouveaux MP3.
            </p>
          </div>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#DBEAFE]">
            Email administrateur
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@exemple.com"
              autoComplete="email"
              className="min-h-[46px] rounded-xl border border-white/15 bg-[#070F22]/85 px-4 py-2.5 text-sm text-white placeholder:text-[#B8C7E0]/50 focus:border-[#FCD116] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#DBEAFE]">
            Mot de passe
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              className="min-h-[46px] rounded-xl border border-white/15 bg-[#070F22]/85 px-4 py-2.5 text-sm text-white placeholder:text-[#B8C7E0]/50 focus:border-[#FCD116] focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={isLoggingIn}
            className="mt-1 flex min-h-[48px] items-center justify-center rounded-xl bg-gradient-to-r from-[#FCD116] to-[#FF9F1C] px-4 py-3 text-sm font-extrabold text-[#0A1530] shadow-lg shadow-[#FCD116]/25 transition-transform active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            {isLoggingIn ? 'Connexion...' : 'Se connecter'}
          </button>

          {loginStatus && <p className="text-xs font-medium text-[#FCD116]">{loginStatus}</p>}
        </form>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Auto-Import Dropzone Card */}
          <div className="flex flex-col gap-4 rounded-2xl border border-[#FCD116]/28 bg-[#101F40]/75 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Ajouter tes fichiers MP3
                </h2>
                <p className="mt-0.5 text-xs text-[#B8C7E0]">
                  Sélectionne ou glisse-dépose un ou plusieurs MP3 : ils sont intégrés automatiquement.
                </p>
              </div>
              {supabaseEnabled && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-[#B8C7E0] hover:text-white cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Déconnexion
                </button>
              )}
            </div>

            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Titre personnalisé avant envoi (optionnel si 1 seul MP3)"
              className="min-h-[46px] rounded-xl border border-white/15 bg-[#070F22]/85 px-4 py-2.5 text-sm text-white placeholder:text-[#B8C7E0]/55 focus:border-[#FCD116] focus:outline-none"
            />

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-all ${
                isDragging
                  ? 'border-[#FCD116] bg-[#FCD116]/15 scale-[1.01]'
                  : 'border-[#FCD116]/45 bg-[#070F22]/60 hover:border-[#FCD116] hover:bg-[#070F22]/80'
              } ${isUploading ? 'pointer-events-none opacity-70' : ''}`}
            >
              <Upload className="h-7 w-7 text-[#FCD116]" aria-hidden="true" />
              <span className="text-sm font-bold text-white">
                {isUploading
                  ? 'Intégration en cours...'
                  : 'Glisser-déposer tes MP3 ici ou cliquer pour choisir'}
              </span>
              <span className="text-xs text-[#B8C7E0]">
                Ajout immédiat · Calcul automatique de la durée · Formats .mp3 / audio
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/mpeg,audio/mp3,audio/*,.mp3"
                multiple
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {uploadStatus && (
              <div
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  uploadStatus.type === 'error'
                    ? 'border-[#FF4D5A]/40 bg-[#CE1126]/15 text-[#FF9EA6]'
                    : uploadStatus.type === 'success'
                      ? 'border-[#FCD116]/40 bg-[#FCD116]/12 text-[#FCD116]'
                      : 'border-white/15 bg-white/[0.05] text-white'
                }`}
              >
                {uploadStatus.type === 'success' && (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{uploadStatus.text}</span>
              </div>
            )}
          </div>

          {/* Existing Tracks List */}
          <section className="flex flex-col gap-3 rounded-2xl border border-white/12 bg-[#101F40]/75 p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-sm font-bold text-white">
                Pistes disponibles ({tracks.length})
              </h2>
              <span className="text-xs text-[#B8C7E0]">
                Prochain numéro : {String(tracks.length + 1).padStart(2, '0')}
              </span>
            </div>

            {tracks.length === 0 ? (
              <div className="rounded-xl border border-white/8 bg-[#070F22]/55 px-4 py-8 text-center">
                <p className="text-sm font-semibold text-white">Aucune piste pour le moment</p>
                <p className="mt-1 text-xs text-[#B8C7E0]">
                  Les anciennes pistes ont été effacées. Envoie tes propres MP3 ci-dessus pour les
                  intégrer automatiquement.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {tracks.map((track, i) => {
                  const confirming = pendingDeleteId === track.id;

                  return (
                    <div
                      key={track.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#070F22]/70 px-3.5 py-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="w-6 shrink-0 text-center text-xs font-bold tabular-nums text-[#FCD116]">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-white">
                            {track.titre}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#B8C7E0]">
                            <Music className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="tabular-nums">{track.duree}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {track.source === 'supabase' ? 'Supabase MP3' : 'MP3 intégré'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onPreviewTrack(track);
                            onBackToPlayer();
                          }}
                          aria-label={`Écouter ${track.titre}`}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#FCD116]/45 hover:text-[#FCD116] cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          <span>Écouter</span>
                        </button>

                        {confirming ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === track.id}
                              onClick={() => handleConfirmDelete(track)}
                              className="min-h-[40px] rounded-lg bg-[#CE1126] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#e0182f] disabled:opacity-60 cursor-pointer"
                            >
                              Confirmer
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="min-h-[40px] rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-[#B8C7E0] hover:text-white cursor-pointer"
                            >
                              Annuler
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(track.id)}
                            aria-label={`Supprimer ${track.titre}`}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#FF4D5A]/40 bg-[#CE1126]/20 px-3 py-1.5 text-xs font-bold text-[#FF9EA6] hover:bg-[#CE1126]/35 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Supprimer</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
