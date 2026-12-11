import React, {useEffect, useRef} from 'react';
import {Check, Moon, X} from 'lucide-react';
import {SleepTimerMinutes} from '../types/music';
import {formatTime} from '../services/localTrackStore';

const TIMER_OPTIONS: SleepTimerMinutes[] = [15, 30, 45, 60];

interface SleepTimerControlProps {
  activeMinutes: SleepTimerMinutes | null;
  remainingSeconds: number;
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onSelectMinutes: (minutes: SleepTimerMinutes) => void;
  onCancelTimer: () => void;
}

export const SleepTimerControl: React.FC<SleepTimerControlProps> = ({
  activeMinutes,
  remainingSeconds,
  isOpen,
  onToggleOpen,
  onClose,
  onSelectMinutes,
  onCancelTimer,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const isActive = activeMinutes !== null && remainingSeconds > 0;

  return (
    <div ref={containerRef} className="relative flex justify-center">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="Temporizador de sueño"
        className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FCD116] whitespace-nowrap shrink-0 cursor-pointer ${
          isActive
            ? 'border-[#FCD116]/60 bg-[#FCD116]/15 text-[#FCD116]'
            : 'border-white/12 bg-white/[0.04] text-[#B8C7E0] hover:border-white/25 hover:text-white'
        }`}
      >
        <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {isActive ? (
          <span className="tabular-nums">Temporizador · {formatTime(remainingSeconds)}</span>
        ) : (
          <span>Temporizador</span>
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Opciones del temporizador de sueño"
          className="absolute bottom-full left-1/2 z-40 mb-3 w-64 -translate-x-1/2 rounded-2xl border border-[#FCD116]/35 bg-[#102046]/95 p-3 shadow-2xl shadow-black/70 backdrop-blur-xl"
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-xs font-bold tracking-wide text-white">
              Temporizador de sueño
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar menú del temporizador"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B8C7E0] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mb-3 px-1 text-[11px] leading-relaxed text-[#B8C7E0]">
            Pausa el audio automáticamente y limpia los controles de pantalla al terminar.
          </p>

          <div className="grid grid-cols-2 gap-2">
            {TIMER_OPTIONS.map((mins) => {
              const selected = activeMinutes === mins && isActive;
              return (
                <button
                  key={mins}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => onSelectMinutes(mins)}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-bold tabular-nums transition-all duration-150 cursor-pointer ${
                    selected
                      ? 'border-[#FCD116] bg-gradient-to-br from-[#FCD116] to-[#FF9F1C] text-[#0A1530]'
                      : 'border-white/10 bg-white/[0.05] text-white hover:border-[#FCD116]/45 hover:bg-white/10'
                  }`}
                >
                  {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{mins} min</span>
                </button>
              );
            })}
          </div>

          {isActive && (
            <button
              type="button"
              role="menuitem"
              onClick={onCancelTimer}
              className="mt-2.5 flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#FF4D5A]/35 bg-[#CE1126]/15 px-3 py-2 text-xs font-bold text-[#FF9EA6] transition-colors hover:bg-[#CE1126]/25 cursor-pointer"
            >
              Desactivar temporizador
            </button>
          )}
        </div>
      )}
    </div>
  );
};
