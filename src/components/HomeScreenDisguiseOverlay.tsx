import React, { useEffect, useRef, useState } from 'react';
import {
  Battery,
  Calculator,
  Calendar,
  Camera,
  Clock,
  CloudSun,
  Compass,
  FileText,
  Folder,
  Glasses,
  MapPin,
  Settings,
  Signal,
  Users,
  Wifi,
} from 'lucide-react';
import type { EscapeMode, TrapLevel } from '../types';

interface HomeScreenDisguiseOverlayProps {
  isOpen: boolean;
  escapeMode: EscapeMode;
  shakeEnabled: boolean;
  trapLevel: TrapLevel;
  onTripleTapTrigger: () => void;
  onShakeTrigger: () => void;
  onUnlockApp: () => void;
}

const UTILITY_APPS = [
  { id: 'clock', label: 'Clock', Icon: Clock, tint: 'bg-sky-500/20 text-sky-300 border-sky-400/30' },
  { id: 'weather', label: 'Weather', Icon: CloudSun, tint: 'bg-amber-500/20 text-amber-300 border-amber-400/30' },
  { id: 'calc', label: 'Agasa Calc', Icon: Calculator, tint: 'bg-zinc-800 text-sky-300 border-zinc-700' },
  { id: 'notes', label: 'Case Notes', Icon: FileText, tint: 'bg-sky-500/20 text-sky-200 border-sky-400/30' },
  { id: 'calendar', label: 'Calendar', Icon: Calendar, tint: 'bg-rose-500/20 text-rose-300 border-rose-400/30' },
  { id: 'camera', label: 'Camera', Icon: Camera, tint: 'bg-zinc-800 text-zinc-200 border-zinc-700' },
  { id: 'files', label: 'Files', Icon: Folder, tint: 'bg-sky-500/15 text-sky-300 border-sky-400/25' },
  { id: 'maps', label: 'Beika Maps', Icon: MapPin, tint: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30' },
  { id: 'compass', label: 'Compass', Icon: Compass, tint: 'bg-zinc-800 text-sky-200 border-zinc-700' },
  { id: 'contacts', label: 'Contacts', Icon: Users, tint: 'bg-sky-500/20 text-sky-300 border-sky-400/30' },
  { id: 'settings', label: 'Settings', Icon: Settings, tint: 'bg-zinc-800 text-zinc-300 border-zinc-700' },
];

export const HomeScreenDisguiseOverlay: React.FC<HomeScreenDisguiseOverlayProps> = ({
  isOpen,
  escapeMode,
  shakeEnabled,
  trapLevel,
  onTripleTapTrigger,
  onShakeTrigger,
  onUnlockApp,
}) => {
  const tapTimestampsRef = useRef<number[]>([]);
  const lastShakeRef = useRef<number>(0);
  const shakeCountRef = useRef<number>(0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!isOpen) {
      tapTimestampsRef.current = [];
      return;
    }
    setNow(new Date());
    const clockTimer = window.setInterval(() => setNow(new Date()), 15_000);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onUnlockApp();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearInterval(clockTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onUnlockApp]);

  useEffect(() => {
    if (!isOpen || !shakeEnabled || typeof window === 'undefined') return;

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc) return;
      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 0;
      const magnitude = Math.sqrt(x * x + y * y + z * z);

      if (magnitude > 21) {
        const ts = Date.now();
        if (ts - lastShakeRef.current < 900 && ts - lastShakeRef.current > 140) {
          shakeCountRef.current += 1;
        } else if (ts - lastShakeRef.current >= 900) {
          shakeCountRef.current = 1;
        }
        lastShakeRef.current = ts;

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

  const registerStealthTap = () => {
    const ts = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => ts - t <= 1500);
    recent.push(ts);
    tapTimestampsRef.current = recent;

    if (recent.length >= 3) {
      tapTimestampsRef.current = [];
      onTripleTapTrigger();
    }
  };

  const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateString = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div
      data-testid="home-disguise-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Disguised Phone Home Screen"
      onClick={registerStealthTap}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-gradient-to-b from-[#0C192C] via-[#0B1220] to-[#080B12] px-5 pt-3 pb-6 text-zinc-100 select-none"
    >
      {/* Simulated Phone Status Bar */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between text-xs font-medium text-zinc-300">
        <span className="font-mono-tabular">{timeString}</span>
        <div className="flex items-center gap-2 text-zinc-300">
          <Signal className="h-3.5 w-3.5" aria-hidden="true" />
          <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="flex items-center gap-1 font-mono-tabular">
            84%
            <Battery className="h-4 w-4 text-sky-300" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Main Home Screen Content */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between py-6">
        {/* Clock & Weather Widget */}
        <div className="rounded-3xl border border-sky-400/15 bg-white/[0.04] p-5 backdrop-blur-md">
          <p className="font-mono-tabular text-4xl font-bold tracking-tight text-white">
            {timeString}
          </p>
          <p className="mt-1 text-sm text-sky-200/80">{dateString}</p>
          <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-zinc-300">
            <span>Beika Ward · 21°C Clear</span>
            <span className="text-sky-300">No upcoming alarms</span>
          </div>
        </div>

        {/* 4x3 App Launcher Grid (3 quick taps anywhere fires escape; Glasses/DB Badge unlocks) */}
        <div className="grid grid-cols-4 gap-x-3 gap-y-5 py-4">
          {UTILITY_APPS.map(({ id, label, Icon, tint }) => (
            <button
              key={id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                registerStealthTap();
              }}
              className="flex flex-col items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-sky-300"
            >
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-2xl border shadow-sm transition-transform active:scale-95 ${tint}`}
              >
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="max-w-[68px] truncate text-[11px] font-medium text-zinc-300">
                {label}
              </span>
            </button>
          ))}

          {/* Secret Conan Detective Glasses Icon -> Unlocks back to 1..2..3..Swoosh! */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUnlockApp();
            }}
            aria-label="Unlock Spy Dashboard"
            className="flex flex-col items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-sky-300"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-400/50 bg-sky-400/20 text-sky-300 shadow-sm transition-transform hover:bg-sky-400/30 active:scale-95">
              <Glasses className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="max-w-[68px] truncate text-[11px] font-medium text-sky-300">
              DB Tracker
            </span>
          </button>
        </div>

        {/* Bottom Dock */}
        <div className="flex items-center justify-between rounded-3xl border border-white/10 bg-white/[0.04] px-5 py-3 backdrop-blur-md">
          <span className="text-xs text-zinc-400">
            Triple-tap anywhere to fire {escapeMode === 'fake-call' ? 'Call' : 'WhatsApp'}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUnlockApp();
            }}
            className="min-h-[36px] rounded-xl bg-sky-300 px-3 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-sky-200 whitespace-nowrap"
          >
            Unlock
          </button>
        </div>
      </div>

      <span className="sr-only">
        Home screen disguise active. Trap level: {trapLevel}. Triple-tap anywhere within 1.5s to trigger escape.
      </span>
    </div>
  );
};
