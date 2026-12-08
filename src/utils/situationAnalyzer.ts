import type {
  SituationAnalysis,
  SituationCategory,
  SmartExcuseResponse,
  TranscriptSegment,
  TrapLevel,
} from '../types';

export const ROLLING_WINDOW_MS = 25_000;

const STAY_LONGER_PATTERNS = [
  /stay (a bit |a little )?longer/i,
  /don'?t leave/i,
  /can'?t go (yet|now|already)/i,
  /one more (round|song|game|drink|hour)/i,
  /party (just|barely) started/i,
  /leaving so soon/i,
  /just 10 more minutes/i,
  /just ten more minutes/i,
  /wait until/i,
];

const ACADEMIC_WORK_PATTERNS = [
  /assignment/i,
  /submission/i,
  /deadline/i,
  /lab (report|record|work|exam)/i,
  /viva/i,
  /attendance/i,
  /professor|hod|faculty|dean/i,
  /graphics sheet/i,
  /project review/i,
  /homework|exam|quiz|test tomorrow/i,
];

const GROUP_HANGOUT_PATTERNS = [
  /let'?s all go/i,
  /afterparty|after party/i,
  /road trip|drive/i,
  /come with us/i,
  /everyone is going/i,
  /no flaking|don'?t flake/i,
  /dinner plan|hangout|club/i,
  /we'?re heading to/i,
  /you have to come/i,
];

export const OFFLINE_ALERT_PRESETS: Record<
  Exclude<SituationCategory, 'none'>,
  {
    label: string;
    sender: string;
    message: string;
  }
> = {
  stay_longer: {
    label: 'Stay-Longer Pressure',
    sender: 'Mom',
    message:
      'Hostel/home gate closes in 20 mins and Dad is already waiting near the main gate. Please start heading back right now.',
  },
  academic_work: {
    label: 'Academic / Work Guilt',
    sender: 'HOD',
    message:
      'Urgent: Your lab submission sheet has a formatting mismatch and needs a re-upload before the portal locks at 10:30.',
  },
  group_hangout: {
    label: 'Group Hangout Trap',
    sender: 'Ran',
    message:
      'Locked outside the agency without the spare key and Dad misplaced his phone. Can you come back ASAP?',
  },
  codeword: {
    label: 'Custom Codeword Detected',
    sender: 'Prof. Agasa',
    message:
      'Need your help calibrating the lab backup right now—please step outside and call me back.',
  },
};

export function pruneTranscriptBuffer(
  segments: TranscriptSegment[],
  now: number = Date.now(),
  windowMs: number = ROLLING_WINDOW_MS
): TranscriptSegment[] {
  const cutoff = now - windowMs;
  return segments.filter((seg) => seg.timestamp >= cutoff);
}

export function formatTranscriptWindow(segments: TranscriptSegment[]): string {
  return segments
    .map((s) => s.text.trim())
    .filter(Boolean)
    .join(' ');
}

function findFirstMatch(text: string, patterns: RegExp[]): string | null {
  for (const regex of patterns) {
    const match = text.match(regex);
    if (match) {
      return match[0];
    }
  }
  return null;
}

export function classifySituationOffline(
  transcriptText: string,
  codeword: string
): SituationAnalysis {
  const normalized = transcriptText.trim();
  const cleanCodeword = codeword.trim().toLowerCase();

  if (cleanCodeword.length >= 3 && normalized.toLowerCase().includes(cleanCodeword)) {
    const preset = OFFLINE_ALERT_PRESETS.codeword;
    return {
      category: 'codeword',
      label: preset.label,
      trapLevel: 'High',
      pressureScore: 95,
      matchedPhrase: codeword.trim(),
      suggestedSender: preset.sender,
      suggestedMessage: preset.message,
    };
  }

  const stayMatch = findFirstMatch(normalized, STAY_LONGER_PATTERNS);
  const academicMatch = findFirstMatch(normalized, ACADEMIC_WORK_PATTERNS);
  const hangoutMatch = findFirstMatch(normalized, GROUP_HANGOUT_PATTERNS);

  const matchCount = [stayMatch, academicMatch, hangoutMatch].filter(Boolean).length;

  if (stayMatch) {
    const preset = OFFLINE_ALERT_PRESETS.stay_longer;
    const score = Math.min(96, 62 + matchCount * 16);
    return {
      category: 'stay_longer',
      label: preset.label,
      trapLevel: score >= 70 ? 'High' : 'Medium',
      pressureScore: score,
      matchedPhrase: stayMatch,
      suggestedSender: preset.sender,
      suggestedMessage: preset.message,
    };
  }

  if (academicMatch) {
    const preset = OFFLINE_ALERT_PRESETS.academic_work;
    const score = Math.min(92, 58 + matchCount * 15);
    return {
      category: 'academic_work',
      label: preset.label,
      trapLevel: score >= 70 ? 'High' : 'Medium',
      pressureScore: score,
      matchedPhrase: academicMatch,
      suggestedSender: preset.sender,
      suggestedMessage: preset.message,
    };
  }

  if (hangoutMatch) {
    const preset = OFFLINE_ALERT_PRESETS.group_hangout;
    const score = Math.min(90, 56 + matchCount * 15);
    return {
      category: 'group_hangout',
      label: preset.label,
      trapLevel: score >= 70 ? 'High' : 'Medium',
      pressureScore: score,
      matchedPhrase: hangoutMatch,
      suggestedSender: preset.sender,
      suggestedMessage: preset.message,
    };
  }

  const mildCue = findFirstMatch(normalized, [
    /where are you going/i,
    /chill/i,
    /busy/i,
    /free tonight/i,
    /saturday/i,
    /weekend/i,
  ]);

  if (mildCue) {
    return {
      category: 'none',
      label: 'Mild Social Chatter',
      trapLevel: 'Medium',
      pressureScore: 45,
      matchedPhrase: mildCue,
      suggestedSender: 'Ran',
      suggestedMessage: OFFLINE_ALERT_PRESETS.group_hangout.message,
    };
  }

  const level: TrapLevel = 'Low';
  return {
    category: 'none',
    label: normalized.length > 0 ? 'Normal Conversation' : 'Listening Standby',
    trapLevel: level,
    pressureScore: normalized.length > 0 ? 18 : 0,
    matchedPhrase: null,
    suggestedSender: 'Prof. Agasa',
    suggestedMessage: OFFLINE_ALERT_PRESETS.codeword.message,
  };
}

export interface SmartExcuseContext {
  transcript: string;
  codeword?: string;
  senderPreference?: string;
  isOnline?: boolean;
  useGemini?: boolean;
}

export async function fetchSmartExcuse(
  context: SmartExcuseContext
): Promise<SmartExcuseResponse> {
  const analysis = classifySituationOffline(context.transcript, context.codeword || '');
  const online =
    typeof context.isOnline === 'boolean'
      ? context.isOnline
      : typeof navigator !== 'undefined'
        ? navigator.onLine
        : false;
  const useGemini = context.useGemini !== false;

  let fallbackReason: string | undefined;

  if (online && useGemini) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch('/api/smart-excuse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          transcript: context.transcript.slice(-1200),
          situationHint: analysis.label,
          senderPreference: context.senderPreference || analysis.suggestedSender,
        }),
      });
      clearTimeout(timeout);

      if (res.ok) {
        const json = (await res.json()) as Partial<SmartExcuseResponse>;
        if (json.whatsapp_message && json.sender_name) {
          return {
            situation_type: json.situation_type || analysis.label,
            urgency_score: Math.min(10, Math.max(1, Number(json.urgency_score) || 8)),
            sender_name: json.sender_name,
            whatsapp_message: json.whatsapp_message,
            source: 'gemini-ai',
          };
        }
      } else {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        fallbackReason = errBody.error || `Gemini endpoint returned ${res.status}`;
      }
    } catch (err) {
      fallbackReason = err instanceof Error ? err.message : 'Network unavailable';
    }
  }

  return {
    situation_type: analysis.label,
    urgency_score: analysis.trapLevel === 'High' ? 9 : analysis.trapLevel === 'Medium' ? 6 : 4,
    sender_name: context.senderPreference || analysis.suggestedSender,
    whatsapp_message: analysis.suggestedMessage,
    source: 'offline-template',
    fallbackReason,
  };
}
