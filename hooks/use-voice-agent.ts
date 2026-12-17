import { useCallback, useEffect, useRef, useState } from 'react';
import { useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

export type AgentState = 'idle' | 'listening' | 'thinking' | 'speaking';

export type Speaker = 'user' | 'assistant';

export interface Message {
  id: string;
  role: Speaker;
  text: string;
}

export interface VoiceAgent {
  state: AgentState;
  /** Mocked microphone / voice envelope, 0..1. Drives ear ripples and mouth. */
  amplitude: SharedValue<number>;
  messages: Message[];
  currentCaption: string;
  /** Who is currently on the caption panel. */
  speaker: Speaker;
  /** Index of the word being spoken, or -1 when not speaking. */
  highlightIndex: number;
  startListening: () => void;
  stopListening: () => void;
  interrupt: () => void;
  sendText: (text: string) => void;
  /** Play the most recent assistant line again (mocked TTS replay). */
  replayLastAnswer: () => void;
  /** Dev-panel helper: jump straight into any state. */
  forceState: (next: AgentState) => void;
}

/* ------------------------------------------------------------------ */
/* Mock script — replace with real STT output once speech is wired in. */
/* ------------------------------------------------------------------ */

const GREETING =
  'வணக்கம்! நான் உழவு, உங்கள் உழவன் நண்பன். என்ன தெரிந்து கொள்ள வேண்டும்?';

interface MockTurn {
  question: string;
  answer: string;
}

/** Each completed listening turn consumes the next pair. */
const MOCK_TURNS: MockTurn[] = [
  {
    question: 'நெல் பயிருக்கு எப்போது பூச்சி மருந்து தெளிக்க வேண்டும்?',
    answer:
      'நாளை மழை பெய்ய வாய்ப்பு உள்ளது. இன்று தெளிக்க வேண்டாம். மழை நின்ற பிறகு, காலை நேரத்தில் தெளிப்பது நல்லது.',
  },
  {
    question: 'நெல் விளைச்சலுக்கு எவ்வளவு தண்ணீர் தேவை?',
    answer:
      'நடவு செய்த பிறகு இரண்டு சென்டிமீட்டர் தண்ணீர் போதும். பூக்கும் நேரத்தில் ஐந்து சென்டிமீட்டர் வரை வைத்துக் கொள்ளுங்கள்.',
  },
  {
    question: 'மானாவாரி உரம் எப்போது போட வேண்டும்?',
    answer:
      'நடவு செய்து பதினைந்து நாட்கள் கழித்து முதல் தவணை போடுங்கள். அதன் பிறகு முப்பது நாட்களில் இரண்டாம் தவணை போடலாம்.',
  },
];

/** Roughly how long the mocked speech lasts at Tamil reading pace. */
const speechDuration = (text: string) => Math.max(2600, 700 + text.length * 46);

const THINKING_MS = 2000;
/** Mocked end-of-utterance silence before the turn closes (REAL STT hook point). */
const SILENCE_MS = 4000;

let messageSeq = 0;
const nextId = () => `m${++messageSeq}`;

/** Keyword-based stand-in for the future LLM reply. */
function mockAnswerFor(text: string): string {
  if (text.includes('மழை') || text.includes('பூச்சி')) {
    return MOCK_TURNS[0].answer;
  }
  if (text.includes('தண்ணீர்') || text.includes('நீர்')) {
    return MOCK_TURNS[1].answer;
  }
  if (text.includes('உரம்')) {
    return MOCK_TURNS[2].answer;
  }
  return 'சரி, கேட்டுக்கொண்டேன். உங்கள் நிலத்தின் ஈரப்பதத்தைப் பார்த்து, நாளை காலையில் மீண்டும் சொல்கிறேன்.';
}

export function useVoiceAgent(): VoiceAgent {
  const [state, setState] = useState<AgentState>('idle');
  const [messages, setMessages] = useState<Message[]>([
    { id: nextId(), role: 'assistant', text: GREETING },
  ]);
  const [highlightIndex, setHighlightIndex] = useState(-1);

  const amplitude = useSharedValue(0);

  const stateRef = useRef<AgentState>(state);
  stateRef.current = state;

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const amplitudeTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const turnIndex = useRef(0);

  const last = messages[messages.length - 1];
  const currentCaption = last?.text ?? GREETING;
  const speaker: Speaker = last?.role ?? 'assistant';

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  const stopAmplitudeLoop = useCallback(() => {
    if (amplitudeTimer.current) {
      clearInterval(amplitudeTimer.current);
      amplitudeTimer.current = null;
    }
  }, []);

  const stopHighlightLoop = useCallback(() => {
    if (highlightTimer.current) {
      clearInterval(highlightTimer.current);
      highlightTimer.current = null;
    }
  }, []);

  /* ------------------------------------------------------------------ */
  /* Mocked mic envelope. REAL AUDIO: feed metered microphone levels     */
  /* into `amplitude` instead of this randomized timer.                  */
  /* ------------------------------------------------------------------ */
  const runAmplitude = useCallback(
    (range: [number, number]) => {
      stopAmplitudeLoop();
      const tick = () => {
        amplitude.value = withTiming(range[0] + Math.random() * (range[1] - range[0]), {
          duration: 140,
        });
      };
      tick();
      amplitudeTimer.current = setInterval(tick, 150);
    },
    [amplitude, stopAmplitudeLoop],
  );

  const goIdle = useCallback(() => {
    stopAmplitudeLoop();
    stopHighlightLoop();
    amplitude.value = withTiming(0, { duration: 300 });
    setHighlightIndex(-1);
    setState('idle');
  }, [amplitude, stopAmplitudeLoop, stopHighlightLoop]);

  /* ------------------------------------------------------------------ */
  /* Mocked TTS: reveals the answer word by word while speaking.         */
  /* REAL TTS: drive `highlightIndex` from speech-engine word callbacks  */
  /* and `amplitude` from playback metering instead of this timer.       */
  /* ------------------------------------------------------------------ */
  const speak = useCallback(
    (text: string) => {
      const parts = text.split(' ').filter(Boolean);
      const duration = speechDuration(text);
      const step = duration / Math.max(parts.length, 1);

      clearTimers();
      setState('speaking');
      setHighlightIndex(0);
      runAmplitude([0.35, 1]);

      stopHighlightLoop();
      highlightTimer.current = setInterval(() => {
        setHighlightIndex((i) => (i < parts.length - 1 ? i + 1 : i));
      }, step);

      later(() => {
        stopHighlightLoop();
        goIdle();
      }, duration + 300);
    },
    [clearTimers, goIdle, later, runAmplitude, stopHighlightLoop],
  );

  /* Mocked reasoning delay — REAL LLM: await the response here. */
  const thinkThenSpeak = useCallback(
    (answer: string) => {
      clearTimers();
      stopAmplitudeLoop();
      stopHighlightLoop();
      amplitude.value = withTiming(0, { duration: 200 });
      setHighlightIndex(-1);
      setState('thinking');
      later(() => speak(answer), THINKING_MS);
    },
    [amplitude, clearTimers, later, speak, stopAmplitudeLoop, stopHighlightLoop],
  );

  const finishListening = useCallback(() => {
    if (stateRef.current !== 'listening') return;
    clearTimers();
    stopAmplitudeLoop();
    amplitude.value = withTiming(0, { duration: 200 });

    const turn = MOCK_TURNS[turnIndex.current % MOCK_TURNS.length];
    turnIndex.current += 1;

    // REAL STT: this message comes from the recognizer transcript.
    setMessages((prev) => [...prev, { id: nextId(), role: 'user', text: turn.question }]);
    thinkThenSpeak(turn.answer);
  }, [amplitude, clearTimers, stopAmplitudeLoop, thinkThenSpeak]);

  const finishRef = useRef(finishListening);
  finishRef.current = finishListening;

  const openListening = useCallback(() => {
    clearTimers();
    stopHighlightLoop();
    setHighlightIndex(-1);
    setState('listening');
    runAmplitude([0.4, 1]);
    // Mocked silence detection closes the turn on its own.
    later(() => finishRef.current(), SILENCE_MS);
  }, [clearTimers, later, runAmplitude, stopHighlightLoop]);

  const startListening = useCallback(() => {
    if (stateRef.current === 'listening') return;
    openListening();
  }, [openListening]);

  const stopListening = useCallback(() => {
    finishRef.current();
  }, []);

  /** Tapping during speech / thinking abandons the answer and listens again. */
  const interrupt = useCallback(() => {
    openListening();
  }, [openListening]);

  const sendText = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      clearTimers();
      stopHighlightLoop();
      setMessages((prev) => [...prev, { id: nextId(), role: 'user', text: trimmed }]);
      thinkThenSpeak(mockAnswerFor(trimmed));
    },
    [clearTimers, stopHighlightLoop, thinkThenSpeak],
  );

  const replayLastAnswer = useCallback(() => {
    const lastAnswer = [...messages].reverse().find((m) => m.role === 'assistant');
    if (!lastAnswer) return;
    clearTimers();
    stopHighlightLoop();
    speak(lastAnswer.text);
  }, [clearTimers, messages, speak, stopHighlightLoop]);

  const forceState = useCallback(
    (next: AgentState) => {
      clearTimers();
      stopHighlightLoop();
      if (next === 'listening') {
        openListening();
        return;
      }
      if (next === 'thinking') {
        stopAmplitudeLoop();
        amplitude.value = withTiming(0, { duration: 200 });
        setHighlightIndex(-1);
        setState('thinking');
        return;
      }
      if (next === 'speaking') {
        speak(currentCaption);
        return;
      }
      goIdle();
    },
    [
      amplitude,
      clearTimers,
      currentCaption,
      goIdle,
      openListening,
      speak,
      stopAmplitudeLoop,
      stopHighlightLoop,
    ],
  );

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      if (amplitudeTimer.current) clearInterval(amplitudeTimer.current);
      if (highlightTimer.current) clearInterval(highlightTimer.current);
    },
    [],
  );

  return {
    state,
    amplitude,
    messages,
    currentCaption,
    speaker,
    highlightIndex: state === 'speaking' ? Math.max(highlightIndex, 0) : -1,
    startListening,
    stopListening,
    interrupt,
    sendText,
    replayLastAnswer,
    forceState,
  };
}
