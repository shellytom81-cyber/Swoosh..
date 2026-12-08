import React, { useEffect, useState } from 'react';
import { Bell, MessageSquare, PhoneCall, Timer, X } from 'lucide-react';
import type { AlibiEntry, CallerContact, CallerPresetId } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { DEFAULT_CALLERS } from '../utils/storage';

interface SimulatorTabProps {
  customContactName: string;
  customContactLabel: string;
  onUpdateCustomContact: (name: string, label: string) => void;
  onTriggerFakeCall: (callerName: string, callerLabel: string, voiceMessage: string) => void;
  onOpenWhatsAppScreen: (senderName: string, senderLabel: string, message: string) => void;
  onLogAlibi: (entry: Omit<AlibiEntry, 'id' | 'timestamp'>) => void;
}

const DELAY_OPTIONS = [
  { label: 'Instant', seconds: 0 },
  { label: '10s', seconds: 10 },
  { label: '30s', seconds: 30 },
  { label: '1m', seconds: 60 },
  { label: '5m', seconds: 300 },
];

export const SimulatorTab: React.FC<SimulatorTabProps> = ({
  customContactName,
  customContactLabel,
  onUpdateCustomContact,
  onTriggerFakeCall,
  onOpenWhatsAppScreen,
  onLogAlibi,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<CallerPresetId>('agasa');
  const [delaySeconds, setDelaySeconds] = useState<number>(0);
  const [countdownLeft, setCountdownLeft] = useState<number | null>(null);
  const [whatsappMessage, setWhatsappMessage] = useState<string>(
    DEFAULT_CALLERS[0].defaultMessage
  );
  const [toastBanner, setToastBanner] = useState<{
    sender: string;
    message: string;
  } | null>(null);

  const activeCaller: CallerContact =
    selectedPreset === 'custom'
      ? {
          id: 'custom',
          name: customContactName.trim() || 'Inspector Megure',
          label: customContactLabel.trim() || 'HQ Direct',
          defaultMessage:
            'Need you down at the station entrance for a quick statement verification.',
        }
      : DEFAULT_CALLERS.find((c) => c.id === selectedPreset) || DEFAULT_CALLERS[0];

  useEffect(() => {
    setWhatsappMessage(activeCaller.defaultMessage);
  }, [selectedPreset]);

  useEffect(() => {
    if (countdownLeft === null) return;
    if (countdownLeft <= 0) {
      setCountdownLeft(null);
      onTriggerFakeCall(activeCaller.name, activeCaller.label, whatsappMessage);
      return;
    }

    const timer = window.setTimeout(() => {
      setCountdownLeft((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdownLeft, activeCaller, whatsappMessage, onTriggerFakeCall]);

  const handleLaunchCall = () => {
    if (delaySeconds === 0) {
      onTriggerFakeCall(activeCaller.name, activeCaller.label, whatsappMessage);
    } else {
      setCountdownLeft(delaySeconds);
    }
  };

  const handleSendWhatsAppNotification = async () => {
    audioEngine.playWhatsAppChime();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([120, 80, 120]);
      } catch {
        // Ignore
      }
    }

    const bodyText = whatsappMessage.trim() || activeCaller.defaultMessage;

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        let perm = Notification.permission;
        if (perm === 'default') {
          perm = await Notification.requestPermission();
        }
        if (perm === 'granted') {
          const notif = new Notification(`${activeCaller.name} · WhatsApp`, {
            body: bodyText,
            icon: '/pwa-192x192.png',
            tag: 'swoosh-whatsapp-alert',
          });
          notif.onclick = () => {
            window.focus();
            onOpenWhatsAppScreen(activeCaller.name, activeCaller.label, bodyText);
          };
        }
      } catch {
        // Fallback banner handles preview/headless environments
      }
    }

    setToastBanner({ sender: activeCaller.name, message: bodyText });
    onLogAlibi({
      recipient: activeCaller.name,
      eventSituation: 'Disguised WhatsApp Notification',
      summary: bodyText,
      channel: 'WhatsApp Sim',
    });
  };

  const handleViewWhatsApp = () => {
    const bodyText = whatsappMessage.trim() || activeCaller.defaultMessage;
    onLogAlibi({
      recipient: activeCaller.name,
      eventSituation: 'Disguised WhatsApp Screen',
      summary: bodyText,
      channel: 'WhatsApp Sim',
    });
    onOpenWhatsAppScreen(activeCaller.name, activeCaller.label, bodyText);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {toastBanner && (
        <div
          role="status"
          className="lg:col-span-12 flex items-center justify-between gap-4 rounded-2xl border border-sky-400/40 bg-[#111B21] px-4 py-3 shadow-lg"
        >
          <button
            type="button"
            onClick={() => {
              setToastBanner(null);
              onOpenWhatsAppScreen(activeCaller.name, activeCaller.label, toastBanner.message);
            }}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-300 text-sm font-bold text-slate-950">
              {toastBanner.sender.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-sky-300">
                WhatsApp · {toastBanner.sender}
              </p>
              <p className="truncate text-sm text-zinc-100">{toastBanner.message}</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setToastBanner(null)}
            aria-label="Dismiss notification preview"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Left: Bow-Tie Voice Call Simulator */}
      <section className="rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6 lg:col-span-7">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span>Bow-Tie Voice Modulator</span>
          <span aria-hidden="true">·</span>
          <span>100% Offline Audio</span>
        </div>

        <h2 className="mt-2 font-display text-2xl font-bold text-zinc-100">
          Fake Call Simulator
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Select an agency or family caller, arm a countdown while setting your phone down, and answer with realistic ringtone and voice playback.
        </p>

        {/* Caller Presets */}
        <div className="mt-5">
          <span className="block text-xs font-medium text-zinc-400">Caller Preset</span>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {DEFAULT_CALLERS.map((preset) => {
              const active = selectedPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedPreset(preset.id)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-sky-400/60 bg-sky-400/15 text-sky-200'
                      : 'border-zinc-800 bg-[#090B0E] text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedPreset('custom')}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedPreset === 'custom'
                  ? 'border-sky-400/60 bg-sky-400/15 text-sky-200'
                  : 'border-zinc-800 bg-[#090B0E] text-zinc-300 hover:border-zinc-700'
              }`}
            >
              Custom
            </button>
          </div>
        </div>

        {selectedPreset === 'custom' && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="custom-caller-name"
                className="block text-xs font-medium text-zinc-300"
              >
                Custom Caller Name
              </label>
              <input
                id="custom-caller-name"
                type="text"
                value={customContactName}
                onChange={(e) =>
                  onUpdateCustomContact(e.target.value, customContactLabel)
                }
                placeholder="e.g., Inspector Megure"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-800 bg-[#090B0E] px-3 text-sm text-zinc-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="custom-caller-label"
                className="block text-xs font-medium text-zinc-300"
              >
                Caller Sub-Label
              </label>
              <input
                id="custom-caller-label"
                type="text"
                value={customContactLabel}
                onChange={(e) =>
                  onUpdateCustomContact(customContactName, e.target.value)
                }
                placeholder="e.g., HQ Direct"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-800 bg-[#090B0E] px-3 text-sm text-zinc-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Countdown Timer Selector */}
        <div className="mt-5">
          <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
            <Timer className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>Trigger Delay</span>
          </span>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {DELAY_OPTIONS.map((opt) => {
              const active = delaySeconds === opt.seconds;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setDelaySeconds(opt.seconds)}
                  className={`min-h-[44px] rounded-xl border px-2 py-2 font-mono-tabular text-xs font-semibold transition-colors ${
                    active
                      ? 'border-sky-400/60 bg-sky-400/15 text-sky-200'
                      : 'border-zinc-800 bg-[#090B0E] text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Countdown or Launch CTA */}
        <div className="mt-6">
          {countdownLeft !== null ? (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-sky-400/40 bg-sky-400/10 px-4 py-3">
              <div>
                <p className="text-xs font-medium text-sky-200">
                  Fake call from {activeCaller.name} armed
                </p>
                <p className="font-mono-tabular text-lg font-bold text-white">
                  Ringing in {countdownLeft}s
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCountdownLeft(null)}
                className="min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-4 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleLaunchCall}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-sky-300 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-200 active:scale-[0.99]"
            >
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
              <span>
                {delaySeconds === 0
                  ? `Launch Fake Call (${activeCaller.name})`
                  : `Arm Fake Call in ${delaySeconds}s`}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Right: Disguised WhatsApp Notification & Chat UI */}
      <section className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6 lg:col-span-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span>Visual Proof Screen</span>
            <span aria-hidden="true">·</span>
            <span>Push Alert</span>
          </div>
          <h2 className="mt-2 font-display text-xl font-bold text-zinc-100">
            Disguised WhatsApp Alert
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Fire a chime notification or open a realistic dark chat thread to show on your screen as proof.
          </p>

          <div className="mt-4">
            <label
              htmlFor="whatsapp-msg-editor"
              className="block text-xs font-medium text-zinc-300"
            >
              Urgent Incoming Message
            </label>
            <textarea
              id="whatsapp-msg-editor"
              rows={4}
              value={whatsappMessage}
              onChange={(e) => setWhatsappMessage(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-[#090B0E] p-3 text-sm leading-relaxed text-zinc-100 focus:border-sky-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleSendWhatsAppNotification}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-sky-400/15 px-4 py-2.5 text-sm font-semibold text-sky-200 transition-colors hover:bg-sky-400/25"
          >
            <Bell className="h-4 w-4 text-sky-300" aria-hidden="true" />
            <span>Trigger WhatsApp Notification</span>
          </button>

          <button
            type="button"
            onClick={handleViewWhatsApp}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-sky-300 px-4 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-200"
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span>View Fake WhatsApp Screen</span>
          </button>
        </div>
      </section>
    </div>
  );
};
