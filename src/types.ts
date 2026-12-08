export type TabId = 'shield' | 'simulator' | 'studio' | 'vault';

export type EscapeMode = 'fake-call' | 'whatsapp';

export type ShieldDisguiseMode = 'home-screen' | 'black-screen';

export type CallerPresetId =
  | 'agasa'
  | 'ran'
  | 'mom'
  | 'hod'
  | 'roommate'
  | 'custom';

export interface CallerContact {
  id: CallerPresetId;
  name: string;
  label: string;
  defaultMessage: string;
}

export type TrapLevel = 'Low' | 'Medium' | 'High';

export type SituationCategory =
  | 'stay_longer'
  | 'academic_work'
  | 'group_hangout'
  | 'codeword'
  | 'none';

export interface TranscriptSegment {
  id: string;
  text: string;
  timestamp: number;
}

export interface SituationAnalysis {
  category: SituationCategory;
  label: string;
  trapLevel: TrapLevel;
  pressureScore: number;
  matchedPhrase: string | null;
  suggestedSender: string;
  suggestedMessage: string;
}

export interface SmartExcuseResponse {
  situation_type: string;
  urgency_score: number;
  sender_name: string;
  whatsapp_message: string;
  source: 'gemini-ai' | 'offline-template';
  fallbackReason?: string;
}

export type RecipientType = 'Strict Teacher' | 'Parent' | 'Friend';
export type ExcuseTone = 'Polite & Formal' | 'Calm & Firm' | 'Casual & Brief' | 'Urgent';

export interface ExcuseInput {
  recipient: RecipientType;
  eventSituation: string;
  realConstraint: string;
  tone: ExcuseTone;
  studentName?: string;
  institution?: string;
}

export interface AlibiEntry {
  id: string;
  recipient: string;
  eventSituation: string;
  summary: string;
  channel: 'Excuse Studio' | 'WhatsApp Sim' | 'Fake Call' | 'Party Shield';
  timestamp: number;
}

export interface AppSettings {
  codeword: string;
  defaultEscapeMode: EscapeMode;
  disguiseMode: ShieldDisguiseMode;
  startInDisguise: boolean;
  shakeTriggerEnabled: boolean;
  voiceAnalyzerEnabled: boolean;
  smartContextOnline: boolean;
  customContactName: string;
  customContactLabel: string;
}

export interface ActiveEscapeSession {
  mode: EscapeMode;
  callerName: string;
  callerLabel: string;
  whatsappMessage: string;
  situationLabel?: string;
  urgencyScore?: number;
  source?: 'gemini-ai' | 'offline-template';
  fallbackReason?: string;
}
