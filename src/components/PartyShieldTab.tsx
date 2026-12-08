import React, { useState } from 'react';
import {
  Activity,
  Glasses,
  Mic,
  MicOff,
  Shield,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  AppSettings,
  EscapeMode,
  ShieldDisguiseMode,
  SituationAnalysis,
  TranscriptSegment,
} from '../types';

interface PartyShieldTabProps {
  settings: AppSettings;
  isOnline: boolean;
  isListening: boolean;
  speechSupported: boolean;
  micError: string | null;
  geminiNotice: string | null;
  transcriptSegments: TranscriptSegment[];
  analysis: SituationAnalysis;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleListening: () => void;
  onSimulateTranscript: (phrase: string) => void;
  onClearTranscript: () => void;
  onActivateShield: () => void;
  onRunSmartContextEscape: () => void;
}

const SAMPLE_PHRASES = [
  'Hey stay a bit longer, party barely started!',
  'Your lab submission deadline is tomorrow morning',
  'Come with us to the afterparty, everyone is going',
];

export const PartyShieldTab: React.FC<PartyShieldTabProps> = ({
  settings,
  isOnline,
  isListening,
  speechSupported,
  micError,
  geminiNotice,
  transcriptSegments,
  analysis,
  onUpdateSettings,
  onToggleListening,
  onSimulateTranscript,
  onClearTranscript,
  onActivateShield,
  onRunSmartContextEscape,
}) => {
  const [manualPhrase, setManualPhrase] = useState('');
  const [motionNotice, setMotionNotice] = useState<string | null>(null);

  const handleToggleShake = async () => {
    const next = !settings.shakeTriggerEnabled;
    if (next && typeof DeviceMotionEvent !== 'undefined') {
      const dm = DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof dm.requestPermission === 'function') {
        try {
          const perm = await dm.requestPermission();
          if (perm !== 'granted') {
            setMotionNotice('Motion permission was declined on this device.');
            return;
          }
        } catch {
          // Proceed on non-iOS browsers
        }
      }
    }
    setMotionNotice(null);
    onUpdateSettings({ shakeTriggerEnabled: next });
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = manualPhrase.trim();
    if (!clean) return;
    onSimulateTranscript(clean);
    setManualPhrase('');
  };

  const trapTone =
    analysis.trapLevel === 'High'
      ? 'text-rose-300 border-rose-500/40 bg-rose-500/10'
      : analysis.trapLevel === 'Medium'
        ? 'text-amber-300 border-amber-500/40 bg-amber-500/10'
        : 'text-sky-300 border-sky-400/30 bg-sky-400/10';

  const trapBarColor =
    analysis.trapLevel === 'High'
      ? 'bg-rose-500'
      : analysis.trapLevel === 'Medium'
        ? 'bg-amber-400'
        : 'bg-sky-300';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Column: Conan Spy Shield Hero + Triggers */}
      <div className="flex flex-col gap-6 lg:col-span-7">
        <section className="rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <span>Detective Boys Badge</span>
              <span aria-hidden="true">·</span>
              <span>Agasa Stealth Protocol</span>
            </div>
            <div className="flex items-center gap-1.5">
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  <span>Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>Offline</span>
                </>
              )}
            </div>
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl [text-wrap:balance]">
            Undercover exit shield in plain sight
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-400">
            Disguise your screen as an ordinary Beika smartphone home screen or a pure-black turned-off display. Triple-tap anywhere, flick your wrist, or speak your codeword to launch an instant escape.
          </p>

          {/* Disguise Surface Selector */}
          <div className="mt-5">
            <span className="block text-xs font-medium text-zinc-400">
              Shield Disguise Surface
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl border border-zinc-800 bg-[#090B0E] p-1">
              {(
                [
                  { id: 'home-screen', label: 'Home Screen Disguise' },
                  { id: 'black-screen', label: 'Black Lock-Screen' },
                ] as { id: ShieldDisguiseMode; label: string }[]
              ).map((option) => {
                const active = settings.disguiseMode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onUpdateSettings({ disguiseMode: option.id })}
                    className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                      active
                        ? 'bg-sky-400/20 text-sky-200 border border-sky-400/40'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Escape Mode Selector */}
          <div className="mt-4">
            <span className="block text-xs font-medium text-zinc-400">
              Escape Action on Trigger
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl border border-zinc-800 bg-[#090B0E] p-1">
              {(
                [
                  { id: 'whatsapp', label: 'Fake WhatsApp Alert' },
                  { id: 'fake-call', label: 'Bow-Tie Fake Call' },
                ] as { id: EscapeMode; label: string }[]
              ).map((option) => {
                const active = settings.defaultEscapeMode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onUpdateSettings({ defaultEscapeMode: option.id })}
                    className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                      active
                        ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {geminiNotice && (
            <p className="mt-3 text-xs text-amber-300" role="status">
              {geminiNotice}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onActivateShield}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2.5 rounded-xl bg-sky-300 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-200 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
            >
              <Shield className="h-5 w-5" aria-hidden="true" />
              <span>
                {settings.disguiseMode === 'home-screen'
                  ? 'Launch Home Disguise'
                  : 'Activate Black Shield'}
              </span>
            </button>

            <button
              type="button"
              onClick={onRunSmartContextEscape}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-sky-400/15 px-4 py-3 text-sm font-semibold text-sky-200 transition-colors hover:bg-sky-400/25"
            >
              <Sparkles className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <span>Instant Gemini Exit</span>
            </button>
          </div>
        </section>

        {/* Zero-Look Triggers Config */}
        <section className="rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            Gadget Triggers &amp; Codeword
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Triple-tap anywhere on the disguised screen within 1.5s, or enable wrist-shake and codeword detection.
          </p>

          <div className="mt-4 divide-y divide-zinc-800/80">
            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-medium text-zinc-200">Triple-Tap Stealth Surface</p>
                <p className="text-xs text-zinc-400">3 taps inside 1.5 seconds fires your exit</p>
              </div>
              <span className="text-xs font-semibold text-sky-300 whitespace-nowrap shrink-0">
                Always Active
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-medium text-zinc-200">Wrist-Shake Trigger</p>
                <p className="text-xs text-zinc-400">Quick double-flick via DeviceMotionEvent</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.shakeTriggerEnabled}
                aria-label="Toggle Wrist-Shake Trigger"
                onClick={handleToggleShake}
                className={`min-h-[44px] min-w-[68px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                  settings.shakeTriggerEnabled
                    ? 'border border-sky-400/40 bg-sky-400/20 text-sky-200'
                    : 'border border-zinc-800 bg-zinc-900 text-zinc-400'
                }`}
              >
                {settings.shakeTriggerEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-medium text-zinc-200">Launch in Home Disguise</p>
                <p className="text-xs text-zinc-400">
                  Open straight into the disguised Beika home screen on reload
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.startInDisguise}
                aria-label="Toggle Launch in Home Disguise"
                onClick={() =>
                  onUpdateSettings({ startInDisguise: !settings.startInDisguise })
                }
                className={`min-h-[44px] min-w-[68px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                  settings.startInDisguise
                    ? 'border border-sky-400/40 bg-sky-400/20 text-sky-200'
                    : 'border border-zinc-800 bg-zinc-900 text-zinc-400'
                }`}
              >
                {settings.startInDisguise ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          {motionNotice && (
            <p className="mt-2 text-xs text-rose-400">{motionNotice}</p>
          )}

          <div className="mt-4">
            <label
              htmlFor="codeword-input"
              className="block text-xs font-medium text-zinc-300"
            >
              Spoken Codeword Phrase
            </label>
            <input
              id="codeword-input"
              type="text"
              value={settings.codeword}
              onChange={(e) => onUpdateSettings({ codeword: e.target.value })}
              placeholder="e.g., Case closed for tonight"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-800 bg-[#090B0E] px-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
        </section>
      </div>

      {/* Right Column: Live Voice & Situation Analyzer + Gemini Intelligence */}
      <div className="flex flex-col gap-6 lg:col-span-5">
        <section className="rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-zinc-100">
                Kudo Situation Analyzer
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Rolling 25-second privacy buffer
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleListening}
              aria-pressed={isListening}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                isListening
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : 'bg-sky-300 text-slate-950 hover:bg-sky-200'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                  <span>Stop Mic</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  <span>Listen Live</span>
                </>
              )}
            </button>
          </div>

          {!speechSupported && (
            <p className="mt-3 text-xs text-amber-300">
              Live SpeechRecognition is unavailable in this browser; use the phrase simulator below to test the 25s rolling analyzer.
            </p>
          )}
          {micError && <p className="mt-3 text-xs text-rose-400">{micError}</p>}

          {/* Trap Meter */}
          <div className="mt-4 rounded-xl border border-zinc-800 bg-[#090B0E] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <Activity className="h-4 w-4 text-sky-300" aria-hidden="true" />
                <span>Trap Meter</span>
              </div>
              <span
                data-testid="trap-level-badge"
                className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${trapTone}`}
              >
                {analysis.trapLevel} Pressure
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className={`h-full transition-all duration-300 ${trapBarColor}`}
                style={{ width: `${Math.max(8, analysis.pressureScore)}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-zinc-400">
              <span>{analysis.label}</span>
              <span className="font-mono-tabular">{analysis.pressureScore}%</span>
            </div>
          </div>

          {/* Rolling 25s Buffer Preview */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Recent 25s Audio Transcript</span>
              {transcriptSegments.length > 0 && (
                <button
                  type="button"
                  onClick={onClearTranscript}
                  className="text-sky-300 underline hover:text-sky-200"
                >
                  Clear buffer
                </button>
              )}
            </div>
            <div
              data-testid="transcript-buffer"
              className="mt-1.5 min-h-[72px] rounded-xl border border-zinc-800 bg-[#090B0E] p-3 text-xs leading-relaxed text-zinc-300"
            >
              {transcriptSegments.length === 0 ? (
                <span className="text-zinc-500">
                  Listening standby — old lines auto-expire after 25 seconds.
                </span>
              ) : (
                transcriptSegments.map((seg) => seg.text).join(' ')
              )}
            </div>
          </div>

          {/* Quick Phrase Simulator */}
          <form onSubmit={handleManualSubmit} className="mt-4">
            <label
              htmlFor="simulate-phrase-input"
              className="block text-xs font-medium text-zinc-400"
            >
              Simulate Nearby Speech
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="simulate-phrase-input"
                type="text"
                value={manualPhrase}
                onChange={(e) => setManualPhrase(e.target.value)}
                placeholder="Type what someone just said..."
                className="min-h-[44px] flex-1 rounded-xl border border-zinc-800 bg-[#090B0E] px-3 text-xs text-zinc-100 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-sky-300 px-3.5 text-xs font-bold text-slate-950 hover:bg-sky-200 whitespace-nowrap"
              >
                Analyze
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SAMPLE_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => onSimulateTranscript(phrase)}
                  className="min-h-[34px] rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 text-[11px] text-zinc-300 transition-colors hover:border-sky-400/40 hover:text-sky-200"
                >
                  {phrase}
                </button>
              ))}
            </div>
          </form>
        </section>

        {/* Gemini Smart Context Intelligence */}
        <section className="rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Glasses className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-zinc-100">
                Gemini Intelligence Bridge
              </h2>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.smartContextOnline}
              aria-label="Toggle Gemini Smart Context"
              onClick={() =>
                onUpdateSettings({ smartContextOnline: !settings.smartContextOnline })
              }
              className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                settings.smartContextOnline
                  ? 'border border-sky-400/40 bg-sky-400/20 text-sky-200'
                  : 'border border-zinc-800 bg-zinc-900 text-zinc-400'
              }`}
            >
              {settings.smartContextOnline ? 'Gemini Active' : 'Offline Only'}
            </button>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            When online and Trap Meter hits High (or on trigger), the last 25 seconds of room context are routed server-side to Gemini to craft a custom urgent WhatsApp alert—seamlessly falling back to offline templates whenever signal drops.
          </p>
        </section>
      </div>
    </div>
  );
};
