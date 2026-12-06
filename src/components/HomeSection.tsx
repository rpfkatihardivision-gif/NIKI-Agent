import React, { useState } from 'react';
import {
  FileText,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Phone,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import {
  AppSettings,
  AssistantLanguage,
  BusyModeConfig,
  ChatMessage,
  OwnerProfile,
  SectionId,
  VoiceGender,
  VoiceSample,
} from '../types';
import {
  getLanguageMeta,
  getVoiceProfileMeta,
  LANGUAGE_CATALOG,
  VOICE_CATALOG,
} from '../services/voiceEngine';

interface HomeSectionProps {
  owner: OwnerProfile;
  ownerAuthenticated: boolean;
  voiceSamples: VoiceSample[];
  busyMode: BusyModeConfig;
  settings: AppSettings;
  isListening: boolean;
  isSpeaking: boolean;
  audioLevel: number;
  lastTranscript: string;
  recentMessages: ChatMessage[];
  onToggleListening: () => void;
  onToggleWakeWord: () => void;
  onStopSpeaking: () => void;
  onToggleMasterMic: () => void;
  onSubmitCommand: (text: string) => void;
  onNavigate: (section: SectionId) => void;
  onUpdateSettings: (updated: Partial<AppSettings>) => void;
}

const QUICK_SHORTCUTS: Array<{ label: string; command: string }> = [
  { label: 'Call Rahul', command: 'NIKI, call Rahul' },
  { label: 'Read WhatsApp', command: 'NIKI, read my latest WhatsApp message' },
  { label: 'Meeting Busy Mode', command: 'NIKI, I am busy in a meeting' },
  { label: 'Hindi Greeting', command: 'निकी, आज मेरे क्या कार्य हैं?' },
];

export const HomeSection: React.FC<HomeSectionProps> = ({
  owner,
  ownerAuthenticated,
  voiceSamples,
  busyMode,
  settings,
  isListening,
  isSpeaking,
  audioLevel,
  lastTranscript,
  recentMessages,
  onToggleListening,
  onToggleWakeWord,
  onStopSpeaking,
  onToggleMasterMic,
  onSubmitCommand,
  onNavigate,
  onUpdateSettings,
}) => {
  const [commandInput, setCommandInput] = useState('');
  const [imgError, setImgError] = useState(false);

  const langMeta = getLanguageMeta(settings.language);
  const voiceMeta = getVoiceProfileMeta(settings.ttsVoiceProfile);

  const handleQuickGender = (gender: VoiceGender) => {
    const firstMatch = VOICE_CATALOG.find((v) => v.gender === gender);
    onUpdateSettings({
      ttsGender: gender,
      ttsVoiceProfile: firstMatch ? firstMatch.id : settings.ttsVoiceProfile,
      ttsPitch: gender === 'female' ? 1.05 : 0.95,
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    onSubmitCommand(commandInput.trim());
    setCommandInput('');
  };

  const scaleRing = isListening ? 1 + Math.min(0.28, audioLevel * 0.35) : 1;

  return (
    <div className="space-y-6">
      {/* Main Hero Interactive Voice Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {owner.name} · {ownerAuthenticated ? 'Owner voice verified' : 'Voice verification pending'} · {settings.offlineMode ? 'Offline mode' : 'Online AI ready'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white mt-1 tracking-tight text-balance">
                {owner.name === 'Owner'
                  ? 'Hello! How can NIKI help?'
                  : `Hello, ${owner.name.split(' ')[0]}. How can NIKI help?`}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSpeaking && (
                <button
                  type="button"
                  onClick={onStopSpeaking}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <VolumeX className="w-4 h-4" />
                  Stop Speaking
                </button>
              )}
              <button
                type="button"
                onClick={onToggleWakeWord}
                disabled={settings.listeningMasterDisabled}
                className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  settings.listeningMasterDisabled
                    ? 'opacity-45 cursor-not-allowed border-slate-200 dark:border-slate-700 text-slate-400'
                    : settings.wakeWordEnabled
                    ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Mic className={`w-4 h-4 ${settings.wakeWordEnabled ? 'text-violet-500' : 'text-slate-400'}`} />
                {settings.wakeWordEnabled ? 'Hi NIKI: On' : 'Enable Hi NIKI'}
              </button>
              <button
                type="button"
                onClick={onToggleMasterMic}
                className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  settings.listeningMasterDisabled
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {settings.listeningMasterDisabled ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-sky-500" />}
                {settings.listeningMasterDisabled ? 'Listening Disabled' : 'Disable Listening'}
              </button>
            </div>
          </div>

          {/* Central NIKI Avatar + Interactive Microphone Orb */}
          <div className="my-8 flex flex-col items-center text-center">
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                style={{ transform: `scale(${scaleRing})` }}
                className={`absolute inset-0 rounded-full transition-transform duration-150 ${
                  isListening
                    ? 'bg-sky-400/20 dark:bg-violet-500/25 ring-4 ring-sky-400/40'
                    : 'bg-transparent'
                }`}
              />

              <button
                type="button"
                onClick={onToggleListening}
                disabled={settings.listeningMasterDisabled}
                aria-label={isListening ? 'Stop voice listening' : 'Tap to speak to NIKI'}
                className={`relative w-36 h-36 sm:w-44 sm:h-44 rounded-full p-1.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-500 ${
                  settings.listeningMasterDisabled
                    ? 'opacity-45 cursor-not-allowed bg-slate-300 dark:bg-slate-800'
                    : isListening
                    ? 'bg-gradient-to-tr from-blue-600 via-sky-400 to-violet-600 shadow-xl shadow-violet-600/25 scale-[1.03]'
                    : 'bg-gradient-to-tr from-blue-900 via-sky-500 to-violet-600 hover:scale-[1.02] shadow-lg shadow-blue-900/20'
                }`}
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-[#060B18] flex items-center justify-center relative">
                  {!imgError ? (
                    <img
                      src="/src/assets/images/niki_ai_avatar_1796540412739.jpg"
                      alt="NIKI AI Assistant Acoustic Core"
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      className="w-full h-full object-cover opacity-90"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-950 via-indigo-950 to-violet-950 flex items-center justify-center">
                      <Mic className="w-12 h-12 text-sky-300" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-slate-950/35 flex flex-col items-center justify-center text-white">
                    {isListening ? (
                      <Mic className="w-8 h-8 text-sky-300" />
                    ) : (
                      <Mic className="w-7 h-7 text-white/95" />
                    )}
                    <span className="text-xs font-medium mt-1.5 tracking-wide">
                      {settings.listeningMasterDisabled
                        ? 'Mic Off'
                        : isListening
                        ? 'Listening...'
                        : 'Tap to Speak'}
                    </span>
                  </div>
                </div>
              </button>
            </div>

            <div className="mt-5 min-h-[24px] max-w-lg">
              {lastTranscript ? (
                <p className="text-sm text-slate-700 dark:text-slate-200 font-medium">
                  “{lastTranscript}”
                </p>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {settings.wakeWordEnabled
                    ? isListening
                      ? 'Listening for "Hi NIKI" or "Hello NIKI" — NIKI will ask "How can NIKI help?"'
                      : 'Wake Mode armed · Tap the NIKI core once to start hands-free "Hi NIKI" listening'
                    : 'Tap the NIKI core to speak, or click "Enable Hi NIKI" for hands-free wake'}
                </p>
              )}
            </div>
          </div>

          {/* Written Command Input + Quick Action Shortcuts */}
          <div className="space-y-3">
            <form onSubmit={handleSend} className="flex items-center gap-2">
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder='Ask NIKI in English or Hindi (e.g., "Call Rahul" or "मैं बिज़ी हूँ")'
                className="flex-1 h-12 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <button
                type="submit"
                className="min-h-[48px] px-5 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {QUICK_SHORTCUTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onSubmitCommand(item.command)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#091126] hover:border-sky-400 dark:hover:border-violet-500 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Column: Recent Conversation + Module Launchers */}
        <section className="lg:col-span-5 flex flex-col gap-6">
          <div className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Recent Assistant Feed
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('ai-chat')}
                  className="text-xs font-medium text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                >
                  Open Full Chat
                </button>
              </div>

              <div className="mt-4 space-y-3 max-h-64 overflow-y-auto pr-1">
                {recentMessages.slice(-4).map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-xl text-sm ${
                      msg.role === 'user'
                        ? 'bg-slate-100 dark:bg-[#132248] text-slate-900 dark:text-slate-100 ml-6'
                        : 'bg-blue-50/70 dark:bg-[#091126] border border-blue-100 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-4'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      <span>{msg.role === 'user' ? owner.name.split(' ')[0] : 'NIKI'}</span>
                      <span className="font-mono tabular-nums">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="leading-relaxed">{msg.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 4 Key Module Tiles */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigate('voice-gallery')}
                className="min-h-[56px] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-violet-500 text-left transition-colors"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <ShieldCheck className="w-4 h-4 text-violet-500 shrink-0" />
                  <span className="truncate">Voice Gallery</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {voiceSamples.length} samples enrolled
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('call-manager')}
                className="min-h-[56px] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 text-left transition-colors"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Phone className="w-4 h-4 text-sky-500 shrink-0" />
                  <span className="truncate">Call Manager</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Caller ID & SMS reply
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('whatsapp')}
                className="min-h-[56px] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 text-left transition-colors"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <MessageSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="truncate">WhatsApp</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Notification reader
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('busy-mode')}
                className="min-h-[56px] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-violet-500 text-left transition-colors"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Moon className="w-4 h-4 text-violet-500 shrink-0" />
                  <span className="truncate">Busy Mode</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {busyMode.enabled ? `${busyMode.activePreset} active` : 'Currently off'}
                </p>
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  File Reading Assistant
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  Read aloud, translate & summarize TXT, PDF, DOCX, RTF, CSV
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('file-reader')}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
            >
              Open Reader
            </button>
          </div>
        </section>
      </div>

      {/* Speaker Output, Language & Voice Quick Strip */}
      <div className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
            <Volume2 className="w-4 h-4 text-sky-500" />
            {settings.ttsEnabled ? `${voiceMeta.name} (${voiceMeta.gender === 'female' ? 'Female' : 'Male'})` : 'Speaker Muted'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{langMeta.nativeLabel}</span>
          <span aria-hidden="true">·</span>
          <span>Voice Samples: {voiceSamples.length}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Quick select assistant language"
            value={settings.language}
            onChange={(e) => onUpdateSettings({ language: e.target.value as AssistantLanguage })}
            className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-xs font-medium text-slate-900 dark:text-white"
          >
            {LANGUAGE_CATALOG.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-slate-100 dark:bg-[#091126]">
            <button
              type="button"
              onClick={() => handleQuickGender('female')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                settings.ttsGender === 'female'
                  ? 'bg-white dark:bg-[#16254B] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Female
            </button>
            <button
              type="button"
              onClick={() => handleQuickGender('male')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                settings.ttsGender === 'male'
                  ? 'bg-white dark:bg-[#16254B] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Male
            </button>
          </div>

          <PWAInstallButton compact />

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-blue-700 dark:text-sky-400 font-medium hover:underline whitespace-nowrap shrink-0 ml-1"
          >
            All 8 Voices
          </button>
        </div>
      </div>
    </div>
  );
};
