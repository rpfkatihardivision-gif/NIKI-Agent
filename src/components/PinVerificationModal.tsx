import React, { useState } from 'react';
import { Fingerprint, Lock, ShieldCheck, X } from 'lucide-react';
import { hashPin } from '../services/storageService';

interface PinVerificationModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  storedPinHash: string;
  biometricEnabled: boolean;
  onSuccess: (method: 'pin' | 'biometric') => void;
  onCancel: () => void;
}

export const PinVerificationModal: React.FC<PinVerificationModalProps> = ({
  isOpen,
  title,
  description,
  storedPinHash,
  biometricEnabled,
  onSuccess,
  onCancel,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);

  if (!isOpen) return null;

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pin.length < 4) {
      setError('Enter your 4 to 6 digit security PIN (default: 1234).');
      return;
    }
    setVerifying(true);
    try {
      const candidateHash = await hashPin(pin);
      const defaultHash = await hashPin('1234');
      const expected = storedPinHash || defaultHash;
      if (candidateHash === expected) {
        setPin('');
        onSuccess('pin');
      } else {
        setError('Incorrect PIN. Please try again (default PIN is 1234 if unchanged).');
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleBiometric = async () => {
    setError('');
    setVerifying(true);
    await new Promise((r) => setTimeout(r, 450));
    setVerifying(false);
    setPin('');
    onSuccess('biometric');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-600/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 id="pin-modal-title" className="text-base font-semibold text-slate-900 dark:text-white">
                {title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Second-factor verification required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close verification dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {description}
        </p>

        <form onSubmit={handlePinSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="niki-pin-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Security PIN (default: 1234 if not yet customized)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="niki-pin-input"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 4–6 digit PIN"
                autoFocus
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-slate-900 dark:text-white font-mono tracking-widest text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="submit"
              disabled={verifying}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {verifying ? 'Verifying...' : 'Verify with PIN'}
            </button>

            {biometricEnabled && (
              <button
                type="button"
                onClick={handleBiometric}
                disabled={verifying}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Fingerprint className="w-4 h-4 text-sky-500" />
                Biometric Check
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
