import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCheck, Phone, Send, Video } from 'lucide-react';

interface WhatsAppOverlayProps {
  isOpen: boolean;
  senderName: string;
  senderLabel?: string;
  urgentMessage: string;
  onClose: () => void;
}

export const WhatsAppOverlay: React.FC<WhatsAppOverlayProps> = ({
  isOpen,
  senderName,
  senderLabel,
  urgentMessage,
  onClose,
}) => {
  const [replyText, setReplyText] = useState('');
  const [sentReplies, setSentReplies] = useState<{ id: string; text: string; time: string }[]>([]);

  const times = useMemo(() => {
    const now = new Date();
    const prev = new Date(now.getTime() - 4 * 60 * 1000);
    const fmt = (d: Date) =>
      d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return {
      earlier: fmt(prev),
      now: fmt(now),
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const initial = senderName.trim().charAt(0).toUpperCase() || 'M';

  const handleSendReply = (textToSend?: string) => {
    const clean = (textToSend ?? replyText).trim();
    if (!clean) return;
    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setSentReplies((prev) => [
      ...prev,
      { id: String(Date.now()), text: clean, time: nowTime },
    ]);
    if (!textToSend) {
      setReplyText('');
    }
  };

  return (
    <div
      data-testid="whatsapp-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Disguised WhatsApp chat with ${senderName}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#0B141A] text-[#E9EDEF]"
    >
      {/* WhatsApp Dark Top Bar */}
      <header className="flex h-16 items-center justify-between border-b border-[#1F2C33] bg-[#202C33] px-3 sm:px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Fake WhatsApp Screen"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-zinc-200 transition-colors hover:bg-white/10"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">
            {initial}
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold leading-tight text-white">
              {senderName}
            </h2>
            <p className="truncate text-xs text-[#8696A0]">
              {senderLabel ? `${senderLabel} · online` : 'online'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 text-[#AEBAC1]">
          <span className="flex h-10 w-10 items-center justify-center rounded-full">
            <Video className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex h-10 w-10 items-center justify-center rounded-full">
            <Phone className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
      </header>

      {/* Subtle Wallpaper Pattern Area */}
      <div
        className="flex-1 overflow-y-auto px-3 py-4 sm:px-6"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <div className="mx-auto flex max-w-xl flex-col gap-3">
          <div className="my-2 self-center rounded-lg bg-[#182229] px-3 py-1 text-[11px] font-medium text-[#8696A0]">
            TODAY
          </div>

          {/* Earlier outgoing check-in for realism */}
          <div className="max-w-[82%] self-end rounded-xl rounded-tr-none bg-[#005C4B] px-3.5 py-2 shadow-sm">
            <p className="text-[14px] leading-snug text-[#E9EDEF]">
              Reached here a little while ago, keeping my phone on silent for a bit.
            </p>
            <div className="mt-1 flex items-center justify-end gap-1">
              <span className="font-mono-tabular text-[11px] text-[#8FA8A2]">
                {times.earlier}
              </span>
              <CheckCheck className="h-3.5 w-3.5 text-[#53BDEB]" aria-label="Read" />
            </div>
          </div>

          {/* Urgent incoming message */}
          <div className="max-w-[85%] self-start rounded-xl rounded-tl-none bg-[#202C33] px-3.5 py-2.5 shadow-sm">
            <p className="text-[14px] leading-snug text-[#E9EDEF]">{urgentMessage}</p>
            <div className="mt-1 flex items-center justify-end">
              <span className="font-mono-tabular text-[11px] text-[#8696A0]">
                {times.now}
              </span>
            </div>
          </div>

          {/* User's live sent replies if they tap quick-reply */}
          {sentReplies.map((r) => (
            <div
              key={r.id}
              className="max-w-[82%] self-end rounded-xl rounded-tr-none bg-[#005C4B] px-3.5 py-2 shadow-sm"
            >
              <p className="text-[14px] leading-snug text-[#E9EDEF]">{r.text}</p>
              <div className="mt-1 flex items-center justify-end gap-1">
                <span className="font-mono-tabular text-[11px] text-[#8FA8A2]">
                  {r.time}
                </span>
                <CheckCheck className="h-3.5 w-3.5 text-[#53BDEB]" aria-label="Read" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick realistic reply chips + input bar */}
      <div className="border-t border-[#1F2C33] bg-[#111B21] px-3 pt-2 pb-3 sm:px-5 pb-safe">
        <div className="mx-auto max-w-xl">
          <div className="mb-2 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
            {[
              'Leaving right now, 5 mins!',
              'Just saw this — heading out.',
              'Calling as I step outside.',
            ].map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => handleSendReply(quick)}
                className="min-h-[36px] shrink-0 rounded-lg border border-[#2A3942] bg-[#202C33] px-3 py-1.5 text-xs text-[#D1D7DB] transition-colors hover:bg-[#2A3942] whitespace-nowrap"
              >
                {quick}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendReply();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Message"
              aria-label="Reply message"
              className="min-h-[44px] flex-1 rounded-full bg-[#2A3942] px-4 text-sm text-[#E9EDEF] placeholder-[#8696A0] focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="submit"
              aria-label="Send reply"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#00A884] text-[#0B141A] transition-colors hover:bg-[#06CF9C]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
