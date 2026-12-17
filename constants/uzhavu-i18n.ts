/**
 * Uzhavu UI strings and mocked conversation content in Tamil and English.
 * Every user-facing string lives here so the language toggle covers the whole
 * screen. Mocked answers are stored as pairs so the transcript can switch
 * language instantly; real STT/LLM output would be stored as plain text.
 */

import type { AgentState } from '@/hooks/use-voice-agent';

export type Lang = 'ta' | 'en';

export type Bilingual = Record<Lang, string>;

export interface UiStrings {
  /** Large state word under the farmer. */
  state: Record<AgentState, string>;
  /** Screen-reader announcement on state change. */
  announce: Record<AgentState, string>;
  logoLabel: string;
  langToggleLabel: string;
  openHistory: string;
  historyButton: (count: number) => string;
  history: string;
  historySubtitle: (count: number) => string;
  close: string;
  closeHistory: string;
  typePlaceholder: string;
  typeInputLabel: string;
  send: string;
  sendLabel: string;
  closeTyping: string;
  backToVoice: string;
  typeButton: string;
  /** Shown in place of the state label while the keyboard is open. */
  typingState: string;
  micStop: string;
  micInterrupt: string;
  micStart: string;
  micHint: string;
  replay: string;
  hintListening: string;
  hintBusy: string;
  hintIdle: string;
  stateA11y: (primary: string, secondary: string) => string;
}

export const STRINGS: Record<Lang, UiStrings> = {
  ta: {
    state: { idle: 'தயார்', listening: 'கேட்கிறேன்', thinking: 'யோசிக்கிறேன்', speaking: 'பேசுகிறேன்' },
    announce: {
      idle: 'உழவு தயார்',
      listening: 'உழவு கேட்கிறது',
      thinking: 'உழவு யோசிக்கிறது',
      speaking: 'உழவு பேசுகிறது',
    },
    logoLabel: 'உழவு சின்னம்',
    langToggleLabel: 'மொழியை ஆங்கிலத்திற்கு மாற்று',
    openHistory: 'உரையாடலைத் திற',
    historyButton: (n) => `உரையாடல் வரலாறு, ${n} செய்திகள்`,
    history: 'உரையாடல்',
    historySubtitle: (n) => `CONVERSATION · ${n} MESSAGES`,
    close: 'மூடு',
    closeHistory: 'உரையாடலை மூடு',
    typePlaceholder: 'உங்கள் கேள்வியை எழுதுங்கள்…',
    typeInputLabel: 'உங்கள் கேள்வியை தமிழில் எழுதுங்கள்',
    send: 'அனுப்பு',
    sendLabel: 'கேள்வியை அனுப்பு',
    closeTyping: 'எழுத்து பயன்முறையை மூடு',
    backToVoice: 'குரல் பயன்முறைக்குத் திரும்பு',
    typeButton: 'தட்டச்சு செய்து கேள்',
    typingState: 'எழுதுங்கள், படிக்கிறேன்',
    micStop: 'கேட்பதை நிறுத்து',
    micInterrupt: 'பேச்சை நிறுத்திவிட்டு மீண்டும் கேள்',
    micStart: 'பேசத் தொடங்கு',
    micHint: 'தட்டினால் உழவு உங்கள் கேள்வியைக் கேட்கும்',
    replay: 'கடைசி பதிலை மீண்டும் கேள்',
    hintListening: 'பேசுங்கள்… முடிந்ததும் மீண்டும் தட்டவும்',
    hintBusy: 'தட்டினால் பதிலை நிறுத்தலாம்',
    hintIdle: 'கேட்க மைக்கைத் தட்டவும்',
    stateA11y: (p, s) => `நிலை: ${p}, ${s}`,
  },
  en: {
    state: { idle: 'Ready', listening: 'Listening', thinking: 'Thinking', speaking: 'Speaking' },
    announce: {
      idle: 'Uzhavu is ready',
      listening: 'Uzhavu is listening',
      thinking: 'Uzhavu is thinking',
      speaking: 'Uzhavu is speaking',
    },
    logoLabel: 'Uzhavu logo',
    langToggleLabel: 'Switch language to Tamil',
    openHistory: 'Open conversation',
    historyButton: (n) => `Conversation history, ${n} messages`,
    history: 'Conversation',
    historySubtitle: (n) => `உரையாடல் · ${n} செய்திகள்`,
    close: 'Close',
    closeHistory: 'Close conversation',
    typePlaceholder: 'Type your question…',
    typeInputLabel: 'Type your question in English',
    send: 'Send',
    sendLabel: 'Send question',
    closeTyping: 'Close typing mode',
    backToVoice: 'Back to voice mode',
    typeButton: 'Type a question',
    typingState: "Type away, I'm reading",
    micStop: 'Stop listening',
    micInterrupt: 'Stop the answer and listen again',
    micStart: 'Start speaking',
    micHint: 'Tap and Uzhavu will listen to your question',
    replay: 'Hear the last answer again',
    hintListening: 'Speak… tap again when you are done',
    hintBusy: 'Tap to stop the answer',
    hintIdle: 'Tap the mic to ask',
    stateA11y: (p, s) => `State: ${p}, ${s}`,
  },
};

/* ------------------------------------------------------------------ */
/* Mocked conversation content                                         */
/* ------------------------------------------------------------------ */

export const GREETING: Bilingual = {
  ta: 'வணக்கம்! நான் உழவு, உங்கள் உழவன் நண்பன். என்ன தெரிந்து கொள்ள வேண்டும்?',
  en: "Vanakkam! I'm Uzhavu, your farming friend. What would you like to know?",
};

export interface MockTurn {
  question: Bilingual;
  answer: Bilingual;
  /** Lower-case keywords, either language, that select this answer for typed text. */
  keywords: string[];
}

export const MOCK_TURNS: MockTurn[] = [
  {
    question: {
      ta: 'நெல் பயிருக்கு எப்போது பூச்சி மருந்து தெளிக்க வேண்டும்?',
      en: 'When should I spray pesticide on my paddy?',
    },
    answer: {
      ta: 'நாளை மழை பெய்ய வாய்ப்பு உள்ளது. இன்று தெளிக்க வேண்டாம். மழை நின்ற பிறகு, காலை நேரத்தில் தெளிப்பது நல்லது.',
      en: 'Rain is likely tomorrow, so do not spray today. Once the rain stops, spraying in the early morning works best.',
    },
    keywords: ['மழை', 'பூச்சி', 'rain', 'pest', 'spray', 'insect'],
  },
  {
    question: {
      ta: 'நெல் விளைச்சலுக்கு எவ்வளவு தண்ணீர் தேவை?',
      en: 'How much water does my paddy need?',
    },
    answer: {
      ta: 'நடவு செய்த பிறகு இரண்டு சென்டிமீட்டர் தண்ணீர் போதும். பூக்கும் நேரத்தில் ஐந்து சென்டிமீட்டர் வரை வைத்துக் கொள்ளுங்கள்.',
      en: 'After transplanting, two centimetres of standing water is enough. Keep up to five centimetres while the crop is flowering.',
    },
    keywords: ['தண்ணீர்', 'நீர்', 'water', 'irrigat'],
  },
  {
    question: {
      ta: 'மானாவாரி உரம் எப்போது போட வேண்டும்?',
      en: 'When should I apply fertiliser?',
    },
    answer: {
      ta: 'நடவு செய்து பதினைந்து நாட்கள் கழித்து முதல் தவணை போடுங்கள். அதன் பிறகு முப்பது நாட்களில் இரண்டாம் தவணை போடலாம்.',
      en: 'Give the first dose fifteen days after transplanting. You can give the second dose thirty days after that.',
    },
    keywords: ['உரம்', 'fertili', 'urea', 'manure'],
  },
];

export const FALLBACK_ANSWER: Bilingual = {
  ta: 'சரி, கேட்டுக்கொண்டேன். உங்கள் நிலத்தின் ஈரப்பதத்தைப் பார்த்து, நாளை காலையில் மீண்டும் சொல்கிறேன்.',
  en: "Okay, noted. I'll check your field's moisture and tell you again tomorrow morning.",
};
