/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {WifiOff} from 'lucide-react';
import {AdminView} from './components/AdminView';
import {InstallModal} from './components/InstallModal';
import {PlayerView} from './components/PlayerView';
import {useFavorites} from './hooks/useFavorites';
import {useOnlineStatus, usePWAInstall} from './hooks/usePWA';
import {createLockscreenArtwork} from './services/localTrackStore';
import {fetchTracks} from './services/trackService';
import {
  BackendMode,
  PlaylistTab,
  RepeatMode,
  SleepTimerMinutes,
  Track,
} from './types/music';

function getInitialView(): 'player' | 'admin' {
  if (typeof window === 'undefined') return 'player';
  if (window.location.hash === '#admin' || window.location.pathname.endsWith('/admin')) {
    return 'admin';
  }
  return 'player';
}

export default function App() {
  const [view, setView] = useState<'player' | 'admin'>(getInitialView);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [backendMode, setBackendMode] = useState<BackendMode>('local');
  const [isLoadingTracks, setIsLoadingTracks] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('none');
  const [activeTab, setActiveTab] = useState<PlaylistTab>('all');

  // Sleep Timer state (absolute end timestamp prevents mobile background drift)
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<SleepTimerMinutes | null>(null);
  const [sleepEndTime, setSleepEndTime] = useState<number | null>(null);
  const [sleepRemainingSeconds, setSleepRemainingSeconds] = useState(0);
  const [isSleepMenuOpen, setIsSleepMenuOpen] = useState(false);

  // Toast notice & PWA install modal
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isSeekingRef = useRef(false);
  const historyStackRef = useRef<string[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const {favoriteIds, isFavorite, toggleFavorite} = useFavorites();
  const {canPromptNative, isInstalled, isInAppBrowser, triggerNativeInstall} = usePWAInstall();
  const isOnline = useOnlineStatus();

  const currentTrack = useMemo(
    () => (currentTrackId ? tracks.find((t) => t.id === currentTrackId) : null) || tracks[0] || null,
    [tracks, currentTrackId],
  );

  const displayedTracks = useMemo(() => {
    if (activeTab === 'favorites') {
      return tracks.filter((t) => favoriteIds.includes(t.id));
    }
    return tracks;
  }, [tracks, activeTab, favoriteIds]);

  const activeFavoriteCount = useMemo(
    () => tracks.filter((t) => favoriteIds.includes(t.id)).length,
    [tracks, favoriteIds],
  );

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
  }, []);

  const stateRef = useRef({
    tracks,
    displayedTracks,
    currentTrack,
    isShuffle,
    repeatMode,
    isPlaying,
  });
  stateRef.current = {
    tracks,
    displayedTracks,
    currentTrack,
    isShuffle,
    repeatMode,
    isPlaying,
  };

  // --- Media Session helpers ---
  const clearMediaSession = useCallback(() => {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
      if (typeof navigator.mediaSession.setPositionState === 'function') {
        navigator.mediaSession.setPositionState(undefined);
      }
      const actions: MediaSessionAction[] = [
        'play',
        'pause',
        'previoustrack',
        'nexttrack',
        'seekbackward',
        'seekforward',
        'seekto',
      ];
      actions.forEach((action) => {
        try {
          navigator.mediaSession.setActionHandler(action, null);
        } catch {
          // ignore unsupported action
        }
      });
    } catch {
      // ignore MediaSession errors
    }
  }, []);

  const updateMediaSessionMetadata = useCallback((track: Track) => {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.titre,
        artist: 'Daniel Marroquin',
        album: 'Colección Instrumental 432 Hz 🇨🇴',
        artwork: [
          {src: createLockscreenArtwork(), sizes: '512x512', type: 'image/png'},
          {src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png'},
        ],
      });
    } catch {
      // ignore
    }
  }, []);

  const updateMediaPositionState = useCallback((pos: number, dur: number) => {
    if (
      !('mediaSession' in navigator) ||
      typeof navigator.mediaSession.setPositionState !== 'function'
    ) {
      return;
    }
    if (Number.isFinite(dur) && dur > 0) {
      try {
        navigator.mediaSession.setPositionState({
          duration: dur,
          playbackRate: 1,
          position: Math.min(Math.max(0, pos), dur),
        });
      } catch {
        // ignore
      }
    }
  }, []);

  // --- Core HTML5 MP3 Transport Functions ---
  const pausePlayback = useCallback(() => {
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
    }
    setIsPlaying(false);
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'paused';
    }
  }, []);

  const loadAndPlayTrack = useCallback(
    (track: Track, autoplay: boolean) => {
      const audio = audioRef.current;
      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setDuration(track.durationSeconds || 0);
      updateMediaSessionMetadata(track);

      if (!audio) return;
      audio.volume = 1;
      audio.src = track.url_mp3;
      audio.load();

      if (autoplay) {
        void audio
          .play()
          .then(() => {
            setIsPlaying(true);
            if ('mediaSession' in navigator) {
              navigator.mediaSession.playbackState = 'playing';
            }
          })
          .catch(() => {
            setIsPlaying(false);
          });
      } else {
        setIsPlaying(false);
      }
    },
    [updateMediaSessionMetadata],
  );

  const resumeCurrentTrack = useCallback(() => {
    const track = stateRef.current.currentTrack;
    const audio = audioRef.current;
    if (!track || !audio) return;

    updateMediaSessionMetadata(track);

    if (!audio.src || audio.src !== track.url_mp3) {
      loadAndPlayTrack(track, true);
      return;
    }

    audio.volume = 1;
    void audio
      .play()
      .then(() => {
        setIsPlaying(true);
        if ('mediaSession' in navigator) {
          navigator.mediaSession.playbackState = 'playing';
        }
      })
      .catch(() => {
        setIsPlaying(false);
      });
  }, [loadAndPlayTrack, updateMediaSessionMetadata]);

  const togglePlay = useCallback(() => {
    if (!stateRef.current.currentTrack) return;
    if (stateRef.current.isPlaying) {
      pausePlayback();
    } else {
      resumeCurrentTrack();
    }
  }, [pausePlayback, resumeCurrentTrack]);

  const getActiveQueue = useCallback((): Track[] => {
    const {displayedTracks: visible, tracks: all, currentTrack: active} = stateRef.current;
    if (visible.length > 0 && active && visible.some((t) => t.id === active.id)) {
      return visible;
    }
    return all;
  }, []);

  const nextTrack = useCallback(
    (fromAutoEnd = false) => {
      const queue = getActiveQueue();
      const active = stateRef.current.currentTrack;
      if (!queue.length || !active) return;

      if (fromAutoEnd && stateRef.current.repeatMode === 'one') {
        loadAndPlayTrack(active, true);
        return;
      }

      const idx = queue.findIndex((t) => t.id === active.id);
      if (stateRef.current.isShuffle && queue.length > 1) {
        historyStackRef.current.push(active.id);
        let r = idx;
        while (r === idx) {
          r = Math.floor(Math.random() * queue.length);
        }
        loadAndPlayTrack(queue[r], true);
        return;
      }

      if (fromAutoEnd && idx === queue.length - 1 && stateRef.current.repeatMode === 'none') {
        pausePlayback();
        return;
      }

      historyStackRef.current.push(active.id);
      const next = queue[(idx + 1) % queue.length];
      loadAndPlayTrack(next, true);
    },
    [getActiveQueue, loadAndPlayTrack, pausePlayback],
  );

  const prevTrack = useCallback(() => {
    const queue = getActiveQueue();
    const active = stateRef.current.currentTrack;
    if (!queue.length || !active) return;

    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      updateMediaPositionState(0, duration);
      return;
    }

    if (stateRef.current.isShuffle && historyStackRef.current.length > 0) {
      const prevId = historyStackRef.current.pop();
      const prev = stateRef.current.tracks.find((t) => t.id === prevId);
      if (prev) {
        loadAndPlayTrack(prev, true);
        return;
      }
    }

    const idx = queue.findIndex((t) => t.id === active.id);
    const prev = queue[(idx - 1 + queue.length) % queue.length];
    loadAndPlayTrack(prev, true);
  }, [duration, getActiveQueue, loadAndPlayTrack, updateMediaPositionState]);

  const seekToSeconds = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
      const clamped = Math.max(0, Math.min(audio.duration, seconds));
      audio.currentTime = clamped;
      setCurrentTime(clamped);
      updateMediaPositionState(clamped, audio.duration);
    },
    [updateMediaPositionState],
  );

  const registerMediaSessionHandlers = useCallback(() => {
    if (!('mediaSession' in navigator)) return;
    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ['play', () => resumeCurrentTrack()],
      ['pause', () => pausePlayback()],
      ['previoustrack', () => prevTrack()],
      ['nexttrack', () => nextTrack(false)],
      [
        'seekbackward',
        (d) => {
          const offset = d.seekOffset || 10;
          seekToSeconds((audioRef.current?.currentTime || 0) - offset);
        },
      ],
      [
        'seekforward',
        (d) => {
          const offset = d.seekOffset || 10;
          seekToSeconds((audioRef.current?.currentTime || 0) + offset);
        },
      ],
      [
        'seekto',
        (d) => {
          if (typeof d.seekTime === 'number' && Number.isFinite(d.seekTime)) {
            seekToSeconds(d.seekTime);
          }
        },
      ],
    ];
    handlers.forEach(([action, fn]) => {
      try {
        navigator.mediaSession.setActionHandler(action, fn);
      } catch {
        // ignore unsupported action
      }
    });
  }, [nextTrack, pausePlayback, prevTrack, resumeCurrentTrack, seekToSeconds]);

  useEffect(() => {
    if (isPlaying) {
      registerMediaSessionHandlers();
    }
  }, [isPlaying, registerMediaSessionHandlers]);

  // --- Sleep Timer Completion Logic (Auto-pause + Clear Media Session) ---
  const completeSleepTimer = useCallback(async () => {
    setSleepTimerMinutes(null);
    setSleepEndTime(null);
    setSleepRemainingSeconds(0);
    setIsSleepMenuOpen(false);

    const audio = audioRef.current;
    if (audio && !audio.paused) {
      const startVol = audio.volume;
      const steps = 12;
      for (let i = steps - 1; i >= 0; i -= 1) {
        audio.volume = Math.max(0, (startVol * i) / steps);
        await new Promise((r) => window.setTimeout(r, 120));
      }
      audio.pause();
      audio.volume = startVol;
    }

    setIsPlaying(false);
    clearMediaSession();
    showToast('Temporizador finalizado · Audio pausado');
  }, [clearMediaSession, showToast]);

  useEffect(() => {
    if (!sleepEndTime) return;

    const tick = () => {
      const remaining = Math.ceil((sleepEndTime - Date.now()) / 1000);
      if (remaining <= 0) {
        void completeSleepTimer();
      } else {
        setSleepRemainingSeconds(remaining);
      }
    };

    tick();
    const interval = window.setInterval(tick, 500);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [sleepEndTime, completeSleepTimer]);

  const handleSelectSleepMinutes = useCallback(
    (minutes: SleepTimerMinutes) => {
      const end = Date.now() + minutes * 60 * 1000;
      setSleepTimerMinutes(minutes);
      setSleepEndTime(end);
      setSleepRemainingSeconds(minutes * 60);
      setIsSleepMenuOpen(false);
      showToast(`Temporizador activado · ${minutes} min`);
    },
    [showToast],
  );

  const handleCancelSleepTimer = useCallback(() => {
    setSleepTimerMinutes(null);
    setSleepEndTime(null);
    setSleepRemainingSeconds(0);
    setIsSleepMenuOpen(false);
    showToast('Temporizador desactivado');
  }, [showToast]);

  // --- Fetch tracks (Supabase or local IndexedDB uploads only) ---
  const loadTracks = useCallback(
    async (keepCurrentPlaying: boolean) => {
      if (keepCurrentPlaying) setIsRefreshing(true);
      else setIsLoadingTracks(true);

      const {tracks: fetched, mode} = await fetchTracks();
      setTracks(fetched);
      setBackendMode(mode);

      if (fetched.length === 0) {
        const audio = audioRef.current;
        if (audio) {
          audio.pause();
          audio.removeAttribute('src');
        }
        setCurrentTrackId(null);
        setIsPlaying(false);
        setCurrentTime(0);
        setDuration(0);
        clearMediaSession();
      } else {
        const existingId = stateRef.current.currentTrack?.id;
        const stillExists = Boolean(existingId && fetched.some((t) => t.id === existingId));
        if (!keepCurrentPlaying || !stillExists) {
          const first = fetched[0];
          setCurrentTrackId(first.id);
          setCurrentTime(0);
          setDuration(first.durationSeconds || 0);
          if (audioRef.current) {
            audioRef.current.src = first.url_mp3;
            audioRef.current.load();
          }
          setIsPlaying(false);
        }
      }

      setIsLoadingTracks(false);
      setIsRefreshing(false);
    },
    [clearMediaSession],
  );

  useEffect(() => {
    void loadTracks(false);
  }, [loadTracks]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadTracks(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [loadTracks]);

  useEffect(() => {
    if (!isInstalled && isInAppBrowser && !sessionStorage.getItem('dm_install_seen')) {
      setIsInstallModalOpen(true);
    }
  }, [isInstalled, isInAppBrowser]);

  useEffect(() => {
    const onHashChange = () => {
      setView(window.location.hash === '#admin' ? 'admin' : 'player');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openAdminView = useCallback(() => {
    window.location.hash = 'admin';
    setView('admin');
  }, []);

  const openPlayerView = useCallback(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setView('player');
  }, []);

  const handleSelectTrack = useCallback(
    (track: Track) => {
      if (currentTrack?.id === track.id) {
        togglePlay();
      } else {
        if (currentTrack) historyStackRef.current.push(currentTrack.id);
        loadAndPlayTrack(track, true);
      }
    },
    [currentTrack, loadAndPlayTrack, togglePlay],
  );

  const handleCycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'none' ? 'all' : prev === 'all' ? 'one' : 'none'));
  }, []);

  const handleSeekInput = useCallback(
    (percent: number) => {
      isSeekingRef.current = true;
      setCurrentTime((percent / 100) * duration);
    },
    [duration],
  );

  const handleSeekCommit = useCallback(
    (percent: number) => {
      const targetSec = (percent / 100) * duration;
      seekToSeconds(targetSec);
      isSeekingRef.current = false;
    },
    [duration, seekToSeconds],
  );

  const handleCloseInstallModal = useCallback(() => {
    setIsInstallModalOpen(false);
    sessionStorage.setItem('dm_install_seen', '1');
  }, []);

  return (
    <div className="colombia-canvas relative min-h-[100dvh] text-white">
      {/* Official Colombian Flag Proportions Top Ribbon (50% Yellow, 25% Blue, 25% Red) */}
      <div className="colombia-ribbon fixed inset-x-0 top-0 z-50 h-1" aria-hidden="true" />

      {view === 'admin' ? (
        <AdminView
          tracks={tracks}
          backendMode={backendMode}
          onTracksChanged={() => loadTracks(true)}
          onPreviewTrack={(track) => loadAndPlayTrack(track, true)}
          onBackToPlayer={openPlayerView}
        />
      ) : (
        <PlayerView
          tracks={tracks}
          displayedTracks={displayedTracks}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          isLoadingTracks={isLoadingTracks}
          isRefreshing={isRefreshing}
          currentTime={currentTime}
          duration={duration}
          isShuffle={isShuffle}
          repeatMode={repeatMode}
          activeTab={activeTab}
          favoriteCount={activeFavoriteCount}
          isFavorite={isFavorite}
          sleepTimerMinutes={sleepTimerMinutes}
          sleepRemainingSeconds={sleepRemainingSeconds}
          isSleepMenuOpen={isSleepMenuOpen}
          showInstallButton={!isInstalled}
          backendMode={backendMode}
          onSelectTrack={handleSelectTrack}
          onTogglePlay={togglePlay}
          onPrev={prevTrack}
          onNext={() => nextTrack(false)}
          onToggleShuffle={() => setIsShuffle((s) => !s)}
          onCycleRepeat={handleCycleRepeat}
          onSeekInput={handleSeekInput}
          onSeekCommit={handleSeekCommit}
          onRefresh={() => void loadTracks(true)}
          onChangeTab={setActiveTab}
          onToggleFavorite={toggleFavorite}
          onToggleSleepMenu={() => setIsSleepMenuOpen((o) => !o)}
          onCloseSleepMenu={() => setIsSleepMenuOpen(false)}
          onSelectSleepMinutes={handleSelectSleepMinutes}
          onCancelSleepTimer={handleCancelSleepTimer}
          onOpenInstall={() => setIsInstallModalOpen(true)}
          onOpenAdmin={openAdminView}
        />
      )}

      <InstallModal
        isOpen={isInstallModalOpen}
        isInAppBrowser={isInAppBrowser}
        canPromptNative={canPromptNative}
        onClose={handleCloseInstallModal}
        onNativeInstall={triggerNativeInstall}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(var(--safe-bottom)+18px)] left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[#FCD116]/45 bg-[#102046]/95 px-4 py-2.5 text-xs font-bold text-[#FCD116] shadow-xl backdrop-blur-md whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}

      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-xl border border-[#FF9F1C]/50 bg-[#0A1530]/95 px-3.5 py-2 text-xs font-semibold text-[#FCD116] shadow-lg backdrop-blur-md"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Modo sin conexión</span>
        </div>
      )}

      <audio
        ref={audioRef}
        preload="metadata"
        playsInline
        onPlay={() => {
          setIsPlaying(true);
          if ('mediaSession' in navigator) {
            navigator.mediaSession.playbackState = 'playing';
          }
        }}
        onPause={() => {
          setIsPlaying(false);
          if ('mediaSession' in navigator) {
            navigator.mediaSession.playbackState = 'paused';
          }
        }}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          if (Number.isFinite(el.duration) && el.duration > 0) {
            setDuration(el.duration);
            updateMediaPositionState(el.currentTime, el.duration);
          }
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (!isSeekingRef.current && Number.isFinite(el.duration) && el.duration > 0) {
            setCurrentTime(el.currentTime);
            setDuration(el.duration);
          }
        }}
        onEnded={() => {
          nextTrack(true);
        }}
      />
    </div>
  );
}
