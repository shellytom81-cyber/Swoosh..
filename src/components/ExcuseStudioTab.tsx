import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  FileDown,
  MessageSquareReply,
  Sparkles,
} from 'lucide-react';
import type { AlibiEntry, ExcuseTone, RecipientType } from '../types';
import {
  generateExcuseMessage,
  generatePushbackReply,
} from '../utils/excuseTemplates';
import { downloadFormalLeavePdf } from '../utils/pdfGenerator';

interface ExcuseStudioTabProps {
  isOnline: boolean;
  onLogAlibi: (entry: Omit<AlibiEntry, 'id' | 'timestamp'>) => void;
}

const RECIPIENTS: RecipientType[] = ['Strict Teacher', 'Parent', 'Friend'];
const TONES: ExcuseTone[] = [
  'Polite & Formal',
  'Calm & Firm',
  'Casual & Brief',
  'Urgent',
];
const QUICK_CONSTRAINTS = [
  'Engineering Graphics sheets submission',
  'Urgent family errand',
  'High fever and severe headache',
];

export const ExcuseStudioTab: React.FC<ExcuseStudioTabProps> = ({
  isOnline,
  onLogAlibi,
}) => {
  const [recipient, setRecipient] = useState<RecipientType>('Strict Teacher');
  const [eventSituation, setEventSituation] = useState('Morning Lab & Review');
  const [realConstraint, setRealConstraint] = useState('Engineering Graphics sheets');
  const [tone, setTone] = useState<ExcuseTone>('Polite & Formal');
  const [studentName, setStudentName] = useState('Shinichi Kudo');
  const [institution, setInstitution] = useState(
    'Department of Engineering & Applied Sciences'
  );
  const [pushbackInput, setPushbackInput] = useState('No, you have to come');

  const [geminiExcuse, setGeminiExcuse] = useState<string | null>(null);
  const [geminiReply, setGeminiReply] = useState<string | null>(null);
  const [geminiBusy, setGeminiBusy] = useState(false);
  const [geminiError, setGeminiError] = useState<string | null>(null);

  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedReply, setCopiedReply] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [pdfDownloadedName, setPdfDownloadedName] = useState<string | null>(null);

  const offlineExcuse = useMemo(
    () =>
      generateExcuseMessage({
        recipient,
        eventSituation,
        realConstraint,
        tone,
      }),
    [recipient, eventSituation, realConstraint, tone]
  );

  const offlineReply = useMemo(
    () => generatePushbackReply(recipient, realConstraint, pushbackInput, tone),
    [recipient, realConstraint, pushbackInput, tone]
  );

  const excuseMessage = geminiExcuse ?? offlineExcuse;
  const counterReply = geminiReply ?? offlineReply;

  const handleResetGemini = () => {
    setGeminiExcuse(null);
    setGeminiReply(null);
    setGeminiError(null);
  };

  const handlePolishWithGemini = async () => {
    if (!isOnline) {
      setGeminiError('You are currently offline—offline templates are active.');
      return;
    }
    setGeminiBusy(true);
    setGeminiError(null);
    try {
      const res = await fetch('/api/studio-polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient,
          eventSituation,
          realConstraint,
          tone,
          pushback: pushbackInput,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        excuse_message?: string;
        counter_reply?: string;
        error?: string;
      };
      if (!res.ok) {
        setGeminiError(data.error || 'Gemini request could not complete.');
      } else {
        if (data.excuse_message) setGeminiExcuse(data.excuse_message);
        if (data.counter_reply) setGeminiReply(data.counter_reply);
      }
    } catch {
      setGeminiError('Unable to reach Gemini right now; offline draft remains ready.');
    } finally {
      setGeminiBusy(false);
    }
  };

  const handleCopy = async (text: string, which: 'msg' | 'reply') => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Ignore clipboard failures in restricted frames
    }
    if (which === 'msg') {
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 1800);
    } else {
      setCopiedReply(true);
      window.setTimeout(() => setCopiedReply(false), 1800);
    }
  };

  const handleSaveToVault = () => {
    onLogAlibi({
      recipient,
      eventSituation: eventSituation.trim() || 'Scheduled Event',
      summary: excuseMessage,
      channel: 'Excuse Studio',
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  const handleDownloadPdf = () => {
    const filename = downloadFormalLeavePdf({
      recipient,
      eventSituation,
      realConstraint,
      tone,
      studentName,
      institution,
    });
    setPdfDownloadedName(filename);
    onLogAlibi({
      recipient,
      eventSituation: eventSituation.trim() || 'Leave Application',
      summary: `PDF Leave Letter: ${realConstraint.trim() || 'Personal constraint'}`,
      channel: 'Excuse Studio',
    });
    window.setTimeout(() => setPdfDownloadedName(null), 3500);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Column: Inputs */}
      <section className="rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6 lg:col-span-6">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span>Pre-Event Case Studio</span>
          <span aria-hidden="true">·</span>
          <span>Offline jsPDF Export</span>
        </div>
        <h2 className="mt-2 font-display text-2xl font-bold text-zinc-100">
          Case Alibi &amp; Formal PDF Studio
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Draft a calm exit note, polish it with Gemini when online, handle guilt-trip pushback, or export an A4 academic leave letter.
        </p>

        {/* Recipient Type */}
        <div className="mt-5">
          <span className="block text-xs font-medium text-zinc-400">Recipient Type</span>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {RECIPIENTS.map((item) => {
              const active = recipient === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setRecipient(item);
                    handleResetGemini();
                  }}
                  className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-sky-400/60 bg-sky-400/15 text-sky-200'
                      : 'border-zinc-800 bg-[#090B0E] text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        {/* Event & Real Constraint */}
        <div className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="studio-event-input"
              className="block text-xs font-medium text-zinc-300"
            >
              Event or Situation
            </label>
            <input
              id="studio-event-input"
              type="text"
              value={eventSituation}
              onChange={(e) => {
                setEventSituation(e.target.value);
                handleResetGemini();
              }}
              placeholder="e.g., Evening Seminar, Hostel Party, Morning Lab"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-800 bg-[#090B0E] px-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="studio-constraint-input"
              className="block text-xs font-medium text-zinc-300"
            >
              Real Constraint
            </label>
            <input
              id="studio-constraint-input"
              type="text"
              value={realConstraint}
              onChange={(e) => {
                setRealConstraint(e.target.value);
                handleResetGemini();
              }}
              placeholder="e.g., Engineering Graphics sheets, Fever/Headache"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-800 bg-[#090B0E] px-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_CONSTRAINTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setRealConstraint(preset);
                    handleResetGemini();
                  }}
                  className="min-h-[34px] rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 text-[11px] text-zinc-300 hover:border-sky-400/40 hover:text-sky-200"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Tone */}
          <div>
            <span className="block text-xs font-medium text-zinc-400">Tone</span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {TONES.map((t) => {
                const active = tone === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTone(t);
                      handleResetGemini();
                    }}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-sky-400/60 bg-sky-400/15 text-sky-200'
                        : 'border-zinc-800 bg-[#090B0E] text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* PDF Identity Fields */}
          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
            <div>
              <label
                htmlFor="studio-student-name"
                className="block text-xs font-medium text-zinc-400"
              >
                Your Name (for PDF)
              </label>
              <input
                id="studio-student-name"
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-800 bg-[#090B0E] px-3 text-sm text-zinc-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="studio-institution"
                className="block text-xs font-medium text-zinc-400"
              >
                Department / School
              </label>
              <input
                id="studio-institution"
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-800 bg-[#090B0E] px-3 text-sm text-zinc-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Right Column: Generated Message, Gemini Polish, Pushback Counter-Reply, PDF */}
      <div className="flex flex-col gap-6 lg:col-span-6">
        <section className="rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-zinc-100">
              Ready-to-Send WhatsApp Message
            </h3>
            <span className="text-xs text-zinc-400">{recipient}</span>
          </div>

          <div
            data-testid="generated-excuse-output"
            className="mt-3 rounded-xl border border-zinc-800 bg-[#090B0E] p-4 text-sm leading-relaxed text-zinc-200"
          >
            {excuseMessage}
          </div>

          {geminiError && (
            <p className="mt-2.5 text-xs text-amber-300" role="status">
              {geminiError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handlePolishWithGemini}
              disabled={geminiBusy}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-sky-400/15 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-400/25 disabled:opacity-60 whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <span>{geminiBusy ? 'Polishing...' : 'Polish with Gemini'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleCopy(excuseMessage, 'msg')}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:bg-zinc-800 whitespace-nowrap"
            >
              {copiedMsg ? (
                <>
                  <Check className="h-4 w-4 text-sky-300" aria-hidden="true" />
                  <span>Copied Message</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Message</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSaveToVault}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-300 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-sky-200 whitespace-nowrap"
            >
              {savedToast ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Saved to Vault</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Save to Alibi Vault</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Pushback Counter-Reply Generator */}
        <section className="rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <MessageSquareReply className="h-4 w-4 text-sky-300" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-zinc-100">
              Pushback Counter-Reply Generator
            </h3>
          </div>

          <div className="mt-3">
            <label
              htmlFor="pushback-paste-input"
              className="block text-xs font-medium text-zinc-400"
            >
              Paste Their Reply
            </label>
            <input
              id="pushback-paste-input"
              type="text"
              value={pushbackInput}
              onChange={(e) => {
                setPushbackInput(e.target.value);
                setGeminiReply(null);
              }}
              placeholder='e.g., "No, you have to come" or "Just drop by for 10 mins"'
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-800 bg-[#090B0E] px-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div
            data-testid="pushback-reply-output"
            className="mt-3 rounded-xl border border-zinc-800 bg-[#090B0E] p-4 text-sm leading-relaxed text-zinc-200"
          >
            {counterReply}
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => handleCopy(counterReply, 'reply')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-400/15 px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-400/25"
            >
              {copiedReply ? (
                <>
                  <Check className="h-4 w-4 text-sky-300" aria-hidden="true" />
                  <span>Copied Reply</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Counter-Reply</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* 1-Click Formal Leave PDF */}
        <section className="rounded-2xl border border-zinc-800 bg-[#12151B] p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-zinc-100">
                Formal Academic Leave Application PDF
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                Generates a formatted A4 letter offline via jsPDF and logs your story.
              </p>
              {pdfDownloadedName && (
                <p className="mt-1.5 text-xs font-medium text-sky-300">
                  Downloaded {pdfDownloadedName}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-300 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-200 whitespace-nowrap"
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              <span>Download Leave PDF</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
