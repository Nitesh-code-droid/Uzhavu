import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createAudioPlayer,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type AudioPlayer,
  type AudioStatus,
} from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import {
  sendTextTurn,
  sendVoiceTurn,
  synthesizeTts,
  type HistoryTurn,
} from '@/constants/engine-api';
import { GREETING, type Bilingual, type Lang } from '@/constants/uzhavu-i18n';

export type AgentState = 'idle' | 'listening' | 'thinking' | 'speaking';

export type Speaker = 'user' | 'assistant';

export interface Message {
  id: string;
  role: Speaker;
  /** Text in the current language. */
  text: string;
}

/** Stored form: greeting keeps both languages; engine replies store plain text + turn language. */
interface StoredMessage {
  id: string;
  role: Speaker;
  content: Bilingual | string;
  lang?: Lang;
  isError?: boolean;
}

interface CachedAudio {
  audioBase64: string;
  ttsText: string;
  lang: Lang;
}

const localize = (content: Bilingual | string, lang: Lang) =>
  typeof content === 'string' ? content : content[lang];

export interface VoiceAgent {
  state: AgentState;
  /** Microphone / voice envelope, 0..1. Drives ear ripples and mouth. */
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
  /** Play the most recent assistant line again via Indic-TTS. */
  replayLastAnswer: () => void;
  /** Dev-panel helper: jump straight into any state. */
  forceState: (next: AgentState) => void;
}

const speechDuration = (text: string) => Math.max(2400, 700 + text.length * 46);

// Tiny valid 1-sample silent WAV to unlock HTML5 Audio autoplay inside user click handlers on Web.
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

let messageSeq = 0;
const nextId = () => `m${++messageSeq}`;

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function base64WavToPlayableUri(base64: string): Promise<{ uri: string; cleanup?: () => void }> {
  const bytes = decodeBase64ToBytes(base64);
  if (Platform.OS === 'web') {
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    return {
      uri: url,
      cleanup: () => URL.revokeObjectURL(url),
    };
  }

  const file = new File(
    Paths.cache,
    `uzhavu-tts-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.wav`,
  );
  file.create({ overwrite: true });
  await file.write(bytes);
  return {
    uri: file.uri,
    cleanup: () => {
      try {
        if (file.exists) file.delete();
      } catch {
        // Best-effort cache cleanup.
      }
    },
  };
}

export function useVoiceAgent(lang: Lang = 'ta'): VoiceAgent {
  const [state, setState] = useState<AgentState>('idle');
  const [stored, setStored] = useState<StoredMessage[]>(() => [
    { id: nextId(), role: 'assistant', content: GREETING },
  ]);
  const messages = useMemo<Message[]>(
    () => stored.map((m) => ({ id: m.id, role: m.role, text: localize(m.content, lang) })),
    [stored, lang],
  );
  const [highlightIndex, setHighlightIndex] = useState(-1);

  const amplitude = useSharedValue(0);

  const stateRef = useRef<AgentState>(state);
  const langRef = useRef(lang);
  const messagesRef = useRef(messages);
  const storedRef = useRef(stored);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    storedRef.current = stored;
  }, [stored]);

  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });
  const recorderState = useAudioRecorderState(recorder, 100);

  const playerRef = useRef<AudioPlayer | null>(null);
  const webAudioRef = useRef<HTMLAudioElement | null>(null);
  const webAudioUnlockedRef = useRef(false);

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const amplitudeTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const audioCacheRef = useRef<Map<string, CachedAudio>>(new Map());
  const activeCleanupRef = useRef<(() => void) | null>(null);
  const activeWordsRef = useRef<string[]>([]);
  const playbackStartedRef = useRef(false);
  const playbackTokenRef = useRef(0);
  const listeningTokenRef = useRef(0);

  const last = messages[messages.length - 1];
  const currentCaption = last?.text ?? GREETING[lang];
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

  const cleanupPlaybackSource = useCallback(() => {
    if (activeCleanupRef.current) {
      activeCleanupRef.current();
      activeCleanupRef.current = null;
    }
  }, []);

  const stopActiveAudio = useCallback(() => {
    if (Platform.OS === 'web') {
      const audio = webAudioRef.current;
      if (audio) {
        audio.ontimeupdate = null;
        audio.onended = null;
        audio.onerror = null;
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // Ignore reset errors.
        }
      }
      return;
    }
    try {
      playerRef.current?.pause();
    } catch {
      // Ignore if player is not loaded yet.
    }
  }, []);

  const primeWebAudio = useCallback(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (!webAudioRef.current) {
      webAudioRef.current = new window.Audio();
    }
    if (webAudioUnlockedRef.current) return;
    const audio = webAudioRef.current;
    webAudioUnlockedRef.current = true;
    audio.src = SILENT_WAV_DATA_URI;
    audio.muted = true;
    void audio
      .play()
      .then(() => {
        audio.pause();
        audio.muted = false;
        audio.currentTime = 0;
      })
      .catch(() => {
        audio.muted = false;
        webAudioUnlockedRef.current = false;
      });
  }, []);

  const cancelInFlightRequest = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const runAmplitude = useCallback(
    (range: [number, number]) => {
      stopAmplitudeLoop();
      const tick = () => {
        amplitude.set(
          withTiming(range[0] + Math.random() * (range[1] - range[0]), {
            duration: 140,
          }),
        );
      };
      tick();
      amplitudeTimer.current = setInterval(tick, 150);
    },
    [amplitude, stopAmplitudeLoop],
  );

  const goIdle = useCallback(() => {
    playbackTokenRef.current += 1;
    playbackStartedRef.current = false;
    clearTimers();
    stopAmplitudeLoop();
    stopHighlightLoop();
    stopActiveAudio();
    cleanupPlaybackSource();
    amplitude.set(withTiming(0, { duration: 300 }));
    setHighlightIndex(-1);
    setState('idle');
  }, [amplitude, cleanupPlaybackSource, clearTimers, stopActiveAudio, stopAmplitudeLoop, stopHighlightLoop]);

  const speakFallbackTimerOnly = useCallback(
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

  const playAudioResponse = useCallback(
    async (displayText: string, audioBase64?: string) => {
      if (!audioBase64) {
        speakFallbackTimerOnly(displayText);
        return;
      }

      const token = ++playbackTokenRef.current;
      playbackStartedRef.current = false;
      const words = displayText.split(' ').filter(Boolean);
      activeWordsRef.current = words;

      clearTimers();
      stopHighlightLoop();
      stopActiveAudio();
      cleanupPlaybackSource();

      try {
        if (Platform.OS !== 'web') {
          await setAudioModeAsync({
            allowsRecording: false,
            playsInSilentMode: true,
          });
        }
        const { uri, cleanup } = await base64WavToPlayableUri(audioBase64);
        if (token !== playbackTokenRef.current) {
          cleanup?.();
          return;
        }
        activeCleanupRef.current = cleanup ?? null;
        setState('speaking');
        setHighlightIndex(0);
        runAmplitude([0.35, 0.95]);

        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          if (!webAudioRef.current) {
            webAudioRef.current = new window.Audio();
          }
          const audio = webAudioRef.current;
          audio.muted = false;
          audio.ontimeupdate = () => {
            if (token !== playbackTokenRef.current) return;
            if (words.length > 0 && audio.duration > 0 && Number.isFinite(audio.duration)) {
              const progress = Math.min(1, Math.max(0, audio.currentTime / audio.duration));
              const idx = Math.min(words.length - 1, Math.floor(progress * words.length));
              setHighlightIndex((prev) => (prev === idx ? prev : idx));
            }
          };
          audio.onended = () => {
            if (token === playbackTokenRef.current) {
              goIdle();
            }
          };
          audio.onerror = () => {
            if (token === playbackTokenRef.current) {
              speakFallbackTimerOnly(displayText);
            }
          };
          audio.src = uri;
          audio.currentTime = 0;
          try {
            await audio.play();
          } catch {
            if (token === playbackTokenRef.current) {
              speakFallbackTimerOnly(displayText);
            }
          }
          return;
        }

        const player = playerRef.current;
        if (!player) {
          cleanup?.();
          speakFallbackTimerOnly(displayText);
          return;
        }
        player.replace(uri);
        player.play();

        // Safety timeout in case a native device misses `didJustFinish`.
        later(() => {
          if (token === playbackTokenRef.current && stateRef.current === 'speaking') {
            goIdle();
          }
        }, Math.max(25000, speechDuration(displayText) + 12000));
      } catch {
        if (token === playbackTokenRef.current) {
          speakFallbackTimerOnly(displayText);
        }
      }
    },
    [
      cleanupPlaybackSource,
      clearTimers,
      goIdle,
      later,
      runAmplitude,
      speakFallbackTimerOnly,
      stopActiveAudio,
      stopHighlightLoop,
    ],
  );

  /* Drive live mic amplitude from expo-audio metering while listening. */
  useEffect(() => {
    if (state !== 'listening') return;
    if (typeof recorderState.metering === 'number') {
      const normalized = Math.min(1, Math.max(0.15, (recorderState.metering + 55) / 55));
      amplitude.set(withTiming(normalized, { duration: 95 }));
    }
  }, [amplitude, recorderState.metering, state]);

  /* Lazily create client-side native AudioPlayer (web uses HTMLAudioElement directly). */
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const player = createAudioPlayer(null, { updateInterval: 80 });
    playerRef.current = player;
    const sub = player.addListener('playbackStatusUpdate', (status: AudioStatus) => {
      if (stateRef.current !== 'speaking' || playbackTokenRef.current === 0) return;

      if (status.playing) {
        playbackStartedRef.current = true;
      }

      const words = activeWordsRef.current;
      if (words.length > 0 && status.duration > 0) {
        const progress = Math.min(1, Math.max(0, status.currentTime / status.duration));
        const idx = Math.min(words.length - 1, Math.floor(progress * words.length));
        setHighlightIndex((prev) => (prev === idx ? prev : idx));
      }

      if ((status.didJustFinish && playbackStartedRef.current) || status.error) {
        goIdle();
      }
    });

    return () => {
      sub.remove();
      playerRef.current = null;
      try {
        player.remove();
      } catch {
        // Ignore cleanup errors.
      }
    };
  }, [goIdle]);

  const buildHistory = useCallback((): HistoryTurn[] => {
    return storedRef.current
      .slice(1)
      .filter((m) => !m.isError)
      .map((m) => ({ role: m.role, text: localize(m.content, langRef.current).trim() }))
      .filter((m) => m.text.length > 0)
      .slice(-8);
  }, []);

  const appendErrorNotice = useCallback((err: unknown) => {
    const detail = err instanceof Error ? err.message : String(err);
    const msg: Bilingual = {
      ta: `மன்னிக்கவும், இணைப்பில் சிக்கல் உள்ளது (${detail}). எஞ்சின் சர்வர் ஓடுகிறதா எனப் பார்க்கவும்.`,
      en: `Sorry, connection error (${detail}). Please verify the engine server is running.`,
    };
    setStored((prev) => [...prev, { id: nextId(), role: 'assistant', content: msg, isError: true }]);
  }, []);

  const beginListening = useCallback(async () => {
    primeWebAudio();
    const token = ++listeningTokenRef.current;
    playbackTokenRef.current += 1;
    cancelInFlightRequest();
    clearTimers();
    stopHighlightLoop();
    stopActiveAudio();
    cleanupPlaybackSource();

    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted || token !== listeningTokenRef.current) {
        if (!perm.granted) {
          const denied: Bilingual = {
            ta: 'மைக்ரோஃபோன் அனுமதி தேவை. தயவுசெய்து அனுமதி கொடுங்கள் அல்லது தட்டச்சு செய்து கேளுங்கள்.',
            en: 'Microphone permission is required. Please allow mic access or type your question.',
          };
          setStored((prev) => [...prev, { id: nextId(), role: 'assistant', content: denied, isError: true }]);
        }
        setState('idle');
        amplitude.set(withTiming(0, { duration: 200 }));
        return;
      }

      if (Platform.OS !== 'web') {
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });
      }

      await recorder.prepareToRecordAsync();
      if (token !== listeningTokenRef.current) return;

      setHighlightIndex(-1);
      setState('listening');
      runAmplitude([0.25, 0.55]);
      recorder.record();
    } catch (err) {
      if (token === listeningTokenRef.current) {
        appendErrorNotice(err);
        goIdle();
      }
    }
  }, [
    amplitude,
    appendErrorNotice,
    cancelInFlightRequest,
    cleanupPlaybackSource,
    clearTimers,
    goIdle,
    primeWebAudio,
    recorder,
    runAmplitude,
    stopActiveAudio,
    stopHighlightLoop,
  ]);

  const finishListening = useCallback(async () => {
    if (stateRef.current !== 'listening') return;
    primeWebAudio();
    listeningTokenRef.current += 1;
    clearTimers();
    stopAmplitudeLoop();
    amplitude.set(withTiming(0, { duration: 200 }));
    setHighlightIndex(-1);
    setState('thinking');

    const history = buildHistory();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await recorder.stop();
      if (Platform.OS !== 'web') {
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });
      }

      const recordingUri = recorder.uri;
      if (!recordingUri) {
        goIdle();
        return;
      }

      const turnLang = langRef.current;
      // Sequential engine call: engine1 (Tamil) or engine2 (English)
      const turn = await sendVoiceTurn({
        recordingUri,
        lang: turnLang,
        history,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      const userLine =
        turn.input_text.trim() ||
        (turnLang === 'en' ? '(Voice question)' : '(குரல் கேள்வி)');
      const assistantId = nextId();
      audioCacheRef.current.set(assistantId, {
        audioBase64: turn.audio_base64,
        ttsText: turn.tts_text || turn.response_text,
        lang: turnLang,
      });

      setStored((prev) => [
        ...prev,
        { id: nextId(), role: 'user', content: userLine, lang: turnLang },
        { id: assistantId, role: 'assistant', content: turn.response_text, lang: turnLang },
      ]);

      await playAudioResponse(turn.response_text, turn.audio_base64);
    } catch (err) {
      if (controller.signal.aborted) return;
      appendErrorNotice(err);
      goIdle();
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }, [
    amplitude,
    appendErrorNotice,
    buildHistory,
    clearTimers,
    goIdle,
    playAudioResponse,
    primeWebAudio,
    recorder,
    stopAmplitudeLoop,
  ]);

  const startListening = useCallback(() => {
    if (stateRef.current === 'listening') return;
    void beginListening();
  }, [beginListening]);

  const stopListening = useCallback(() => {
    void finishListening();
  }, [finishListening]);

  /** Tapping during speech / thinking abandons the answer and listens again. */
  const interrupt = useCallback(() => {
    void beginListening();
  }, [beginListening]);

  const sendText = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      primeWebAudio();
      listeningTokenRef.current += 1;
      playbackTokenRef.current += 1;
      cancelInFlightRequest();
      clearTimers();
      stopAmplitudeLoop();
      stopHighlightLoop();
      stopActiveAudio();
      cleanupPlaybackSource();

      const turnLang = langRef.current;
      const history = buildHistory();
      setStored((prev) => [...prev, { id: nextId(), role: 'user', content: trimmed, lang: turnLang }]);
      amplitude.set(withTiming(0, { duration: 200 }));
      setHighlightIndex(-1);
      setState('thinking');

      const controller = new AbortController();
      abortRef.current = controller;

      void (async () => {
        try {
          // Sequential engine call: engine1 (Tamil) or engine2 (English)
          const turn = await sendTextTurn({
            text: trimmed,
            lang: turnLang,
            history,
            signal: controller.signal,
          });
          if (controller.signal.aborted) return;

          const assistantId = nextId();
          audioCacheRef.current.set(assistantId, {
            audioBase64: turn.audio_base64,
            ttsText: turn.tts_text || turn.response_text,
            lang: turnLang,
          });
          setStored((prev) => [
            ...prev,
            { id: assistantId, role: 'assistant', content: turn.response_text, lang: turnLang },
          ]);
          await playAudioResponse(turn.response_text, turn.audio_base64);
        } catch (err) {
          if (controller.signal.aborted) return;
          appendErrorNotice(err);
          goIdle();
        } finally {
          if (abortRef.current === controller) {
            abortRef.current = null;
          }
        }
      })();
    },
    [
      amplitude,
      appendErrorNotice,
      buildHistory,
      cancelInFlightRequest,
      cleanupPlaybackSource,
      clearTimers,
      goIdle,
      playAudioResponse,
      primeWebAudio,
      stopActiveAudio,
      stopAmplitudeLoop,
      stopHighlightLoop,
    ],
  );

  const replayLastAnswer = useCallback(() => {
    const lastAnswer = [...messagesRef.current].reverse().find((m) => m.role === 'assistant');
    if (!lastAnswer) return;

    primeWebAudio();
    cancelInFlightRequest();
    clearTimers();
    stopHighlightLoop();

    const activeLang = langRef.current;
    const isGreeting = lastAnswer.id === storedRef.current[0]?.id;
    const storedEntry = storedRef.current.find((m) => m.id === lastAnswer.id);
    const cached = audioCacheRef.current.get(lastAnswer.id);
    if (cached?.audioBase64 && (!isGreeting || cached.lang === activeLang)) {
      void playAudioResponse(lastAnswer.text, cached.audioBase64);
      return;
    }

    const ttsInput = isGreeting ? GREETING[activeLang] : lastAnswer.text;
    const ttsLang: Lang = isGreeting ? activeLang : storedEntry?.lang ?? cached?.lang ?? activeLang;
    const controller = new AbortController();
    abortRef.current = controller;
    setState('thinking');

    void (async () => {
      try {
        const res = await synthesizeTts({ text: ttsInput, lang: ttsLang, signal: controller.signal });
        if (controller.signal.aborted) return;
        audioCacheRef.current.set(lastAnswer.id, {
          audioBase64: res.audio_base64,
          ttsText: ttsInput,
          lang: ttsLang,
        });
        await playAudioResponse(lastAnswer.text, res.audio_base64);
      } catch {
        if (!controller.signal.aborted) {
          speakFallbackTimerOnly(lastAnswer.text);
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    })();
  }, [
    cancelInFlightRequest,
    clearTimers,
    playAudioResponse,
    primeWebAudio,
    speakFallbackTimerOnly,
    stopHighlightLoop,
  ]);

  const forceState = useCallback(
    (next: AgentState) => {
      cancelInFlightRequest();
      clearTimers();
      stopHighlightLoop();
      stopActiveAudio();
      if (next === 'listening') {
        setHighlightIndex(-1);
        setState('listening');
        runAmplitude([0.4, 1]);
        return;
      }
      if (next === 'thinking') {
        stopAmplitudeLoop();
        amplitude.set(withTiming(0, { duration: 200 }));
        setHighlightIndex(-1);
        setState('thinking');
        return;
      }
      if (next === 'speaking') {
        speakFallbackTimerOnly(currentCaption);
        return;
      }
      goIdle();
    },
    [
      amplitude,
      cancelInFlightRequest,
      clearTimers,
      currentCaption,
      goIdle,
      runAmplitude,
      speakFallbackTimerOnly,
      stopActiveAudio,
      stopAmplitudeLoop,
      stopHighlightLoop,
    ],
  );

  /* Switching language mid-turn cleanly resets active speech/recording/in-flight requests while keeping conversation history. */
  const prevLang = useRef(lang);
  useEffect(() => {
    if (prevLang.current === lang) return;
    prevLang.current = lang;
    listeningTokenRef.current += 1;
    cancelInFlightRequest();
    if (stateRef.current === 'listening') {
      void recorder.stop().catch(() => {});
    }
    if (stateRef.current !== 'idle') {
      goIdle();
    }
  }, [lang, cancelInFlightRequest, goIdle, recorder]);

  useEffect(
    () => () => {
      listeningTokenRef.current += 1;
      playbackTokenRef.current += 1;
      abortRef.current?.abort();
      timers.current.forEach(clearTimeout);
      timers.current = [];
      if (amplitudeTimer.current) clearInterval(amplitudeTimer.current);
      if (highlightTimer.current) clearInterval(highlightTimer.current);
      stopActiveAudio();
      if (activeCleanupRef.current) activeCleanupRef.current();
    },
    [stopActiveAudio],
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
