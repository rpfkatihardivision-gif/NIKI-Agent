import {
  AssistantLanguage,
  VoiceGender,
  VoiceProfileId,
  VoiceSample,
  VoiceVerificationResult,
} from '../types';

export interface VoiceProfileOption {
  id: VoiceProfileId;
  name: string;
  gender: VoiceGender;
  tone: string;
  stylePrompt: string;
  geminiVoiceName: string;
  devicePitchOffset: number;
}

export interface LanguageOption {
  id: AssistantLanguage;
  label: string;
  nativeLabel: string;
  speechRecLang: string;
  ttsLang: string;
  sampleGreeting: string;
}

export const LANGUAGE_CATALOG: LanguageOption[] = [
  {
    id: 'bilingual',
    label: 'Bilingual (English & Hindi)',
    nativeLabel: 'English + हिन्दी',
    speechRecLang: 'en-IN',
    ttsLang: 'en-IN',
    sampleGreeting: 'Hello! Main NIKI hoon, aapki personal voice assistant. Main English aur Hindi dono mein madad kar sakti hoon.',
  },
  {
    id: 'en',
    label: 'English (India / Global)',
    nativeLabel: 'English',
    speechRecLang: 'en-IN',
    ttsLang: 'en-IN',
    sampleGreeting: 'Hello! I am NIKI, your personal AI voice assistant. Ready for calls, messages, and documents.',
  },
  {
    id: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    speechRecLang: 'hi-IN',
    ttsLang: 'hi-IN',
    sampleGreeting: 'नमस्ते! मैं निकी हूँ, आपकी पर्सनल असिस्टेंट। बताइए आज मैं आपकी क्या सहायता करूँ?',
  },
  {
    id: 'hinglish',
    label: 'Hinglish (Mixed)',
    nativeLabel: 'Hinglish',
    speechRecLang: 'en-IN',
    ttsLang: 'hi-IN',
    sampleGreeting: 'Hi! Main NIKI hoon. Aap mujhe calls, WhatsApp messages ya file reading ke liye bol sakte hain.',
  },
  {
    id: 'bn',
    label: 'Bengali',
    nativeLabel: 'বাংলা',
    speechRecLang: 'bn-IN',
    ttsLang: 'bn-IN',
    sampleGreeting: 'নমস্কার! আমি নিকি, আপনার পার্সোনাল এআই অ্যাসিস্ট্যান্ট।',
  },
  {
    id: 'mr',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    speechRecLang: 'mr-IN',
    ttsLang: 'mr-IN',
    sampleGreeting: 'नमस्कार! मी निकी आहे, तुमची वैयक्तिक सहाय्यक.',
  },
  {
    id: 'ta',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    speechRecLang: 'ta-IN',
    ttsLang: 'ta-IN',
    sampleGreeting: 'வணக்கம்! நான் நிக்கி, உங்கள் தனிப்பட்ட AI உதவியாளர்.',
  },
  {
    id: 'te',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    speechRecLang: 'te-IN',
    ttsLang: 'te-IN',
    sampleGreeting: 'నమస్కారం! నేను నికీ, మీ వ్యక్తిగత సహాయకురాలిని.',
  },
  {
    id: 'gu',
    label: 'Gujarati',
    nativeLabel: 'ગુજરાતી',
    speechRecLang: 'gu-IN',
    ttsLang: 'gu-IN',
    sampleGreeting: 'નમસ્તે! હું નિકી છું, તમારી પર્સનલ વૉઇસ આસિસ્ટન્ટ.',
  },
  {
    id: 'pa',
    label: 'Punjabi',
    nativeLabel: 'ਪੰਜਾਬੀ',
    speechRecLang: 'pa-IN',
    ttsLang: 'pa-IN',
    sampleGreeting: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਨਿੱਕੀ ਹਾਂ, ਤੁਹਾਡੀ ਪਰਸਨਲ ਅਸਿਸਟੈਂਟ।',
  },
];

export const VOICE_CATALOG: VoiceProfileOption[] = [
  {
    id: 'kore',
    name: 'Kore',
    gender: 'female',
    tone: 'Warm & Expressive',
    stylePrompt: 'Warm, articulate, friendly personal assistant',
    geminiVoiceName: 'Kore',
    devicePitchOffset: 0.08,
  },
  {
    id: 'zephyr',
    name: 'Zephyr',
    gender: 'female',
    tone: 'Bright & Gentle',
    stylePrompt: 'Bright, cheerful, clear conversational assistant',
    geminiVoiceName: 'Zephyr',
    devicePitchOffset: 0.14,
  },
  {
    id: 'aoede',
    name: 'Aoede',
    gender: 'female',
    tone: 'Soft & Natural',
    stylePrompt: 'Soft, calm, empathetic female voice',
    geminiVoiceName: 'Aoede',
    devicePitchOffset: 0.04,
  },
  {
    id: 'leda',
    name: 'Leda',
    gender: 'female',
    tone: 'Crisp & Executive',
    stylePrompt: 'Crisp, poised, professional executive secretary',
    geminiVoiceName: 'Leda',
    devicePitchOffset: 0.0,
  },
  {
    id: 'puck',
    name: 'Puck',
    gender: 'male',
    tone: 'Friendly & Natural',
    stylePrompt: 'Warm, approachable, energetic male assistant',
    geminiVoiceName: 'Puck',
    devicePitchOffset: -0.1,
  },
  {
    id: 'charon',
    name: 'Charon',
    gender: 'male',
    tone: 'Deep & Authoritative',
    stylePrompt: 'Deep, calm, authoritative male voice',
    geminiVoiceName: 'Charon',
    devicePitchOffset: -0.22,
  },
  {
    id: 'fenrir',
    name: 'Fenrir',
    gender: 'male',
    tone: 'Clear & Dynamic',
    stylePrompt: 'Clear, upbeat, confident male voice',
    geminiVoiceName: 'Fenrir',
    devicePitchOffset: -0.14,
  },
  {
    id: 'orus',
    name: 'Orus',
    gender: 'male',
    tone: 'Steady & Calm',
    stylePrompt: 'Steady, composed, reassuring male secretary',
    geminiVoiceName: 'Orus',
    devicePitchOffset: -0.18,
  },
];

export interface RecordedVoiceData {
  durationSec: number;
  spectralVector: number[];
  pitchHz: number;
  energyRms: number;
  audioDataUrl: string;
}

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioCallbacks: { onEnd?: () => void; onError?: () => void } | null = null;
let activeSpeakToken = 0;

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getAvailableTtsVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  return window.speechSynthesis.getVoices();
}

export function getLanguageMeta(langId: AssistantLanguage): LanguageOption {
  return LANGUAGE_CATALOG.find((l) => l.id === langId) || LANGUAGE_CATALOG[0];
}

export function getVoiceProfileMeta(profileId: VoiceProfileId): VoiceProfileOption {
  return VOICE_CATALOG.find((v) => v.id === profileId) || VOICE_CATALOG[0];
}

export function getWakeGreetingText(
  language: AssistantLanguage,
  gender: VoiceGender,
  ownerName: string
): { text: string; lang: 'en' | 'hi' } {
  const cleanName = ownerName && ownerName !== 'Owner' ? ownerName.split(' ')[0] : '';
  if (language === 'hi') {
    const verb = gender === 'male' ? 'सकता' : 'सकती';
    return {
      text: cleanName
        ? `नमस्ते ${cleanName}! बताइए, निकी आपकी क्या मदद कर ${verb} है?`
        : `नमस्ते! बताइए, निकी आपकी क्या मदद कर ${verb} है?`,
      lang: 'hi',
    };
  }
  if (language === 'hinglish') {
    return {
      text: cleanName
        ? `Hi ${cleanName}! Bataiye, how can NIKI help?`
        : 'Hi! Bataiye, how can NIKI help?',
      lang: 'en',
    };
  }
  return {
    text: cleanName ? `Hi ${cleanName}! How can NIKI help?` : 'Hi! How can NIKI help?',
    lang: 'en',
  };
}

function speakWithBrowserDevice(
  text: string,
  options: {
    language?: AssistantLanguage | 'en' | 'hi';
    gender?: VoiceGender;
    voiceProfile?: VoiceProfileId;
    rate?: number;
    pitch?: number;
    voiceURI?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): void {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    options.onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();

  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const langMeta = options.language ? getLanguageMeta(options.language as AssistantLanguage) : null;
  const targetLang = hasDevanagari
    ? 'hi-IN'
    : options.language === 'hi'
    ? 'hi-IN'
    : langMeta?.ttsLang || 'en-IN';
  utterance.lang = targetLang;

  const gender: VoiceGender = options.gender ?? 'female';
  const profile = options.voiceProfile ? getVoiceProfileMeta(options.voiceProfile) : null;

  if (options.voiceURI) {
    const customVoice = voices.find((v) => v.voiceURI === options.voiceURI);
    if (customVoice) utterance.voice = customVoice;
  } else {
    const langPrefix = targetLang.slice(0, 2).toLowerCase();
    const femaleHint =
      /(female|neerja|swara|kalpana|heera|lekha|samantha|victoria|zira|karen|serena|aria|jenny|natasha|aditi|raveena|priya|veena)/i;
    const maleHint =
      /(male|prabhat|madhur|hemant|rishi|daniel|david|alex|mark|george|ryan|guy|christopher|ravi)/i;
    const genderRegex = gender === 'male' ? maleHint : femaleHint;

    const langVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
    const exactLangVoices = voices.filter((v) => v.lang.toLowerCase() === targetLang.toLowerCase());
    const preferred =
      exactLangVoices.find((v) => genderRegex.test(v.name)) ||
      langVoices.find((v) => genderRegex.test(v.name)) ||
      exactLangVoices[0] ||
      langVoices[0] ||
      voices.find((v) => genderRegex.test(v.name)) ||
      voices[0];
    if (preferred) utterance.voice = preferred;
  }

  const basePitch = options.pitch ?? (gender === 'male' ? 0.92 : 1.05);
  const adjustedPitch = Math.max(0.6, Math.min(1.5, basePitch + (profile?.devicePitchOffset ?? 0)));
  utterance.rate = options.rate ?? 1.0;
  utterance.pitch = adjustedPitch;
  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onError?.();

  window.speechSynthesis.speak(utterance);
}

export async function speakText(
  text: string,
  options: {
    language?: AssistantLanguage | 'en' | 'hi';
    gender?: VoiceGender;
    voiceProfile?: VoiceProfileId;
    ttsEngine?: 'neural' | 'device';
    offlineMode?: boolean;
    rate?: number;
    pitch?: number;
    voiceURI?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  } = {}
): Promise<void> {
  if (!text.trim()) {
    options.onEnd?.();
    return;
  }

  stopSpeaking();
  const token = ++activeSpeakToken;

  const useNeural =
    options.ttsEngine !== 'device' && !options.offlineMode && !options.voiceURI;

  if (useNeural) {
    const profile = getVoiceProfileMeta(options.voiceProfile ?? (options.gender === 'male' ? 'puck' : 'kore'));
    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.slice(0, 1600),
          voiceName: profile.geminiVoiceName,
          style: profile.stylePrompt,
        }),
      });

      if (token !== activeSpeakToken) return;

      if (res.ok) {
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
          audio.playbackRate = options.rate ?? 1.0;
          activeAudioEl = audio;
          activeAudioCallbacks = { onEnd: options.onEnd, onError: options.onError };
          audio.onplay = () => {
            if (token === activeSpeakToken) options.onStart?.();
          };
          audio.onended = () => {
            if (activeAudioEl === audio) activeAudioEl = null;
            options.onEnd?.();
          };
          audio.onerror = () => {
            if (activeAudioEl === audio) activeAudioEl = null;
            speakWithBrowserDevice(text, options);
          };
          await audio.play();
          return;
        }
      }
    } catch {
      if (token !== activeSpeakToken) return;
      // Gracefully fall back to on-device browser SpeechSynthesis
    }
  }

  if (token === activeSpeakToken) {
    speakWithBrowserDevice(text, options);
  }
}

export function pauseSpeaking(): void {
  if (activeAudioEl && !activeAudioEl.paused) {
    activeAudioEl.pause();
    return;
  }
  if (isSpeechSynthesisSupported() && window.speechSynthesis.speaking) {
    window.speechSynthesis.pause();
  }
}

export function resumeSpeaking(): void {
  if (activeAudioEl && activeAudioEl.paused) {
    void activeAudioEl.play();
    return;
  }
  if (isSpeechSynthesisSupported() && window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
  }
}

export function stopSpeaking(): void {
  activeSpeakToken++;
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl = null;
    activeAudioCallbacks = null;
  }
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

function estimatePitchAutocorrelation(buffer: Float32Array, sampleRate: number): number {
  const minLag = Math.floor(sampleRate / 350);
  const maxLag = Math.floor(sampleRate / 75);
  let bestLag = -1;
  let bestCorr = 0;

  const limit = Math.min(buffer.length - maxLag - 1, sampleRate * 2);
  if (limit <= minLag) return 150;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    let energyA = 0;
    let energyB = 0;
    for (let i = 0; i < limit; i += 2) {
      const a = buffer[i];
      const b = buffer[i + lag];
      corr += a * b;
      energyA += a * a;
      energyB += b * b;
    }
    const denom = Math.sqrt(energyA * energyB) + 1e-9;
    const normalized = corr / denom;
    if (normalized > bestCorr) {
      bestCorr = normalized;
      bestLag = lag;
    }
  }

  if (bestLag <= 0 || bestCorr < 0.25) return 150;
  return Math.round(sampleRate / bestLag);
}

function computeSpectralVector(channelData: Float32Array, sampleRate: number): {
  spectralVector: number[];
  pitchHz: number;
  energyRms: number;
} {
  const bands = 24;
  const bandSums = new Array<number>(bands).fill(0);
  const frameSize = 512;
  let voicedFrames = 0;
  let totalSq = 0;

  for (let i = 0; i < channelData.length; i++) {
    totalSq += channelData[i] * channelData[i];
  }
  const energyRms = Math.sqrt(totalSq / Math.max(1, channelData.length));
  const noiseFloor = Math.max(0.008, energyRms * 0.35);

  for (let start = 0; start + frameSize <= channelData.length; start += frameSize) {
    let frameSq = 0;
    for (let i = 0; i < frameSize; i++) {
      const s = channelData[start + i];
      frameSq += s * s;
    }
    const rms = Math.sqrt(frameSq / frameSize);
    if (rms < noiseFloor) continue;

    voicedFrames++;
    for (let b = 0; b < bands; b++) {
      const freqBin = (b + 1) * 1.4;
      let re = 0;
      let im = 0;
      for (let n = 0; n < frameSize; n += 2) {
        const windowVal = 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / (frameSize - 1));
        const sample = channelData[start + n] * windowVal;
        const angle = (2 * Math.PI * freqBin * n) / frameSize;
        re += sample * Math.cos(angle);
        im -= sample * Math.sin(angle);
      }
      const mag = Math.log1p(Math.sqrt(re * re + im * im));
      bandSums[b] += mag;
    }
  }

  const divisor = Math.max(1, voicedFrames);
  const averaged = bandSums.map((v) => v / divisor);
  const norm = Math.sqrt(averaged.reduce((acc, v) => acc + v * v, 0)) + 1e-9;
  const spectralVector = averaged.map((v) => Number((v / norm).toFixed(4)));
  const pitchHz = estimatePitchAutocorrelation(channelData, sampleRate);

  return {
    spectralVector,
    pitchHz,
    energyRms: Number(energyRms.toFixed(4)),
  };
}

export async function recordVoiceSample(durationMs = 3500, onLevel?: (level: number) => void): Promise<RecordedVoiceData> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Microphone capture is not supported in this browser.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const source = audioCtx.createMediaStreamSource(stream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  source.connect(analyser);

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream);
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  let rafId = 0;
  const dataArray = new Uint8Array(analyser.frequencyBinCount);
  const pollLevel = () => {
    analyser.getByteTimeDomainData(dataArray);
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const v = (dataArray[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / dataArray.length);
    onLevel?.(Math.min(1, rms * 4.2));
    rafId = requestAnimationFrame(pollLevel);
  };

  const startedAt = Date.now();
  recorder.start();
  pollLevel();

  await new Promise((resolve) => setTimeout(resolve, durationMs));

  cancelAnimationFrame(rafId);
  onLevel?.(0);

  const blob: Blob = await new Promise((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
    };
    recorder.stop();
  });

  stream.getTracks().forEach((t) => t.stop());
  const actualDuration = Number(((Date.now() - startedAt) / 1000).toFixed(1));

  const arrayBuffer = await blob.arrayBuffer();
  const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
  await audioCtx.close();

  const channelData = decoded.getChannelData(0);
  const { spectralVector, pitchHz, energyRms } = computeSpectralVector(channelData, decoded.sampleRate);

  const audioDataUrl: string = await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsDataURL(blob);
  });

  return {
    durationSec: actualDuration,
    spectralVector,
    pitchHz,
    energyRms,
    audioDataUrl,
  };
}

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) + 1e-9);
}

export function verifyVoiceAgainstProfile(
  probe: Pick<RecordedVoiceData, 'spectralVector' | 'pitchHz' | 'energyRms'>,
  enrolledSamples: VoiceSample[],
  thresholdPercent = 78
): VoiceVerificationResult {
  if (enrolledSamples.length === 0) {
    return {
      matched: false,
      similarityScore: 0,
      threshold: thresholdPercent,
      pitchDeltaHz: 0,
      verifiedAt: new Date().toISOString(),
      note: 'No enrolled owner voice samples found in My Voice Gallery.',
    };
  }

  if (probe.energyRms < 0.004) {
    return {
      matched: false,
      similarityScore: 0,
      threshold: thresholdPercent,
      pitchDeltaHz: 0,
      verifiedAt: new Date().toISOString(),
      note: 'Captured audio was too quiet or silent. Please speak clearly near the microphone.',
    };
  }

  const dims = enrolledSamples[0].spectralVector.length;
  const centroid = new Array<number>(dims).fill(0);
  let avgPitch = 0;

  for (const s of enrolledSamples) {
    avgPitch += s.pitchHz;
    for (let i = 0; i < dims; i++) {
      centroid[i] += s.spectralVector[i] ?? 0;
    }
  }
  avgPitch /= enrolledSamples.length;
  for (let i = 0; i < dims; i++) centroid[i] /= enrolledSamples.length;

  const centroidCos = cosineSimilarity(probe.spectralVector, centroid);
  const bestSampleCos = Math.max(...enrolledSamples.map((s) => cosineSimilarity(probe.spectralVector, s.spectralVector)));
  const pitchDeltaHz = Math.round(Math.abs(probe.pitchHz - avgPitch));
  const pitchPenalty = Math.min(0.18, (pitchDeltaHz / 160) * 0.18);

  const combined = Math.max(0, Math.min(1, 0.55 * centroidCos + 0.45 * bestSampleCos - pitchPenalty));
  const similarityScore = Number((combined * 100).toFixed(1));
  const matched = similarityScore >= thresholdPercent;

  return {
    matched,
    similarityScore,
    threshold: thresholdPercent,
    pitchDeltaHz,
    verifiedAt: new Date().toISOString(),
    note: matched
      ? `Voice matched enrolled profile (${similarityScore}% similarity, ${pitchDeltaHz} Hz delta).`
      : `Similarity ${similarityScore}% is below the ${thresholdPercent}% owner threshold.`,
  };
}
