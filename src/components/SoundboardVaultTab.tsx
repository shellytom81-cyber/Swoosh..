import React, { useMemo, useState } from 'react';
import {
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AlibiEntry } from '../types';
import {
  AMBIENT_TRACKS,
  audioEngine,
  type AmbientTrackId,
} from '../utils/audioEngine';

interface SoundboardVaultTabProps {
  alibis: AlibiEntry[];
  onAddAlibi: (entry: Omit<AlibiEntry, 'id' | 'timestamp'>) => void;
  onDeleteAlibi: (id: string) => void;
  onClearAlibis: () => void;
}

export const SoundboardVaultTab: React.FC<SoundboardVaultTabProps> = ({
  alibis,
  onAddAlibi,
  onDeleteAlibi,
  onClearAlibis,
}) => {
  const [playingMap, setPlayingMap] = useState<Record<AmbientTrackId, boolean>>({
    traffic: false,
    rain: false,
    station: false,
    hospital: false,
  });
  const [volume, setVolume] = useState<number>(55);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRecipient, setNewRecipient] = useState('');
  const [newEvent, setNewEvent] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const toggleTrack = (id: AmbientTrackId) => {
    const nowPlaying = audioEngine.toggleAmbientTrack(id);
    setPlayingMap((prev) => ({ ...prev, [id]: nowPlaying }));
  };

  const handleStopAll = () => {
    audioEngine.stopAllAmbient();
    setPlayingMap({
      traffic: false,
      rain: false,
      station: false,
      hospital: false,
    });
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    audioEngine.setMasterVolume(val / 100);
  };

  const anyPlaying = Object.values(playingMap).some(Boolean);

  const filteredAlibis = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return alibis;
    return alibis.filter(
      (item) =>
        item.recipient.toLowerCase().includes(q) ||
        item.eventSituation.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
    );
  }, [alibis, searchQuery]);

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecipient.trim() || !newSummary.trim()) return;
    onAddAlibi({
      recipient: newRecipient.trim(),
      eventSituation: newEvent.trim() || 'General Event',
      summary: newSummary.trim(),
      channel: 'Excuse Studio',
    });
    setNewRecipient('');
    setNewEvent('');
    setNewSummary('');
    setShowAddForm(false);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Ambient Soundboard */}
      <section className="rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-xs text-zinc-400">Agasa Audio Gadget · 100% Offline</span>
            <h2 className="mt-1 font-display text-2xl font-bold text-zinc-100">
              Ambient Soundboard
            </h2>
          </div>
          {anyPlaying && (
            <button
              type="button"
              onClick={handleStopAll}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
            >
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Stop All</span>
            </button>
          )}
        </div>

        <p className="mt-1.5 text-sm text-zinc-400">
          Layer realistic background noise quietly during a real call so your excuse sounds genuine.
        </p>

        {/* Master Volume Slider */}
        <div className="mt-5 rounded-xl border border-zinc-800 bg-[#090B0E] p-4">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="ambient-volume-slider" className="flex items-center gap-2 font-medium text-zinc-300">
              <Volume2 className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <span>Mixer Volume</span>
            </label>
            <span className="font-mono-tabular font-semibold text-zinc-200">
              {volume}%
            </span>
          </div>
          <input
            id="ambient-volume-slider"
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            className="mt-3 h-2 w-full cursor-pointer accent-sky-300"
          />
        </div>

        {/* 4 Ambient Tracks */}
        <div className="mt-4 space-y-2.5">
          {AMBIENT_TRACKS.map((track) => {
            const playing = playingMap[track.id];
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => toggleTrack(track.id)}
                aria-pressed={playing}
                aria-label={`${playing ? 'Pause' : 'Play'} ${track.title}`}
                className={`flex min-h-[64px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                  playing
                    ? 'border-sky-400/60 bg-sky-400/10'
                    : 'border-zinc-800 bg-[#090B0E] hover:border-zinc-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-zinc-100">{track.title}</p>
                    {playing && (
                      <span className="text-[11px] font-semibold text-sky-300 whitespace-nowrap">
                        Playing
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-zinc-400">{track.subtitle}</p>
                </div>

                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    playing
                      ? 'bg-sky-300 text-slate-950'
                      : 'border border-zinc-700 bg-zinc-900 text-zinc-200'
                  }`}
                >
                  {playing ? (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4 ml-0.5" aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Right: Case Alibi Vault */}
      <section className="rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs text-zinc-400">Case Archive · {alibis.length} Logged</span>
            <h2 className="mt-1 font-display text-2xl font-bold text-zinc-100">
              Case Alibi Vault
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sky-300 px-3.5 text-xs font-bold text-slate-950 hover:bg-sky-200 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Log Alibi</span>
            </button>

            {alibis.length > 0 && (
              confirmClear ? (
                <button
                  type="button"
                  onClick={() => {
                    onClearAlibis();
                    setConfirmClear(false);
                  }}
                  className="min-h-[44px] rounded-xl bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 whitespace-nowrap"
                >
                  Confirm Clear
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="min-h-[44px] rounded-xl border border-zinc-800 bg-[#090B0E] px-3 text-xs font-medium text-zinc-400 hover:text-rose-300 whitespace-nowrap"
                >
                  Clear All
                </button>
              )
            )}
          </div>
        </div>

        <p className="mt-1.5 text-sm text-zinc-400">
          Keep track of who you told what so your detective cover story never contradicts itself later.
        </p>

        {showAddForm && (
          <form
            onSubmit={handleManualAdd}
            className="mt-4 space-y-3 rounded-xl border border-zinc-800 bg-[#090B0E] p-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="vault-recipient" className="block text-xs text-zinc-400">
                  Recipient
                </label>
                <input
                  id="vault-recipient"
                  type="text"
                  required
                  value={newRecipient}
                  onChange={(e) => setNewRecipient(e.target.value)}
                  placeholder="e.g., Prof. Mehta"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-zinc-800 bg-[#12151B] px-3 text-sm text-zinc-100 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="vault-event" className="block text-xs text-zinc-400">
                  Event
                </label>
                <input
                  id="vault-event"
                  type="text"
                  value={newEvent}
                  onChange={(e) => setNewEvent(e.target.value)}
                  placeholder="e.g., Robotics Club Meet"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-zinc-800 bg-[#12151B] px-3 text-sm text-zinc-100 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="vault-summary" className="block text-xs text-zinc-400">
                Excuse Summary
              </label>
              <input
                id="vault-summary"
                type="text"
                required
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="What story did you use?"
                className="mt-1 min-h-[44px] w-full rounded-lg border border-zinc-800 bg-[#12151B] px-3 text-sm text-zinc-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="min-h-[44px] rounded-lg px-3 text-xs text-zinc-400 hover:text-zinc-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-lg bg-sky-300 px-4 text-xs font-bold text-slate-950 hover:bg-sky-200"
              >
                Save Entry
              </button>
            </div>
          </form>
        )}

        {/* Search Input */}
        <div className="relative mt-4">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by person, event, or excuse..."
            aria-label="Search Alibi Vault"
            className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-[#090B0E] pr-3.5 pl-10 text-sm text-zinc-100 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
          />
        </div>

        {/* Vault List */}
        <div data-testid="alibi-vault-list" className="mt-4 divide-y divide-zinc-800/80">
          {filteredAlibis.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-zinc-300">No matching alibis logged yet</p>
              <p className="mt-1 text-xs text-zinc-500">
                Use DB Shield, Bow-Tie Call, or Case Studio to automatically record your stories.
              </p>
            </div>
          ) : (
            filteredAlibis.map((entry) => {
              const dateLabel = new Date(entry.timestamp).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={entry.id}
                  className="flex items-start justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
                      <span className="font-semibold text-sky-300">
                        {entry.recipient}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.eventSituation}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.channel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{dateLabel}</span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-200">
                      {entry.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteAlibi(entry.id)}
                    aria-label={`Delete alibi for ${entry.eventSituation}`}
                    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
