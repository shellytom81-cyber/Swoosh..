import React, { useEffect, useState } from 'react';
import { Grid3X3, MicOff, Phone, PhoneOff, Volume2 } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

interface FakeCallOverlayProps {
  isOpen: boolean;
  callerName: string;
  callerLabel: string;
  voiceMessage: string;
  onEnd: () => void;
}

function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FakeCallOverlay: React.FC<FakeCallOverlayProps> = ({
  isOpen,
  callerName,
  callerLabel,
  voiceMessage,
  onEnd,
}) => {
  const [phase, setPhase] = useState<'ringing' | 'connected'>('ringing');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      audioEngine.stopRingtone();
      audioEngine.stopSimulatedVoiceCall();
      setPhase('ringing');
      setElapsedSec(0);
      setMuted(false);
      setSpeaker(false);
      return;
    }

    setPhase('ringing');
    setElapsedSec(0);
    audioEngine.startRingtone();

    let vibTimer: number | null = null;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([450, 250, 450, 900]);
        vibTimer = window.setInterval(() => {
          navigator.vibrate([450, 250, 450, 900]);
        }, 2200);
      } catch {
        // Ignore vibration permission errors
      }
    }

    return () => {
      audioEngine.stopRingtone();
      audioEngine.stopSimulatedVoiceCall();
      if (vibTimer !== null) {
        window.clearInterval(vibTimer);
      }
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(0);
        } catch {
          // Ignore
        }
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || phase !== 'connected') return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, phase]);

  if (!isOpen) return null;

  const handleAccept = () => {
    audioEngine.stopRingtone();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(0);
      } catch {
        // Ignore
      }
    }
    setPhase('connected');
    audioEngine.playSimulatedVoiceCall(callerName, voiceMessage);
  };

  const handleEnd = () => {
    audioEngine.stopRingtone();
    audioEngine.stopSimulatedVoiceCall();
    onEnd();
  };

  const initial = callerName.trim().charAt(0).toUpperCase() || 'M';

  return (
    <div
      data-testid="fake-call-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Fake phone call from ${callerName}`}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-gradient-to-b from-[#131B26] via-[#0B0E14] to-[#06070A] px-6 py-12 text-zinc-100"
    >
      <div className="mx-auto flex w-full max-w-sm flex-col items-center pt-6 text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full border border-zinc-700/70 bg-zinc-800/80 text-3xl font-bold text-zinc-100 shadow-xl">
          {initial}
        </div>
        <h2 className="mt-5 font-display text-3xl font-bold tracking-tight text-white">
          {callerName}
        </h2>
        <p className="mt-1.5 text-sm text-zinc-400">{callerLabel || 'Mobile'}</p>
        <p className="font-mono-tabular mt-4 text-sm font-medium text-sky-300">
          {phase === 'ringing' ? 'Incoming call...' : formatCallDuration(elapsedSec)}
        </p>

        {phase === 'connected' && (
          <div className="mt-6 w-full rounded-2xl border border-zinc-800 bg-zinc-900/70 px-4 py-3 text-left">
            <p className="text-xs font-medium text-zinc-400">Voice script prompt</p>
            <p className="mt-1 text-sm leading-relaxed text-zinc-200">&ldquo;{voiceMessage}&rdquo;</p>
          </div>
        )}
      </div>

      {phase === 'ringing' ? (
        <div className="mx-auto flex w-full max-w-xs items-center justify-between pb-6">
          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={handleEnd}
              aria-label="Decline Call"
              className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg transition-transform hover:bg-rose-400 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
            >
              <PhoneOff className="h-7 w-7" aria-hidden="true" />
            </button>
            <span className="text-xs font-medium text-zinc-300">Decline</span>
          </div>

          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={handleAccept}
              aria-label="Accept Call"
              className="flex h-16 w-16 items-center justify-center rounded-full bg-sky-300 text-slate-950 shadow-lg transition-transform hover:bg-sky-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
            >
              <Phone className="h-7 w-7" aria-hidden="true" />
            </button>
            <span className="text-xs font-medium text-zinc-300">Accept</span>
          </div>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-xs flex-col items-center gap-8 pb-6">
          <div className="grid w-full grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              aria-pressed={muted}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 text-xs transition-colors ${
                muted
                  ? 'border-zinc-500 bg-zinc-200 text-zinc-950'
                  : 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <MicOff className="h-5 w-5" aria-hidden="true" />
              <span>Mute</span>
            </button>

            <button
              type="button"
              onClick={() => audioEngine.playSimulatedVoiceCall(callerName, voiceMessage)}
              className="flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-2 text-xs text-zinc-300 transition-colors hover:bg-zinc-800"
            >
              <Grid3X3 className="h-5 w-5" aria-hidden="true" />
              <span>Replay Voice</span>
            </button>

            <button
              type="button"
              onClick={() => setSpeaker((v) => !v)}
              aria-pressed={speaker}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 text-xs transition-colors ${
                speaker
                  ? 'border-zinc-500 bg-zinc-200 text-zinc-950'
                  : 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
              <span>Speaker</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleEnd}
            aria-label="End Call"
            className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg transition-transform hover:bg-rose-400 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
          >
            <PhoneOff className="h-7 w-7" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
