import React, {useState} from 'react';
import {Check, Copy, Download, Share, X} from 'lucide-react';

interface InstallModalProps {
  isOpen: boolean;
  isInAppBrowser: boolean;
  canPromptNative: boolean;
  onClose: () => void;
  onNativeInstall: () => Promise<boolean>;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  isOpen,
  isInAppBrowser,
  canPromptNative,
  onClose,
  onNativeInstall,
}) => {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'fallback'>('idle');

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 2600);
    } catch {
      setCopyState('fallback');
    }
  };

  const handleNativeInstall = async () => {
    const accepted = await onNativeInstall();
    if (accepted) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#050B1A]/80 p-4 backdrop-blur-md sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border border-[#FCD116]/40 bg-gradient-to-b from-[#13254F] to-[#0B1633] p-5 shadow-2xl shadow-black/80"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="colombia-ribbon mb-4 h-1 w-full rounded-full" aria-hidden="true" />

        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#FCD116]">
              🇨🇴 Para Daniel Marroquin · iPhone &amp; PWA
            </p>
            <h2
              id="install-modal-title"
              className="mt-1 font-display text-xl font-extrabold text-white"
              style={{textWrap: 'balance'}}
            >
              {isInAppBrowser
                ? '¡Ábrelo en Safari para instalar!'
                : 'Instala Daniel Marroquin en tu teléfono'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía de instalación"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#B8C7E0] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-5 text-sm leading-relaxed text-[#B8C7E0]">
          {isInAppBrowser
            ? 'Estás abriendo tu app desde Messenger. Sigue estos 3 pasos rápidos para tener Daniel Marroquin en tu iPhone:'
            : 'Guárdala en tu pantalla de inicio para escuchar con pantalla bloqueada, AirPods y recibir automáticamente los próximos temas:'}
        </p>

        {canPromptNative ? (
          <div className="mb-5 rounded-2xl border border-[#FCD116]/25 bg-white/[0.04] p-4">
            <p className="mb-3 text-sm text-white">
              Tu navegador permite la instalación directa en un solo toque.
            </p>
            <button
              type="button"
              onClick={handleNativeInstall}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FCD116] to-[#FF9F1C] px-4 py-3 text-sm font-extrabold text-[#0A1530] shadow-lg shadow-[#FCD116]/25 transition-transform active:scale-[0.98] cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Instalar aplicación ahora
            </button>
          </div>
        ) : isInAppBrowser ? (
          <ol className="mb-5 space-y-3.5 text-sm leading-relaxed text-white">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FCD116] to-[#FF9F1C] text-xs font-extrabold text-[#0A1530]">
                1
              </span>
              <span>
                Toca los tres puntos <strong className="text-[#FCD116]">(⋯)</strong> o el ícono de{' '}
                <strong className="text-[#FCD116]">Safari (🧭)</strong> abajo a la derecha en Messenger.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FCD116] to-[#FF9F1C] text-xs font-extrabold text-[#0A1530]">
                2
              </span>
              <span>
                Selecciona <strong className="text-[#FCD116]">«Abrir en Safari»</strong> (o{' '}
                <em>Abrir en navegador externo</em>).
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FCD116] to-[#FF9F1C] text-xs font-extrabold text-[#0A1530]">
                3
              </span>
              <span>
                Una vez en Safari, toca <strong className="text-[#FCD116]">Compartir</strong> y elige{' '}
                <strong className="text-[#FCD116]">«Añadir a la pantalla de inicio»</strong>.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="mb-5 space-y-3.5 text-sm leading-relaxed text-white">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FCD116] to-[#FF9F1C] text-xs font-extrabold text-[#0A1530]">
                1
              </span>
              <span>
                Toca el botón <strong className="text-[#FCD116]">Compartir</strong>{' '}
                <Share className="mx-0.5 inline h-4 w-4 align-text-bottom text-[#FCD116]" aria-hidden="true" />{' '}
                en la barra inferior de Safari.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FCD116] to-[#FF9F1C] text-xs font-extrabold text-[#0A1530]">
                2
              </span>
              <span>
                Desliza hacia abajo y toca{' '}
                <strong className="text-[#FCD116]">«Añadir a la pantalla de inicio»</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FCD116] to-[#FF9F1C] text-xs font-extrabold text-[#0A1530]">
                3
              </span>
              <span>
                Toca <strong className="text-[#FCD116]">«Añadir»</strong> arriba a la derecha. ¡Listo
                para disfrutar con pantalla bloqueada y AirPods!
              </span>
            </li>
          </ol>
        )}

        {copyState === 'fallback' && (
          <div className="mb-3 rounded-xl border border-white/15 bg-[#070F22] p-2.5 text-xs text-[#B8C7E0]">
            <p className="mb-1 font-semibold text-white">Copia este enlace manualmente:</p>
            <code className="block break-all text-[#FCD116]">{window.location.href}</code>
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {isInAppBrowser && (
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.07] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-white/12 cursor-pointer"
            >
              {copyState === 'copied' ? (
                <>
                  <Check className="h-4 w-4 text-[#FCD116]" aria-hidden="true" />
                  ¡Enlace copiado! Pégalo en Safari
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copiar enlace para abrir en Safari
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#FCD116] to-[#FF9F1C] px-4 py-3 text-sm font-extrabold text-[#0A1530] shadow-lg shadow-[#FCD116]/25 transition-transform active:scale-[0.98] cursor-pointer"
          >
            ¡Perfecto, escuchar ahora!
          </button>
        </div>
      </div>
    </div>
  );
};
