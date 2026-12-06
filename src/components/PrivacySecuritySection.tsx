import React from 'react';
import { Lock, MicOff, ShieldCheck, Trash2 } from 'lucide-react';
import { AppSettings, OwnerProfile, VoiceSample } from '../types';

interface PrivacySecuritySectionProps {
  owner: OwnerProfile;
  voiceSamples: VoiceSample[];
  settings: AppSettings;
  onToggleMasterMic: () => void;
  onToggleConfirmSensitive: () => void;
  onWipeVoiceSamples: () => void;
  onFactoryReset: () => void;
  requestSensitiveAuth: (title: string, description: string, action: () => void) => void;
}

export const PrivacySecuritySection: React.FC<PrivacySecuritySectionProps> = ({
  owner,
  voiceSamples,
  settings,
  onToggleMasterMic,
  onToggleConfirmSensitive,
  onWipeVoiceSamples,
  onFactoryReset,
  requestSensitiveAuth,
}) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Privacy Architecture Guarantees */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <ShieldCheck className="w-5 h-5 text-violet-500" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Privacy & Security Controls
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Local-first storage, zero hidden monitoring, and explicit action consent
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4 py-2">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Disable Listening Completely (Master Kill-Switch)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Immediately suspends wake-word and microphone capture across all screens.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleMasterMic}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  settings.listeningMasterDisabled
                    ? 'bg-rose-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <MicOff className="w-4 h-4" />
                {settings.listeningMasterDisabled ? 'Mic Disabled' : 'Disable Mic'}
              </button>
            </div>

            <div className="flex items-start justify-between gap-4 py-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Confirmation Gate for Sensitive Actions
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Always ask the owner before sending SMS, replying on WhatsApp, or modifying profile data.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleConfirmSensitive}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 ${
                  settings.requireConfirmSensitive
                    ? 'bg-blue-900 dark:bg-violet-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {settings.requireConfirmSensitive ? 'Enforced' : 'Optional'}
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#091126] border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                <Lock className="w-4 h-4 text-sky-500" />
                Zero-Upload Voice & Document Policy
              </div>
              <p>
                Enrolled voiceprints ({voiceSamples.length} local templates) and spectral vectors remain strictly on-device inside local encrypted storage. NIKI never runs background silent recordings or shares audio samples without explicit consent.
              </p>
              <p>
                Second-Factor Policy: Security PIN ({owner.pinHash ? 'Custom PIN set' : 'Default 1234 active'}) and {owner.biometricEnabled ? 'Biometric Prompt' : 'PIN Gate'} are mandatory for account-changing or destructive operations.
              </p>
            </div>
          </div>
        </section>

        {/* Data Deletion & Vault Wipe */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-5 h-fit">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              Data Deletion Facility
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Protected by PIN or Biometric verification
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() =>
                requestSensitiveAuth(
                  'Delete All Voice Templates',
                  'Wiping all enrolled voice samples from My Voice Gallery cannot be undone.',
                  onWipeVoiceSamples
                )
              }
              disabled={voiceSamples.length === 0}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center justify-between disabled:opacity-40"
            >
              <span>Delete All Voice Samples ({voiceSamples.length})</span>
              <Trash2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                requestSensitiveAuth(
                  'Factory Reset NIKI Vault',
                  'This removes your owner profile, voice samples, custom contacts, call records, and logs.',
                  onFactoryReset
                )
              }
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium flex items-center justify-between"
            >
              <span>Erase All Local Assistant Data</span>
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
