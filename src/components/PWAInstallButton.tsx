import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onFallbackAction?: () => void;
  fallbackLabel?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onFallbackAction,
  fallbackLabel = 'Disguise Home',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sky-300 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS && !isInstalled) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-sky-400/40 bg-sky-400/15 px-3.5 py-2 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-400/25 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-[#12151B] p-6 shadow-2xl">
              <h3 id="ios-install-title" className="text-lg font-semibold text-zinc-100">
                Install 1..2..3..Swoosh! on iOS
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                1. Tap the <strong>Share</strong> icon in the Safari toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong> for instant offline access.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-xl bg-sky-300 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-200"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (onFallbackAction) {
    return (
      <button
        type="button"
        onClick={onFallbackAction}
        className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-sky-400/40 bg-sky-400/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-400/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 whitespace-nowrap shrink-0"
      >
        {fallbackLabel}
      </button>
    );
  }

  return null;
};
