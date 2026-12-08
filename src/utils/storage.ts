import type { AlibiEntry, AppSettings, CallerContact } from '../types';

const KEYS = {
  ALIBIS: 'swoosh_alibi_vault_v1',
  SETTINGS: 'swoosh_settings_v2',
};

export const DEFAULT_CALLERS: CallerContact[] = [
  {
    id: 'agasa',
    name: 'Prof. Agasa',
    label: 'Beika Lab · Gadget Desk',
    defaultMessage:
      'Urgent calibration issue on the prototype—need you back at the lab in 15 minutes!',
  },
  {
    id: 'ran',
    name: 'Ran',
    label: 'Mouri Agency · Mobile',
    defaultMessage:
      'Dad forgot the office keys again and we are locked outside the building. Can you come now?',
  },
  {
    id: 'mom',
    name: 'Mom',
    label: 'Mobile · Home',
    defaultMessage:
      'Where are you? Dad already reached near the main gate and says you have to come back right now.',
  },
  {
    id: 'hod',
    name: 'HOD',
    label: 'Department Office',
    defaultMessage:
      'Urgent: Your lab submission file did not upload properly. Fix and re-submit within 15 minutes.',
  },
  {
    id: 'roommate',
    name: 'Roommate',
    label: 'Flat 4B',
    defaultMessage:
      'Locked myself out without my keys and my phone is at 2%. Can you come back ASAP?',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  codeword: 'Case closed for tonight',
  defaultEscapeMode: 'whatsapp',
  disguiseMode: 'home-screen',
  startInDisguise: false,
  shakeTriggerEnabled: true,
  voiceAnalyzerEnabled: false,
  smartContextOnline: true,
  customContactName: 'Inspector Megure',
  customContactLabel: 'HQ Direct',
};

const SEED_ALIBIS: AlibiEntry[] = [
  {
    id: 'seed-1',
    recipient: 'Strict Teacher',
    eventSituation: 'Evening Seminar',
    summary: 'Engineering Graphics sheets finalization & submission check.',
    channel: 'Excuse Studio',
    timestamp: Date.now() - 1000 * 60 * 60 * 26,
  },
  {
    id: 'seed-2',
    recipient: 'Friend',
    eventSituation: 'Beika Roof Hangout',
    summary: 'Prof. Agasa needed urgent lab key handoff before curfew.',
    channel: 'WhatsApp Sim',
    timestamp: Date.now() - 1000 * 60 * 60 * 5,
  },
];

export function loadSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAlibiVault(): AlibiEntry[] {
  if (typeof window === 'undefined') return SEED_ALIBIS;
  try {
    const raw = window.localStorage.getItem(KEYS.ALIBIS);
    if (!raw) {
      window.localStorage.setItem(KEYS.ALIBIS, JSON.stringify(SEED_ALIBIS));
      return SEED_ALIBIS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_ALIBIS;
  } catch {
    return SEED_ALIBIS;
  }
}

export function saveAlibiVault(entries: AlibiEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEYS.ALIBIS, JSON.stringify(entries.slice(0, 100)));
  } catch {
    // Ignore storage quota errors
  }
}
