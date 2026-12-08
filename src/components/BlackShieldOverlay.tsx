import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { EscapeMode, TrapLevel } from '../types';

interface BlackShieldOverlayProps {
  isOpen: boolean;
  escapeMode: EscapeMode;
  shakeEnabled: boolean;
  trapLevel: TrapLevel;
  onTripleTapTrigger: () => void;
  onShakeTrigger: () => void;
  onExit: () => void;
}

export const BlackShieldOverlay: React.FC<BlackShieldOverlayProps> = ({
  isOpen,
  escapeMode,
  shakeEnabled,
  trapLevel,
  onTripleTapTrigger,
  onShakeTrigger,
  onExit,
}) => {
  const tapTimestampsRef = useRef<number[]>([]);
  const lastShakeRef = useRef<number>(0);
  const shakeCountRef = useRef<number>(0);
  const [tapFeedbackCount, setTapFeedbackCount] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      tapTimestampsRef.current = [];
      setTapFeedbackCount(0);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onExit]);

  useEffect(() => {
    if (!isOpen || !shakeEnabled || typeof window === 'undefined') return;

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc) return;
      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 0;
      const magnitude = Math.sqrt(x * x + y * y + z * z);

      // Quick flick above ~21 m/s^2 twice within 900ms triggers escape
      if (magnitude > 21) {
        const now = Date.now();
        if (now - lastShakeRef.current < 900 && now - lastShakeRef.current > 140) {
          shakeCountRef.current += 1;
        } else if (now - lastShakeRef.current >= 900) {
          shakeCountRef.current = 1;
        }
        lastShakeRef.current = now;

        if (shakeCountRef.current >= 2) {
          shakeCountRef.current = 0;
          onShakeTrigger();
        }
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [isOpen, shakeEnabled, onShakeTrigger]);

  if (!isOpen) return null;

  const handleSurfaceClick = () => {
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t <= 1500);
    recent.push(now);
    tapTimestampsRef.current = recent;
    setTapFeedbackCount(recent.length);

    if (recent.length >= 3) {
      tapTimestampsRef.current = [];
      setTapFeedbackCount(0);
      onTripleTapTrigger();
    }
  };

  return (
    <div
      data-testid="black-shield-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Stealth Lock-Screen Shield"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#000000] select-none"
      onClick={handleSurfaceClick}
    >
      <div className="flex items-start justify-between p-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onExit();
          }}
          aria-label="Exit Party Shield"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-zinc-700 opacity-30 transition-opacity hover:bg-zinc-900 hover:text-zinc-300 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-emerald-500"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <span className="sr-only">
          Shield active. Triple-tap anywhere within 1.5 seconds to launch {escapeMode}. Current trap pressure: {trapLevel}.
        </span>
      </div>

      {/* Nearly invisible dim whisper only on tap feedback so user knows taps register without lighting up the room */}
      <div className="pointer-events-none flex flex-col items-center justify-center px-6 pb-10 text-center">
        {tapFeedbackCount > 0 && (
          <p className="font-mono-tabular text-[11px] tracking-wider text-zinc-800">
            {tapFeedbackCount}/3
          </p>
        )}
      </div>
    </div>
  );
};
