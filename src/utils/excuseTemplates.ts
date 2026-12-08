import type { ExcuseInput, ExcuseTone, RecipientType } from '../types';

export function generateExcuseMessage(input: ExcuseInput): string {
  const event = input.eventSituation.trim() || 'the session today';
  const constraint = input.realConstraint.trim() || 'an urgent commitment';
  const recipient: RecipientType = input.recipient;
  const tone: ExcuseTone = input.tone;

  if (recipient === 'Strict Teacher') {
    switch (tone) {
      case 'Polite & Formal':
        return `Respected Sir/Ma'am, I sincerely apologize for the short notice, but I will not be able to attend ${event} due to ${constraint}. I have coordinated with a classmate to collect all notes and will submit any pending work promptly.`;
      case 'Calm & Firm':
        return `Good day Sir/Ma'am. Due to ${constraint}, I am unable to attend ${event}. I will catch up on covered material and complete all required submissions on schedule.`;
      case 'Urgent':
        return `Respected Sir/Ma'am, an urgent situation regarding ${constraint} requires my immediate attention, so I must miss ${event}. I will follow up with a formal leave note shortly.`;
      case 'Casual & Brief':
      default:
        return `Hello Sir/Ma'am, apologies for the inconvenience—I have to miss ${event} because of ${constraint}. I will review today's notes by evening.`;
    }
  }

  if (recipient === 'Parent') {
    switch (tone) {
      case 'Polite & Formal':
        return `Hey, I won't be able to make it to ${event} today because I need to take care of ${constraint}. Let's catch up properly once this is sorted out.`;
      case 'Calm & Firm':
        return `Just letting you know clearly—I have to skip ${event} because of ${constraint}. I'll call you later tonight once I'm free.`;
      case 'Urgent':
        return `Quick heads up, ${constraint} just came up unexpectedly so I have to skip ${event} right now. Texting you as soon as I'm settled.`;
      case 'Casual & Brief':
      default:
        return `Hey! Skipping ${event} today—stuck dealing with ${constraint}. Talk in a bit!`;
    }
  }

  // Friend
  switch (tone) {
    case 'Polite & Formal':
      return `Hey, really sorry to bail on ${event}, something came up with ${constraint} that I genuinely can't push. Let's reschedule for later this week!`;
    case 'Calm & Firm':
      return `Hey, I'm sitting ${event} out today—dealing with ${constraint} and need to stay focused on it. Catch you guys next time.`;
    case 'Urgent':
      return `Ugh, bad timing—${constraint} just blew up on my end so I can't make ${event}. Have fun without me and catch you soon!`;
    case 'Casual & Brief':
    default:
      return `Hey! Gotta pass on ${event} today because of ${constraint}. Catch you next round!`;
  }
}

export function generatePushbackReply(
  recipient: RecipientType,
  realConstraint: string,
  pushbackText: string,
  tone: ExcuseTone
): string {
  const constraint = realConstraint.trim() || 'my prior commitment';
  const pushback = pushbackText.trim().toLowerCase();

  const mentionsJustBrief = /10 min|ten min|quick|just drop by|half hour|30 min/i.test(pushback);
  const mentionsEveryone = /everyone|all of us|whole group|only you/i.test(pushback);
  const mentionsMandatory = /have to|must|mandatory|compulsory|no excuse/i.test(pushback);

  if (recipient === 'Strict Teacher') {
    if (mentionsMandatory) {
      return `I completely understand the attendance requirement, Sir/Ma'am. However, ${constraint} cannot be deferred today. I am attaching/bringing a formal leave application and will ensure zero backlog on coursework.`;
    }
    return `Thank you for understanding, Sir/Ma'am. Unfortunately, ${constraint} prevents me from attending even briefly today. I will submit my catch-up work and leave letter by tomorrow morning.`;
  }

  if (recipient === 'Parent') {
    if (mentionsJustBrief) {
      return `I hear you, and I wish I could drop in even for 10 minutes, but ${constraint} really needs my full focus right now. Let's plan a proper catch-up tomorrow instead.`;
    }
    return `I understand why you want me there, and I'm sorry to miss out. ${constraint} isn't flexible today, so I need to stay put and finish it cleanly.`;
  }

  // Friend
  if (mentionsJustBrief) {
    return `I'd honestly love to swing by for 10 minutes, but once I step out I won't wrap up ${constraint} in time. Go ahead without me tonight—next one's on me.`;
  }
  if (mentionsEveryone) {
    return `FOMO is real knowing everyone's there, trust me! Still stuck with ${constraint} tonight though, so I'm locking in and catching you all next weekend.`;
  }
  if (tone === 'Calm & Firm' || mentionsMandatory) {
    return `Appreciate the nudge, seriously, but I genuinely can't make it work around ${constraint} today. Hope you have a great time—let's catch up soon.`;
  }

  return `Totally wish I could swing it, just can't leave ${constraint} hanging right now. Have a blast tonight and send pics!`;
}

export interface LeaveLetterLines {
  dateStr: string;
  toLines: string[];
  subject: string;
  salutation: string;
  bodyParagraphs: string[];
  closingLines: string[];
}

export function buildLeaveLetterContent(input: ExcuseInput): LeaveLetterLines {
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const studentName = input.studentName?.trim() || 'Alex Mercer';
  const institution = input.institution?.trim() || 'Department of Engineering & Applied Sciences';
  const event = input.eventSituation.trim() || 'classes and scheduled academic sessions';
  const constraint = input.realConstraint.trim() || 'an unavoidable personal/medical constraint';

  const toLines =
    input.recipient === 'Strict Teacher'
      ? ['The Head of Department / Class Coordinator', institution]
      : ['To Whom It May Concern', institution];

  return {
    dateStr,
    toLines,
    subject: `Subject: Formal Leave Application — Absence from ${event}`,
    salutation: 'Respected Sir / Madam,',
    bodyParagraphs: [
      `I am writing to formally request leave of absence from ${event} scheduled for ${dateStr}. Due to ${constraint}, I am unable to attend in person and must address this matter promptly.`,
      `I have already arranged to obtain class notes and project instructions from my peers so that my academic progress remains uninterrupted. All pending assignments or laboratory deliverables will be submitted on time.`,
      `I kindly request you to grant me leave for this duration. Thank you for your time and consideration.`,
    ],
    closingLines: ['Yours sincerely,', studentName, institution],
  };
}
