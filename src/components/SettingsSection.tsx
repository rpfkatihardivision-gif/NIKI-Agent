import React, { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Mic,
  Moon,
  Play,
  Smartphone,
  Sun,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { ANDROID_BLUEPRINT_TABS } from '../data/androidBlueprint';
import {
  getAvailableTtsVoices,
  getLanguageMeta,
  LANGUAGE_CATALOG,
  VOICE_CATALOG,
  VoiceProfileOption,
} from '../services/voiceEngine';
import { AppSettings, AssistantLanguage, VoiceGender } from '../types';

interface SettingsSectionProps {
  settings: AppSettings;
  onUpdateSettings: (updated: Partial<AppSettings>) => void;
  onTestVoice: (overrideProfile?: VoiceProfileOption) => void;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  settings,
  onUpdateSettings,
  onTestVoice,
}) => {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [activeTabId, setActiveTabId] = useState(ANDROID_BLUEPRINT_TABS[0].id);
  const [copied, setCopied] = useState(false);
  const [urlCopied, setUrlCopied] = useState(false);

  const mobileTestUrl = typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    const load = () => setVoices(getAvailableTtsVoices());
    load();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, []);

  const activeTab =
    ANDROID_BLUEPRINT_TABS.find((t) => t.id === activeTabId) || ANDROID_BLUEPRINT_TABS[0];

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeTab.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadBlueprint = () => {
    const bundle = ANDROID_BLUEPRINT_TABS.map(
      (tab) =>
        `========================================\n${tab.label} (${tab.fileName})\n========================================\n${tab.content}\n`
    ).join('\n');
    const blob = new Blob([bundle], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'NIKI_Android_Flutter_Kotlin_Blueprint.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleGenderChange = (gender: VoiceGender) => {
    const currentProfile = VOICE_CATALOG.find((v) => v.id === settings.ttsVoiceProfile);
    if (currentProfile && currentProfile.gender === gender) {
      onUpdateSettings({ ttsGender: gender });
      return;
    }
    const firstMatching = VOICE_CATALOG.find((v) => v.gender === gender);
    onUpdateSettings({
      ttsGender: gender,
      ttsVoiceProfile: firstMatching ? firstMatching.id : settings.ttsVoiceProfile,
      ttsPitch: gender === 'female' ? 1.05 : 0.95,
    });
  };

  const handleSelectProfile = (profile: VoiceProfileOption) => {
    onUpdateSettings({
      ttsGender: profile.gender,
      ttsVoiceProfile: profile.id,
      ttsVoiceURI: '',
      ttsPitch: profile.gender === 'female' ? 1.05 : 0.95,
    });
    onTestVoice(profile);
  };

  const filteredVoices = VOICE_CATALOG.filter((v) => v.gender === settings.ttsGender);
  const currentLangMeta = getLanguageMeta(settings.language);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Voice Activation & Multi-Language Settings */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Mic className="w-4 h-4 text-sky-500" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Voice Activation & Language
            </h2>
          </div>

          <div>
            <label
              htmlFor="pref-language"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Recognition & Assistant Language ({LANGUAGE_CATALOG.length} supported)
            </label>
            <select
              id="pref-language"
              value={settings.language}
              onChange={(e) => onUpdateSettings({ language: e.target.value as AssistantLanguage })}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white"
            >
              {LANGUAGE_CATALOG.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.label} — {lang.nativeLabel}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
              Speech Recognition locale: <span className="font-mono">{currentLangMeta.speechRecLang}</span>
            </p>
          </div>

          <div className="space-y-3.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-medium text-slate-900 dark:text-white">
                  Wake-Word Mode (“Hi NIKI” / “Hello NIKI”)
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Auto-starts when installed and asks “How can NIKI help?” only while explicitly enabled
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.wakeWordEnabled}
                onChange={(e) => onUpdateSettings({ wakeWordEnabled: e.target.checked })}
                className="mt-1 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
              />
            </label>

            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-medium text-slate-900 dark:text-white">
                  Acoustic Noise Reduction (VAD Filter)
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Filters ambient background noise before speaker verification
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.noiseReductionEnabled}
                onChange={(e) => onUpdateSettings({ noiseReductionEnabled: e.target.checked })}
                className="mt-1 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
              />
            </label>

            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-medium text-slate-900 dark:text-white">
                  Foreground Service Notification
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Displays persistent Android microphone status notification when active
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.foregroundServiceNotification}
                onChange={(e) =>
                  onUpdateSettings({ foregroundServiceNotification: e.target.checked })
                }
                className="mt-1 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
              />
            </label>

            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-medium text-slate-900 dark:text-white">
                  Battery Optimization Exemption
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Prevents Android Doze from killing active Busy Mode schedules
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.batteryOptimizationIgnored}
                onChange={(e) =>
                  onUpdateSettings({ batteryOptimizationIgnored: e.target.checked })
                }
                className="mt-1 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
              />
            </label>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Owner Voice Similarity Threshold
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {settings.voiceThreshold}%
              </span>
            </div>
            <input
              type="range"
              min={60}
              max={92}
              step={2}
              value={settings.voiceThreshold}
              onChange={(e) => onUpdateSettings({ voiceThreshold: Number(e.target.value) })}
              className="w-full accent-violet-600"
            />
          </div>
        </section>

        {/* Male / Female Voice Studio, TTS Engine, Mode & Theme */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Volume2 className="w-4 h-4 text-violet-500" />
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Voice Gender, Personas & Speaker Output
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onTestVoice()}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
            >
              Test Selected Voice
            </button>
          </div>

          {/* Speaker Enable + Engine Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Spoken Output
              </span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ttsEnabled: !settings.ttsEnabled })}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium ${
                  settings.ttsEnabled
                    ? 'bg-blue-900 dark:bg-violet-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {settings.ttsEnabled ? 'Active' : 'Muted'}
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Voice Engine
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ttsEngine: settings.ttsEngine === 'neural' ? 'device' : 'neural',
                  })
                }
                className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100"
              >
                {settings.ttsEngine === 'neural' ? 'Neural HD' : 'Device Offline'}
              </button>
            </div>
          </div>

          {/* Female / Male Gender Switcher */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Assistant Voice Gender
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                8 studio voices available
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-[#091126] rounded-xl">
              <button
                type="button"
                onClick={() => handleGenderChange('female')}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  settings.ttsGender === 'female'
                    ? 'bg-white dark:bg-[#16254B] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Female Voices (4)
              </button>
              <button
                type="button"
                onClick={() => handleGenderChange('male')}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  settings.ttsGender === 'male'
                    ? 'bg-white dark:bg-[#16254B] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Male Voices (4)
              </button>
            </div>
          </div>

          {/* Voice Persona Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filteredVoices.map((voice) => {
              const selected = settings.ttsVoiceProfile === voice.id;
              return (
                <div
                  key={voice.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                    selected
                      ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectProfile(voice)}
                    className="flex-1 text-left min-w-0"
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {voice.name} · {voice.gender === 'female' ? 'Female' : 'Male'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {voice.tone}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectProfile(voice)}
                    aria-label={`Preview ${voice.name} voice`}
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-sky-500 shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div>
            <label
              htmlFor="tts-voice-select"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Installed Device / OS Voices (Offline Fallback Override)
            </label>
            <select
              id="tts-voice-select"
              value={settings.ttsVoiceURI}
              onChange={(e) => onUpdateSettings({ ttsVoiceURI: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-xs text-slate-900 dark:text-white"
            >
              <option value="">
                Auto-match {settings.ttsGender === 'female' ? 'Female' : 'Male'} ({currentLangMeta.ttsLang})
              </option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300">Speech Rate</span>
                <span className="font-mono tabular-nums">{settings.ttsRate.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.5}
                step={0.1}
                value={settings.ttsRate}
                onChange={(e) => onUpdateSettings({ ttsRate: Number(e.target.value) })}
                className="w-full accent-violet-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300">Pitch</span>
                <span className="font-mono tabular-nums">{settings.ttsPitch.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.3}
                step={0.05}
                value={settings.ttsPitch}
                onChange={(e) => onUpdateSettings({ ttsPitch: Number(e.target.value) })}
                className="w-full accent-violet-600"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <WifiOff className="w-4 h-4 text-amber-500" />
                <div>
                  <p className="text-xs font-medium text-slate-900 dark:text-white">
                    Force Offline Local Mode
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Runs on-device command parsing & offline device voices without cloud calls
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ offlineMode: !settings.offlineMode })}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium ${
                  settings.offlineMode
                    ? 'bg-amber-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {settings.offlineMode ? 'Offline On' : 'Online AI'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {settings.darkMode ? (
                  <Moon className="w-4 h-4 text-violet-400" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500" />
                )}
                <span className="text-xs font-medium text-slate-900 dark:text-white">
                  Interface Theme
                </span>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
                className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100"
              >
                {settings.darkMode ? 'Navy Dark' : 'Crisp Light'}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Mobile Testing & APK Packaging */}
      <section className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-sky-500" />
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Mobile Testing & Android APK Packaging
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Install NIKI directly on Android Chrome now for live phone testing, or compile a standalone .apk using the blueprint below
              </p>
            </div>
          </div>
          <PWAInstallButton compact />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#091126] border border-slate-200 dark:border-slate-800 space-y-2">
            <p className="font-semibold text-slate-900 dark:text-white">
              1. Instant Android Phone Testing (Installable PWA)
            </p>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Open this URL in Chrome on your Android phone and tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) to run NIKI standalone with microphone voice authentication, TTS voices, File Reader, and Busy Mode.
            </p>
            {mobileTestUrl && (
              <div className="flex items-center gap-2 pt-1">
                <code className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-[#060B18] border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate">
                  {mobileTestUrl}
                </code>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(mobileTestUrl);
                      setUrlCopied(true);
                      setTimeout(() => setUrlCopied(false), 2000);
                    } catch {
                      // ignore
                    }
                  }}
                  className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
                >
                  {urlCopied ? 'Copied' : 'Copy URL'}
                </button>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#091126] border border-slate-200 dark:border-slate-800 space-y-2">
            <p className="font-semibold text-slate-900 dark:text-white">
              2. Compile Standalone Binary .apk File
            </p>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              This cloud web environment does not include the Android SDK/Gradle toolchain required to output a binary <span className="font-mono">.apk</span> directly. Select the <strong>Web-to-APK & Cloud CI (.apk)</strong> or <strong>APK Build & Troubleshooting</strong> tab below to generate <span className="font-mono">app-debug.apk</span> via Capacitor, Flutter, or GitHub Actions.
            </p>
          </div>
        </div>
      </section>

      {/* Android Flutter & Kotlin Architecture & Source Blueprint */}
      <section className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Code2 className="w-5 h-5 text-sky-500" />
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Android Flutter & Kotlin Implementation Blueprint
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete mobile architecture, Kotlin native modules, SQLite schema, permissions, and APK build guide
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadBlueprint}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Download Complete Blueprint
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#091126] rounded-xl overflow-x-auto">
          {ANDROID_BLUEPRINT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTabId(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTabId === tab.id
                  ? 'bg-white dark:bg-[#16254B] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="rounded-xl bg-[#060B18] border border-slate-800 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span className="font-mono">{activeTab.fileName}</span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="flex items-center gap-1.5 text-sky-400 hover:text-sky-300 font-medium"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto max-h-96 leading-relaxed">
            <code>{activeTab.content}</code>
          </pre>
        </div>
      </section>
    </div>
  );
};
