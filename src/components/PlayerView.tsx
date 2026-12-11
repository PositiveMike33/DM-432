import React from 'react';
import {
  Download,
  Heart,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Settings,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import {BackendMode, PlaylistTab, RepeatMode, SleepTimerMinutes, Track} from '../types/music';
import {formatTime} from '../services/localTrackStore';
import {SleepTimerControl} from './SleepTimerControl';

interface PlayerViewProps {
  tracks: Track[];
  displayedTracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  isLoadingTracks: boolean;
  isRefreshing: boolean;
  currentTime: number;
  duration: number;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  activeTab: PlaylistTab;
  favoriteCount: number;
  isFavorite: (trackId: string) => boolean;
  sleepTimerMinutes: SleepTimerMinutes | null;
  sleepRemainingSeconds: number;
  isSleepMenuOpen: boolean;
  showInstallButton: boolean;
  backendMode: BackendMode;
  onSelectTrack: (track: Track) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSeekInput: (percent: number) => void;
  onSeekCommit: (percent: number) => void;
  onRefresh: () => void;
  onChangeTab: (tab: PlaylistTab) => void;
  onToggleFavorite: (trackId: string) => void;
  onToggleSleepMenu: () => void;
  onCloseSleepMenu: () => void;
  onSelectSleepMinutes: (minutes: SleepTimerMinutes) => void;
  onCancelSleepTimer: () => void;
  onOpenInstall: () => void;
  onOpenAdmin: () => void;
}

export const PlayerView: React.FC<PlayerViewProps> = ({
  tracks,
  displayedTracks,
  currentTrack,
  isPlaying,
  isLoadingTracks,
  isRefreshing,
  currentTime,
  duration,
  isShuffle,
  repeatMode,
  activeTab,
  favoriteCount,
  isFavorite,
  sleepTimerMinutes,
  sleepRemainingSeconds,
  isSleepMenuOpen,
  showInstallButton,
  backendMode,
  onSelectTrack,
  onTogglePlay,
  onPrev,
  onNext,
  onToggleShuffle,
  onCycleRepeat,
  onSeekInput,
  onSeekCommit,
  onRefresh,
  onChangeTab,
  onToggleFavorite,
  onToggleSleepMenu,
  onCloseSleepMenu,
  onSelectSleepMinutes,
  onCancelSleepTimer,
  onOpenInstall,
  onOpenAdmin,
}) => {
  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const nextTrackNumber = String(tracks.length + 1).padStart(2, '0');
  const currentIsFavorite = currentTrack ? isFavorite(currentTrack.id) : false;

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col px-5 pb-[calc(var(--safe-bottom)+28px)] pt-[calc(var(--safe-top)+18px)] lg:px-10">
      {/* Top Bar — Clean 3-zone mobile-first & desktop header */}
      <header className="mb-6 flex items-center justify-between gap-4 border-b border-white/10 pb-4 lg:mb-10">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-white whitespace-nowrap sm:text-3xl">
            Daniel{' '}
            <span className="bg-gradient-to-r from-[#FCD116] to-[#FFBE3B] bg-clip-text text-transparent">
              Marroquin
            </span>
          </h1>
          <p className="mt-0.5 text-xs text-[#B8C7E0]">
            🇨🇴 Colombia · Colección Instrumental 432 Hz
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {showInstallButton && (
            <button
              type="button"
              onClick={onOpenInstall}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FCD116] to-[#FF9F1C] px-3.5 py-2 text-xs font-extrabold text-[#0A1530] shadow-md shadow-[#FCD116]/25 transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Instalar App</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label="Accéder à l'espace Admin"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-[#DBEAFE] transition-colors hover:border-[#FCD116]/45 hover:text-[#FCD116] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Admin</span>
          </button>
        </div>
      </header>

      {/* Main Content: Single column on mobile, balanced 2-column grid on desktop */}
      <main className="grid flex-1 grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Left Column: Now Playing Artwork + Progress + Transport + Sleep Timer */}
        <section
          aria-label="Reproduciendo ahora"
          className="flex flex-col items-center lg:sticky lg:top-8 lg:col-span-5 lg:rounded-3xl lg:border lg:border-[#FCD116]/20 lg:bg-[#101F40]/60 lg:p-7 lg:backdrop-blur-md"
        >
          {/* Sunlit Colombian DM Artwork */}
          <div
            className={`relative h-52 w-52 transition-transform duration-300 sm:h-56 sm:w-56 ${
              isPlaying ? 'scale-[1.03]' : 'scale-100'
            }`}
          >
            <div className="relative grid h-full w-full place-items-center overflow-hidden rounded-[28px] bg-gradient-to-br from-[#FCD116] via-[#FF9F1C] via-60% to-[#2563EB] p-[3px] shadow-[0_20px_44px_rgba(0,0,0,0.55),0_0_36px_rgba(252,209,22,0.22)]">
              <div
                className={`pointer-events-none absolute -inset-1/4 bg-[radial-gradient(circle,rgba(252,209,22,0.38)_0%,transparent_60%)] ${
                  isPlaying ? 'animate-sun-pulse' : 'opacity-55'
                }`}
              />
              <div className="relative z-10 flex h-full w-full flex-col items-center justify-center rounded-[25px] bg-gradient-to-b from-[#0E1E42]/95 to-[#0A142C]/98">
                <span className="mb-1 text-2xl leading-none" aria-hidden="true">
                  🇨🇴
                </span>
                <span className="font-display bg-gradient-to-b from-[#FFF5B8] via-[#FCD116] to-[#FF9F1C] bg-clip-text text-[58px] leading-none font-extrabold tracking-tight text-transparent">
                  DM
                </span>
                <span className="mt-2 text-[11px] font-semibold tracking-[0.18em] text-[#DBEAFE] uppercase">
                  432 Hz · Instrumental
                </span>
              </div>
            </div>
          </div>

          {/* Current Track Title + Favorite Quick Button */}
          <div className="mt-5 w-full text-center">
            <div className="flex items-center justify-center gap-2">
              <h2 className="font-display truncate text-xl font-extrabold text-white">
                {isLoadingTracks
                  ? 'Cargando canciones...'
                  : currentTrack?.titre || 'En espera de tus canciones MP3'}
              </h2>
              {currentTrack && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(currentTrack.id)}
                  aria-label={
                    currentIsFavorite ? 'Quitar de favoritas' : 'Guardar en favoritas'
                  }
                  aria-pressed={currentIsFavorite}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90 cursor-pointer ${
                    currentIsFavorite
                      ? 'text-[#FF4D5A]'
                      : 'text-[#B8C7E0] hover:text-white'
                  }`}
                >
                  <Heart
                    className="h-5 w-5"
                    fill={currentIsFavorite ? 'currentColor' : 'none'}
                  />
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-[#B8C7E0]">
              Daniel Marroquin · Colección Instrumental 432 Hz
            </p>
          </div>

          {/* Progress Scrubber */}
          <div className="mt-5 w-full">
            <input
              type="range"
              min={0}
              max={100}
              step={0.1}
              value={progressPercent}
              onChange={(e) => onSeekInput(parseFloat(e.target.value))}
              onMouseUp={(e) =>
                onSeekCommit(parseFloat((e.target as HTMLInputElement).value))
              }
              onTouchEnd={(e) =>
                onSeekCommit(parseFloat((e.target as HTMLInputElement).value))
              }
              onKeyUp={(e) =>
                onSeekCommit(parseFloat((e.target as HTMLInputElement).value))
              }
              aria-label="Progreso de reproducción"
              className="dm-progress"
              style={{
                background: `linear-gradient(to right, #FCD116 0%, #FF9F1C ${progressPercent}%, rgba(255, 255, 255, 0.18) ${progressPercent}%)`,
              }}
            />
            <div className="mt-2 flex justify-between text-xs font-medium tabular-nums text-[#B8C7E0]">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Main Transport Controls */}
          <div className="mt-4 flex w-full items-center justify-between px-1">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label="Aleatorio"
              aria-pressed={isShuffle}
              className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90 cursor-pointer ${
                isShuffle ? 'text-[#FCD116]' : 'text-[#B8C7E0] hover:text-white'
              }`}
            >
              <Shuffle className="h-5 w-5" />
              {isShuffle && (
                <span className="absolute bottom-1 h-1.5 w-1.5 rounded-full bg-[#FCD116]" />
              )}
            </button>

            <button
              type="button"
              onClick={onPrev}
              aria-label="Canción anterior"
              className="flex h-12 w-12 items-center justify-center rounded-full text-white transition-transform active:scale-90 cursor-pointer"
            >
              <SkipBack className="h-7 w-7 fill-current" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!currentTrack}
              aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
              className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-gradient-to-br from-[#FCD116] to-[#FF9F1C] text-[#0A1530] shadow-[0_12px_28px_rgba(252,209,22,0.42)] transition-transform active:scale-92 disabled:opacity-45 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="h-8 w-8 fill-current" />
              ) : (
                <Play className="ml-0.5 h-8 w-8 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Canción siguiente"
              className="flex h-12 w-12 items-center justify-center rounded-full text-white transition-transform active:scale-90 cursor-pointer"
            >
              <SkipForward className="h-7 w-7 fill-current" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={
                repeatMode === 'none'
                  ? 'Repetir desactivado'
                  : repeatMode === 'all'
                    ? 'Repetir lista'
                    : 'Repetir una canción'
              }
              className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90 cursor-pointer ${
                repeatMode !== 'none'
                  ? 'text-[#FCD116]'
                  : 'text-[#B8C7E0] hover:text-white'
              }`}
            >
              <Repeat className="h-5 w-5" />
              {repeatMode === 'one' && (
                <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#FCD116] text-[9px] font-extrabold text-[#0A1530]">
                  1
                </span>
              )}
              {repeatMode !== 'none' && (
                <span className="absolute bottom-1 h-1.5 w-1.5 rounded-full bg-[#FCD116]" />
              )}
            </button>
          </div>

          {/* Sleep Timer Control */}
          <div className="mt-5 flex w-full items-center justify-center border-t border-white/10 pt-4">
            <SleepTimerControl
              activeMinutes={sleepTimerMinutes}
              remainingSeconds={sleepRemainingSeconds}
              isOpen={isSleepMenuOpen}
              onToggleOpen={onToggleSleepMenu}
              onClose={onCloseSleepMenu}
              onSelectMinutes={onSelectSleepMinutes}
              onCancelTimer={onCancelSleepTimer}
            />
          </div>
        </section>

        {/* Right Column: Segmented Playlist / Favorites Tabs + Tracklist + Live Growing Collection Card */}
        <section
          aria-label="Lista de canciones"
          className="flex flex-col gap-4 lg:col-span-7"
        >
          {/* Playlist Header: Segmented Tabs + Refresh Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-3">
            <div
              role="tablist"
              aria-label="Filtrar lista de canciones"
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#070F22]/75 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'all'}
                onClick={() => onChangeTab('all')}
                className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-[#FCD116] text-[#0A1530]'
                    : 'text-[#B8C7E0] hover:text-white'
                }`}
              >
                Todas{' '}
                <span className="ml-1 tabular-nums opacity-85">({tracks.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'favorites'}
                onClick={() => onChangeTab('favorites')}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'favorites'
                    ? 'bg-[#FCD116] text-[#0A1530]'
                    : 'text-[#B8C7E0] hover:text-white'
                }`}
              >
                <Heart
                  className="h-3.5 w-3.5"
                  fill={activeTab === 'favorites' ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span>Favoritas</span>
                <span className="tabular-nums opacity-85">({favoriteCount})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Buscar nuevas canciones"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#FCD116]/35 bg-[#FCD116]/12 px-3.5 py-2 text-xs font-bold text-[#FCD116] transition-colors hover:bg-[#FCD116]/20 active:scale-95 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isRefreshing ? 'Buscando...' : 'Actualizar'}</span>
            </button>
          </div>

          {/* Track List or Empty States */}
          {activeTab === 'all' && tracks.length === 0 && !isLoadingTracks ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-10 text-center">
              <h3 className="font-display text-base font-bold text-white">
                Playlist lista para tus archivos MP3
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-[#B8C7E0]">
                Aún no hay pistas cargadas. Agrega tus MP3 desde Admin y aparecerán aquí al
                instante.
              </p>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-gradient-to-r from-[#FCD116] to-[#FF9F1C] px-4 py-2 text-xs font-extrabold text-[#0A1530] transition-transform active:scale-95 cursor-pointer"
              >
                Agregar mis MP3 en Admin
              </button>
            </div>
          ) : activeTab === 'favorites' && displayedTracks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF4D5A]/15 text-[#FF4D5A]">
                <Heart className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-bold text-white">
                Aún no tienes canciones favoritas
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-[#B8C7E0]">
                Toca el ícono del corazón junto a cualquier canción para guardarla aquí y escucharla
                siempre a mano.
              </p>
              <button
                type="button"
                onClick={() => onChangeTab('all')}
                className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#FCD116] px-4 py-2 text-xs font-extrabold text-[#0A1530] transition-transform active:scale-95 cursor-pointer"
              >
                Ver todas las canciones
              </button>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {displayedTracks.map((track, idx) => {
                const isActive = currentTrack?.id === track.id;
                const fav = isFavorite(track.id);
                const originalIndex = tracks.findIndex((t) => t.id === track.id);
                const displayNumber = String(
                  (originalIndex >= 0 ? originalIndex : idx) + 1,
                ).padStart(2, '0');

                return (
                  <li key={track.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectTrack(track)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectTrack(track);
                        }
                      }}
                      className={`group flex min-h-[64px] w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FCD116] ${
                        isActive
                          ? 'border-[#FCD116]/50 bg-gradient-to-r from-[#FCD116]/18 to-[#2563EB]/20'
                          : 'border-white/[0.06] bg-white/[0.04] hover:border-white/15 hover:bg-white/[0.08]'
                      }`}
                    >
                      {/* Index or Equalizer */}
                      <span
                        className={`flex w-7 shrink-0 items-center justify-center text-xs font-bold tabular-nums ${
                          isActive ? 'text-[#FCD116]' : 'text-[#B8C7E0]'
                        }`}
                      >
                        {isActive && isPlaying ? (
                          <span
                            className="inline-flex h-4 items-end gap-[2.5px]"
                            aria-hidden="true"
                          >
                            <i className="eq-bar block h-4 w-[3px] rounded-full bg-[#FCD116]" />
                            <i className="eq-bar eq-bar-2 block h-4 w-[3px] rounded-full bg-[#FF9F1C]" />
                            <i className="eq-bar eq-bar-3 block h-4 w-[3px] rounded-full bg-[#FF4D5A]" />
                          </span>
                        ) : (
                          displayNumber
                        )}
                      </span>

                      {/* Track Info */}
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate text-[15px] font-semibold ${
                            isActive ? 'text-[#FCD116]' : 'text-white'
                          }`}
                        >
                          {track.titre}
                        </div>
                        <div className="mt-0.5 text-xs text-[#B8C7E0]">
                          Instrumental · 432 Hz
                          {track.source === 'supabase'
                            ? ' · En vivo'
                            : track.source === 'local-upload'
                              ? ' · MP3'
                              : ''}
                        </div>
                      </div>

                      {/* Duration */}
                      <span className="shrink-0 text-xs font-medium tabular-nums text-[#B8C7E0]">
                        {track.duree || '--:--'}
                      </span>

                      {/* Bookmark / Heart Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(track.id);
                        }}
                        aria-label={
                          fav
                            ? `Quitar ${track.titre} de favoritas`
                            : `Guardar ${track.titre} en favoritas`
                        }
                        aria-pressed={fav}
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-150 active:scale-90 cursor-pointer ${
                          fav
                            ? 'text-[#FF4D5A]'
                            : 'text-[#B8C7E0]/65 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Heart
                          className="h-5 w-5"
                          fill={fav ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Growing Collection Proof Card in Spanish */}
          {activeTab === 'all' && (
            <div
              aria-label="Próximas canciones"
              className="mt-2 rounded-2xl border border-dashed border-[#FCD116]/45 bg-gradient-to-br from-[#FCD116]/12 to-[#CE1126]/12 p-4"
            >
              <div className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-[#FCD116]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Colección en crecimiento ·{' '}
                  {backendMode === 'supabase' ? 'Conectada en vivo' : 'Lista para crecer'}
                </span>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#FCD116]/40 bg-[#FCD116]/18 text-xs font-extrabold tabular-nums text-[#FCD116]">
                  {nextTrackNumber}
                </span>
                <div>
                  <div className="text-sm font-bold text-white">
                    Próximo tema instrumental en camino... 🇨🇴🔥
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#B8C7E0]">
                    Esta app está conectada en directo: empiezas con estas canciones y muy pronto
                    iré añadiendo nuevos títulos aquí mismo. ¡Cada vez que abras la app o toques{' '}
                    <strong className="text-[#FCD116]">Actualizar</strong>, aparecerán solos!
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Quiet Footer with Quick Admin Access */}
      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-[#B8C7E0]">
        <span>Daniel Marroquin · Edición Especial 432 Hz</span>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="font-semibold text-[#FCD116] underline-offset-4 hover:underline cursor-pointer"
        >
          Espace Admin (Ajouter des MP3) →
        </button>
      </footer>
    </div>
  );
};
