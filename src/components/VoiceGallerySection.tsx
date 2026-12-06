import React, { useState } from 'react';
import {
  CheckCircle2,
  Mic,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { OwnerProfile, VoiceSample, VoiceVerificationResult } from '../types';
import { recordVoiceSample, verifyVoiceAgainstProfile } from '../services/voiceEngine';

interface VoiceGallerySectionProps {
  owner: OwnerProfile;
  voiceSamples: VoiceSample[];
  ownerAuthenticated: boolean;
  thresholdPercent: number;
  onUpdateOwner: (updated: Partial<OwnerProfile>) => void;
  onUpdatePin: (newPin: string) => void;
  onAddVoiceSample: (sample: VoiceSample) => void;
  onDeleteVoiceSample: (id: string) => void;
  onReRegisterProfile: () => void;
  onVerificationResult: (result: VoiceVerificationResult) => void;
  requestSensitiveAuth: (title: string, description: string, action: () => void) => void;
}

const ENROLLMENT_PHRASES: Array<{ label: string; phrase: string; language: 'en' | 'hi' }> = [
  { label: 'Wake Phrase (English)', phrase: 'Hello NIKI, verify my voice profile.', language: 'en' },
  { label: 'Command Phrase (English)', phrase: 'NIKI, check my calls and read my messages.', language: 'en' },
  { label: 'Wake Phrase (Hindi)', phrase: 'हेलो निकी, मेरी आवाज़ की पहचान करो।', language: 'hi' },
  { label: 'Busy Command (Hinglish)', phrase: 'NIKI, main busy hoon, meeting mode chalu karo.', language: 'hi' },
];

export const VoiceGallerySection: React.FC<VoiceGallerySectionProps> = ({
  owner,
  voiceSamples,
  ownerAuthenticated,
  thresholdPercent,
  onUpdateOwner,
  onUpdatePin,
  onAddVoiceSample,
  onDeleteVoiceSample,
  onReRegisterProfile,
  onVerificationResult,
  requestSensitiveAuth,
}) => {
  const [name, setName] = useState(owner.name);
  const [mobile, setMobile] = useState(owner.mobile);
  const [email, setEmail] = useState(owner.email);
  const [newPin, setNewPin] = useState('');
  const [profileSavedMsg, setProfileSavedMsg] = useState('');

  const [selectedPhraseIdx, setSelectedPhraseIdx] = useState(0);
  const [customPhrase, setCustomPhrase] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastVerification, setLastVerification] = useState<VoiceVerificationResult | null>(null);

  const handleSaveOwner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !mobile.trim()) {
      setErrorMsg('Owner name and mobile number are required.');
      return;
    }
    setErrorMsg('');
    onUpdateOwner({
      name: name.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
    });
    if (newPin.trim().length >= 4) {
      requestSensitiveAuth(
        'Confirm Security PIN Update',
        'Updating your security PIN requires verifying your current PIN or biometric credential.',
        () => {
          onUpdatePin(newPin.trim());
          setNewPin('');
          setProfileSavedMsg('Owner details and security PIN updated.');
        }
      );
    } else {
      setProfileSavedMsg('Owner profile details saved.');
      setTimeout(() => setProfileSavedMsg(''), 3000);
    }
  };

  const handleRecordSample = async () => {
    setErrorMsg('');
    setIsRecording(true);
    try {
      const recorded = await recordVoiceSample(3500, setMicLevel);
      const preset = ENROLLMENT_PHRASES[selectedPhraseIdx];
      const phrase = customPhrase.trim() || preset.phrase;
      const sample: VoiceSample = {
        id: `vs-${Date.now()}`,
        label: customPhrase.trim() ? 'Custom Voice Sample' : preset.label,
        phrase,
        language: /[\u0900-\u097F]/.test(phrase) ? 'hi' : preset.language,
        recordedAt: new Date().toISOString(),
        durationSec: recorded.durationSec,
        spectralVector: recorded.spectralVector,
        pitchHz: recorded.pitchHz,
        energyRms: recorded.energyRms,
        audioDataUrl: recorded.audioDataUrl,
      };
      onAddVoiceSample(sample);
      setCustomPhrase('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to record microphone audio.');
    } finally {
      setIsRecording(false);
      setMicLevel(0);
    }
  };

  const handleRunVerification = async () => {
    if (voiceSamples.length === 0) {
      setErrorMsg('Record at least 1 voice sample in My Voice Gallery before running verification.');
      return;
    }
    setErrorMsg('');
    setIsTesting(true);
    try {
      const probe = await recordVoiceSample(3200, setMicLevel);
      const result = verifyVoiceAgainstProfile(probe, voiceSamples, thresholdPercent);
      setLastVerification(result);
      onVerificationResult(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Microphone verification failed.');
    } finally {
      setIsTesting(false);
      setMicLevel(0);
    }
  };

  const handlePlaySample = (sample: VoiceSample) => {
    if (!sample.audioDataUrl) return;
    const audio = new Audio(sample.audioDataUrl);
    void audio.play();
  };

  const profileStatusText =
    voiceSamples.length === 0
      ? 'Unregistered'
      : voiceSamples.length < 3
      ? 'Partial (Recommend 3+ samples)'
      : 'Enrolled & Active';

  return (
    <div className="space-y-6">
      {/* Owner Registration & Authentication Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Owner Registration
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Identity & second-factor security profile
              </p>
            </div>
            <span
              className={`text-xs font-medium ${
                ownerAuthenticated
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {ownerAuthenticated ? 'Verified Owner' : 'Unverified'}
            </span>
          </div>

          <form onSubmit={handleSaveOwner} className="mt-5 space-y-4">
            <div>
              <label htmlFor="owner-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Owner Full Name
              </label>
              <input
                id="owner-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div>
              <label htmlFor="owner-mobile" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Mobile Number
              </label>
              <input
                id="owner-mobile"
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                required
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div>
              <label htmlFor="owner-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email Address (Optional)
              </label>
              <input
                id="owner-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div>
              <label htmlFor="owner-pin" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Update Security PIN (Optional, 4–6 digits)
              </label>
              <input
                id="owner-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Leave blank to keep current PIN"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <div>
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Biometric Second Factor
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Required for sensitive & account operations
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateOwner({ biometricEnabled: !owner.biometricEnabled })}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium border transition-colors ${
                  owner.biometricEnabled
                    ? 'bg-blue-900 dark:bg-violet-600 border-transparent text-white'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {owner.biometricEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            {profileSavedMsg && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400">{profileSavedMsg}</p>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-sm font-medium transition-colors"
            >
              Save Owner Profile
            </button>
          </form>
        </section>

        {/* Enrollment & Voice Verification Test */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Voice Enrollment & Verification Test
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Status: {profileStatusText} · Match threshold: <span className="font-mono tabular-nums">{thresholdPercent}%</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  requestSensitiveAuth(
                    'Re-register Voice Profile',
                    'Clearing existing voiceprints to re-register requires PIN or Biometric verification.',
                    onReRegisterProfile
                  )
                }
                disabled={voiceSamples.length === 0}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Re-register Profile
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Select Enrollment Phrase (English or Hindi)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ENROLLMENT_PHRASES.map((item, idx) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setSelectedPhraseIdx(idx)}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        selectedPhraseIdx === idx
                          ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {item.label}
                      </p>
                      <p className="text-xs font-medium text-slate-900 dark:text-white mt-0.5">
                        “{item.phrase}”
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="custom-voice-phrase" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Or Enter Custom Phrase
                </label>
                <input
                  id="custom-voice-phrase"
                  type="text"
                  value={customPhrase}
                  onChange={(e) => setCustomPhrase(e.target.value)}
                  placeholder="Optional custom enrollment sentence..."
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              {/* Live Mic Energy Bar */}
              {(isRecording || isTesting) && (
                <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-[#091126] border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-2">
                    <span>{isRecording ? 'Recording voice sample (3.5s)... Speak clearly' : 'Testing live voice against profile (3.2s)...'}</span>
                    <span className="font-mono tabular-nums">{Math.round(micLevel * 100)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-400 to-violet-500 transition-all duration-75"
                      style={{ width: `${Math.max(8, Math.round(micLevel * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
                  {errorMsg}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleRecordSample}
                  disabled={isRecording || isTesting}
                  className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <Mic className="w-4 h-4" />
                  {isRecording ? 'Recording Sample...' : 'Add New Voice Sample'}
                </button>

                <button
                  type="button"
                  onClick={handleRunVerification}
                  disabled={isRecording || isTesting || voiceSamples.length === 0}
                  className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-sky-500/60 bg-sky-50 dark:bg-sky-950/30 hover:bg-sky-100 dark:hover:bg-sky-900/40 text-sky-900 dark:text-sky-200 text-sm font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-45"
                >
                  <UserCheck className="w-4 h-4" />
                  {isTesting ? 'Listening for Match...' : 'Voice Verification Test'}
                </button>
              </div>
            </div>
          </div>

          {lastVerification && (
            <div className="mt-5 p-4 rounded-xl bg-slate-50 dark:bg-[#091126] border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {lastVerification.matched ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0" />
                  )}
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {lastVerification.matched ? 'Owner Voice Verified' : 'Speaker Not Matched'}
                  </span>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                  {lastVerification.similarityScore}% match
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">
                {lastVerification.note}
              </p>
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
            <p>
              Security Safeguard: Voice similarity alone never authorizes financial, account-changing, or destructive operations. NIKI enforces Android Biometric or PIN confirmation for sensitive tasks.
            </p>
          </div>
        </section>
      </div>

      {/* Dedicated Section: My Voice Gallery */}
      <section className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              My Voice Gallery
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Saved voiceprints stored locally · {voiceSamples.length} sample{voiceSamples.length === 1 ? '' : 's'} · Profile: {profileStatusText}
            </p>
          </div>
        </div>

        {voiceSamples.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No voice samples enrolled yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Use “Add New Voice Sample” above to record 2–4 samples in English or Hindi so NIKI can recognize your voice locally.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
            {voiceSamples.map((sample) => (
              <div
                key={sample.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-900 dark:text-white text-sm">
                      {sample.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{sample.language === 'hi' ? 'Hindi' : 'English'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{sample.durationSec}s</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{sample.pitchHz} Hz</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {new Date(sample.recordedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                    “{sample.phrase}”
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {sample.audioDataUrl && (
                    <button
                      type="button"
                      onClick={() => handlePlaySample(sample)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3.5 h-3.5 text-sky-500" />
                      Play
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      requestSensitiveAuth(
                        'Delete Voice Sample',
                        `Deleting "${sample.label}" from My Voice Gallery requires PIN or Biometric verification.`,
                        () => onDeleteVoiceSample(sample.id)
                      )
                    }
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
