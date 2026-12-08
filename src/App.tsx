/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BlackShieldOverlay } from './components/BlackShieldOverlay';
import { BottomNav } from './components/BottomNav';
import { ExcuseStudioTab } from './components/ExcuseStudioTab';
import { FakeCallOverlay } from './components/FakeCallOverlay';
import { HomeScreenDisguiseOverlay } from './components/HomeScreenDisguiseOverlay';
import { PartyShieldTab } from './components/PartyShieldTab';
import { SimulatorTab } from './components/SimulatorTab';
import { SoundboardVaultTab } from './components/SoundboardVaultTab';
import { TopBar } from './components/TopBar';
import { WhatsAppOverlay } from './components/WhatsAppOverlay';
import { useOnlineStatus } from './hooks/usePWAInstall';
import type {
  ActiveEscapeSession,
  AlibiEntry,
  AppSettings,
  TabId,
  TranscriptSegment,
} from './types';
import { audioEngine } from './utils/audioEngine';
import {
  classifySituationOffline,
  fetchSmartExcuse,
  formatTranscriptWindow,
  pruneTranscriptBuffer,
} from './utils/situationAnalyzer';
import {
  DEFAULT_CALLERS,
  loadAlibiVault,
  loadSettings,
  saveAlibiVault,
  saveSettings,
} from './utils/storage';

interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<TabId>('shield');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [alibis, setAlibis] = useState<AlibiEntry[]>(() => loadAlibiVault());

  const [isShieldOpen, setIsShieldOpen] = useState<boolean>(() => {
    const initial = loadSettings();
    return initial.startInDisguise;
  });
  const [shieldModeOverride, setShieldModeOverride] = useState<
    AppSettings['disguiseMode'] | null
  >(null);
  const [escapeSession, setEscapeSession] = useState<ActiveEscapeSession | null>(null);
  const [geminiNotice, setGeminiNotice] = useState<string | null>(null);

  const [transcriptSegments, setTranscriptSegments] = useState<TranscriptSegment[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const listeningDesiredRef = useRef(false);
  const lastAutoTriggerRef = useRef<number>(0);

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const win = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const logAlibi = useCallback((entry: Omit<AlibiEntry, 'id' | 'timestamp'>) => {
    setAlibis((prev) => {
      const nextItem: AlibiEntry = {
        ...entry,
        id: `alibi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
      };
      const next = [nextItem, ...prev];
      saveAlibiVault(next);
      return next;
    });
  }, []);

  const deleteAlibi = useCallback((id: string) => {
    setAlibis((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveAlibiVault(next);
      return next;
    });
  }, []);

  const clearAlibis = useCallback(() => {
    setAlibis([]);
    saveAlibiVault([]);
  }, []);

  useEffect(() => {
    if (transcriptSegments.length === 0) return;
    const interval = window.setInterval(() => {
      setTranscriptSegments((prev) => pruneTranscriptBuffer(prev, Date.now()));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [transcriptSegments.length]);

  const transcriptText = useMemo(
    () => formatTranscriptWindow(transcriptSegments),
    [transcriptSegments]
  );

  const analysis = useMemo(
    () => classifySituationOffline(transcriptText, settings.codeword),
    [transcriptText, settings.codeword]
  );

  const launchSmartContextEscape = useCallback(
    async (
      sourceChannel: AlibiEntry['channel'],
      overrideMode?: AppSettings['defaultEscapeMode']
    ) => {
      const smart = await fetchSmartExcuse({
        transcript: transcriptText,
        codeword: settings.codeword,
        useGemini: settings.smartContextOnline,
        isOnline: settings.smartContextOnline && isOnline,
      });

      if (smart.fallbackReason) {
        setGeminiNotice(
          `Gemini fallback active (${smart.fallbackReason}) — launched offline template.`
        );
      } else {
        setGeminiNotice(null);
      }

      const mode = overrideMode ?? settings.defaultEscapeMode;
      const callerMeta = DEFAULT_CALLERS.find(
        (c) => c.name.toLowerCase() === smart.sender_name.toLowerCase()
      );

      setIsShieldOpen(false);
      setShieldModeOverride(null);
      if (mode === 'whatsapp') {
        audioEngine.playWhatsAppChime();
      }

      setEscapeSession({
        mode,
        callerName: smart.sender_name,
        callerLabel: callerMeta?.label || 'Mobile',
        whatsappMessage: smart.whatsapp_message,
        situationLabel: smart.situation_type,
        urgencyScore: smart.urgency_score,
        source: smart.source,
        fallbackReason: smart.fallbackReason,
      });

      logAlibi({
        recipient: smart.sender_name,
        eventSituation: smart.situation_type,
        summary: smart.whatsapp_message,
        channel: sourceChannel,
      });
    },
    [
      transcriptText,
      settings.codeword,
      settings.smartContextOnline,
      settings.defaultEscapeMode,
      isOnline,
      logAlibi,
    ]
  );

  const appendTranscriptText = useCallback(
    (rawText: string) => {
      const clean = rawText.trim();
      if (!clean) return;
      const now = Date.now();
      setTranscriptSegments((prev) => {
        const next = pruneTranscriptBuffer(
          [
            ...prev,
            {
              id: `seg-${now}-${Math.random().toString(36).slice(2, 6)}`,
              text: clean,
              timestamp: now,
            },
          ],
          now
        );
        const combined = formatTranscriptWindow(next);
        const instantAnalysis = classifySituationOffline(combined, settings.codeword);
        const cooldownElapsed = now - lastAutoTriggerRef.current > 8000;

        if (instantAnalysis.category === 'codeword' && cooldownElapsed) {
          lastAutoTriggerRef.current = now;
          void launchSmartContextEscape('Party Shield');
        } else if (
          isShieldOpen &&
          instantAnalysis.trapLevel === 'High' &&
          instantAnalysis.category !== 'none' &&
          cooldownElapsed
        ) {
          lastAutoTriggerRef.current = now;
          void launchSmartContextEscape('Party Shield', 'whatsapp');
        }
        return next;
      });
    },
    [settings.codeword, isShieldOpen, launchSmartContextEscape]
  );

  const stopSpeechRecognition = useCallback(() => {
    listeningDesiredRef.current = false;
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already stopped
      }
      recognitionRef.current = null;
    }
  }, []);

  const startSpeechRecognition = useCallback(() => {
    if (!speechSupported) {
      setMicError('SpeechRecognition is not supported in this browser.');
      return;
    }
    setMicError(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onresult = (event) => {
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalChunk += ' ' + res[0].transcript;
        }
      }
      if (finalChunk.trim()) {
        appendTranscriptText(finalChunk);
      }
    };

    rec.onerror = (err) => {
      if (err.error === 'not-allowed' || err.error === 'service-not-allowed') {
        setMicError('Microphone access was denied. Use the phrase simulator below instead.');
        listeningDesiredRef.current = false;
        setIsListening(false);
      }
    };

    rec.onend = () => {
      if (listeningDesiredRef.current) {
        try {
          rec.start();
        } catch {
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    };

    try {
      rec.start();
      recognitionRef.current = rec;
      listeningDesiredRef.current = true;
      setIsListening(true);
    } catch {
      setMicError('Unable to start microphone listener.');
      setIsListening(false);
    }
  }, [speechSupported, appendTranscriptText]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopSpeechRecognition();
    } else {
      startSpeechRecognition();
    }
  }, [isListening, startSpeechRecognition, stopSpeechRecognition]);

  useEffect(() => {
    return () => {
      stopSpeechRecognition();
    };
  }, [stopSpeechRecognition]);

  const handleTriggerFakeCall = useCallback(
    (callerName: string, callerLabel: string, voiceMessage: string) => {
      setIsShieldOpen(false);
      setShieldModeOverride(null);
      setEscapeSession({
        mode: 'fake-call',
        callerName,
        callerLabel,
        whatsappMessage: voiceMessage,
      });
      logAlibi({
        recipient: callerName,
        eventSituation: 'Fake Incoming Call',
        summary: voiceMessage,
        channel: 'Fake Call',
      });
    },
    [logAlibi]
  );

  const handleOpenWhatsAppScreen = useCallback(
    (senderName: string, senderLabel: string, message: string) => {
      setIsShieldOpen(false);
      setShieldModeOverride(null);
      setEscapeSession({
        mode: 'whatsapp',
        callerName: senderName,
        callerLabel: senderLabel,
        whatsappMessage: message,
      });
    },
    []
  );

  const effectiveDisguiseMode = shieldModeOverride ?? settings.disguiseMode;

  return (
    <div className="min-h-screen bg-[#090B0E] text-[#F3F4F6]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickDisguise={() => {
          setShieldModeOverride('home-screen');
          setIsShieldOpen(true);
        }}
      />

      <main className="mx-auto max-w-6xl px-4 pt-5 pb-24 sm:px-6 md:pt-8 md:pb-14">
        {!isOnline && (
          <div
            role="status"
            className="mb-5 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-200"
          >
            <span>Offline Mode — Built-in templates, audio gadgets, and PDF export active.</span>
          </div>
        )}

        {activeTab === 'shield' && (
          <PartyShieldTab
            settings={settings}
            isOnline={isOnline}
            isListening={isListening}
            speechSupported={speechSupported}
            micError={micError}
            geminiNotice={geminiNotice}
            transcriptSegments={transcriptSegments}
            analysis={analysis}
            onUpdateSettings={updateSettings}
            onToggleListening={toggleListening}
            onSimulateTranscript={appendTranscriptText}
            onClearTranscript={() => setTranscriptSegments([])}
            onActivateShield={() => {
              setShieldModeOverride(null);
              setIsShieldOpen(true);
            }}
            onRunSmartContextEscape={() => void launchSmartContextEscape('Party Shield')}
          />
        )}

        {activeTab === 'simulator' && (
          <SimulatorTab
            customContactName={settings.customContactName}
            customContactLabel={settings.customContactLabel}
            onUpdateCustomContact={(name, label) =>
              updateSettings({ customContactName: name, customContactLabel: label })
            }
            onTriggerFakeCall={handleTriggerFakeCall}
            onOpenWhatsAppScreen={handleOpenWhatsAppScreen}
            onLogAlibi={logAlibi}
          />
        )}

        {activeTab === 'studio' && (
          <ExcuseStudioTab isOnline={isOnline} onLogAlibi={logAlibi} />
        )}

        {activeTab === 'vault' && (
          <SoundboardVaultTab
            alibis={alibis}
            onAddAlibi={logAlibi}
            onDeleteAlibi={deleteAlibi}
            onClearAlibis={clearAlibis}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <HomeScreenDisguiseOverlay
        isOpen={isShieldOpen && effectiveDisguiseMode === 'home-screen'}
        escapeMode={settings.defaultEscapeMode}
        shakeEnabled={settings.shakeTriggerEnabled}
        trapLevel={analysis.trapLevel}
        onTripleTapTrigger={() => void launchSmartContextEscape('Party Shield')}
        onShakeTrigger={() => void launchSmartContextEscape('Party Shield')}
        onUnlockApp={() => {
          setIsShieldOpen(false);
          setShieldModeOverride(null);
        }}
      />

      <BlackShieldOverlay
        isOpen={isShieldOpen && effectiveDisguiseMode === 'black-screen'}
        escapeMode={settings.defaultEscapeMode}
        shakeEnabled={settings.shakeTriggerEnabled}
        trapLevel={analysis.trapLevel}
        onTripleTapTrigger={() => void launchSmartContextEscape('Party Shield')}
        onShakeTrigger={() => void launchSmartContextEscape('Party Shield')}
        onExit={() => {
          setIsShieldOpen(false);
          setShieldModeOverride(null);
        }}
      />

      <FakeCallOverlay
        isOpen={escapeSession?.mode === 'fake-call'}
        callerName={escapeSession?.callerName || 'Prof. Agasa'}
        callerLabel={escapeSession?.callerLabel || 'Beika Lab'}
        voiceMessage={
          escapeSession?.whatsappMessage ||
          'Urgent calibration issue on the prototype—need you back at the lab in 15 minutes!'
        }
        onEnd={() => setEscapeSession(null)}
      />

      <WhatsAppOverlay
        isOpen={escapeSession?.mode === 'whatsapp'}
        senderName={escapeSession?.callerName || 'Prof. Agasa'}
        senderLabel={escapeSession?.callerLabel}
        urgentMessage={
          escapeSession?.whatsappMessage ||
          'Urgent calibration issue on the prototype—need you back at the lab in 15 minutes!'
        }
        onClose={() => setEscapeSession(null)}
      />
    </div>
  );
}
