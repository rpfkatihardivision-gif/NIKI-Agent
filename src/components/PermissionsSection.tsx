import React, { useEffect, useState } from 'react';
import { CheckCircle2, Mic, ShieldAlert } from 'lucide-react';
import { PermissionItem } from '../types';

interface PermissionsSectionProps {
  permissions: PermissionItem[];
  onTogglePermission: (id: string) => void;
}

export const PermissionsSection: React.FC<PermissionsSectionProps> = ({
  permissions,
  onTogglePermission,
}) => {
  const [browserMicState, setBrowserMicState] = useState<'granted' | 'denied' | 'prompt' | 'unknown'>('unknown');

  const checkBrowserMic = async () => {
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        setBrowserMicState(status.state);
      }
    } catch {
      setBrowserMicState('unknown');
    }
  };

  useEffect(() => {
    void checkBrowserMic();
  }, []);

  const requestBrowserMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setBrowserMicState('granted');
    } catch {
      setBrowserMicState('denied');
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Browser Microphone Status */}
      <section className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Live Device Microphone Access
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Browser permission state: <span className="font-mono font-semibold text-slate-900 dark:text-white">{browserMicState}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={requestBrowserMic}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium whitespace-nowrap shrink-0"
        >
          Check / Request Microphone
        </button>
      </section>

      {/* Android 10+ Permission Matrix */}
      <section className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Android 10+ Permissions & System Roles
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Every task checks its required permission before execution; restricted OEM APIs are clearly documented
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {permissions.map((perm) => (
            <div
              key={perm.id}
              className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {perm.title}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{perm.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px]">{perm.androidPermission}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {perm.purpose}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Platform note: {perm.androidLimitation}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`flex items-center gap-1 text-xs font-medium ${
                    perm.granted
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {perm.granted ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <ShieldAlert className="w-4 h-4" />
                  )}
                  {perm.granted ? 'Granted' : 'Restricted'}
                </span>

                <button
                  type="button"
                  onClick={() => onTogglePermission(perm.id)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    perm.granted
                      ? 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                      : 'bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 border-transparent text-white'
                  }`}
                >
                  {perm.granted ? 'Revoke' : 'Grant Access'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
