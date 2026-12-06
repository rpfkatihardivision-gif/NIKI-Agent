import React, { useEffect, useState } from 'react';
import { Bell, Clock, Moon, PhoneMissed, Save } from 'lucide-react';
import { BusyModeConfig, BusyModePreset, CallRecord } from '../types';

interface BusyModeSectionProps {
  busyMode: BusyModeConfig;
  callHistory: CallRecord[];
  onUpdateBusyMode: (updated: Partial<BusyModeConfig>) => void;
  onActivateBusyMode: (preset: BusyModePreset, durationMinutes: number) => void;
  onDeactivateBusyMode: () => void;
}

const PRESETS: Array<{ id: BusyModePreset; subtitle: string }> = [
  { id: 'Office', subtitle: 'Focused work hours & scheduled replies' },
  { id: 'Meeting', subtitle: 'Silent call screening & meeting callback SMS' },
  { id: 'Personal', subtitle: 'Personal downtime with polite auto-response' },
  { id: 'Driving', subtitle: 'Hands-free road safety message' },
  { id: 'Custom', subtitle: 'Owner-defined schedule & message' },
];

export const BusyModeSection: React.FC<BusyModeSectionProps> = ({
  busyMode,
  callHistory,
  onUpdateBusyMode,
  onActivateBusyMode,
  onDeactivateBusyMode,
}) => {
  const [editingMessage, setEditingMessage] = useState(
    busyMode.customMessages[busyMode.activePreset]
  );
  const [duration, setDuration] = useState(busyMode.durationMinutes);
  const [remainingText, setRemainingText] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setEditingMessage(busyMode.customMessages[busyMode.activePreset]);
  }, [busyMode.activePreset, busyMode.customMessages]);

  useEffect(() => {
    if (!busyMode.enabled || !busyMode.endsAt) {
      setRemainingText('');
      return;
    }
    const tick = () => {
      const ms = new Date(busyMode.endsAt!).getTime() - Date.now();
      if (ms <= 0) {
        setRemainingText('00:00');
        onDeactivateBusyMode();
        return;
      }
      const totalSec = Math.floor(ms / 1000);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      setRemainingText(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [busyMode.enabled, busyMode.endsAt, onDeactivateBusyMode]);

  const handleSaveMessage = () => {
    onUpdateBusyMode({
      customMessages: {
        ...busyMode.customMessages,
        [busyMode.activePreset]: editingMessage.trim(),
      },
    });
    setSavedNotice(`Saved response template for ${busyMode.activePreset} Mode.`);
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const missedCalls = callHistory.filter(
    (c) => c.direction === 'missed' || c.direction === 'rejected'
  );

  return (
    <div className="space-y-6">
      {/* Mode Status & Preset Selector */}
      <section className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                busyMode.enabled
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-[#091126] text-slate-600 dark:text-slate-300'
              }`}
            >
              <Moon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {busyMode.enabled ? `${busyMode.activePreset} Mode Active` : 'Busy Mode Inactive'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {busyMode.enabled && remainingText
                  ? `Time remaining: ${remainingText} · Auto-response consent: ${busyMode.autoSmsConsent ? 'On' : 'Manual'}`
                  : 'Choose a preset below or activate via voice command'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {busyMode.enabled ? (
              <button
                type="button"
                onClick={onDeactivateBusyMode}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium whitespace-nowrap shrink-0"
              >
                Deactivate Busy Mode
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onActivateBusyMode(busyMode.activePreset, duration)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium whitespace-nowrap shrink-0"
              >
                Activate {busyMode.activePreset} Mode
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {PRESETS.map((preset) => {
            const active = busyMode.activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onUpdateBusyMode({ activePreset: preset.id })}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  active
                    ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {preset.id} Mode
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {preset.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Duration, Schedule & Consent Controls */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
            Duration, Schedule & Consent
          </h3>

          <div>
            <label htmlFor="busy-duration" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Configurable Duration (Minutes)
            </label>
            <div className="flex items-center gap-3">
              <input
                id="busy-duration"
                type="range"
                min={15}
                max={240}
                step={15}
                value={duration}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDuration(val);
                  onUpdateBusyMode({ durationMinutes: val });
                }}
                className="flex-1 accent-violet-600"
              />
              <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white w-16 text-right">
                {duration} min
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-sky-500" />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Scheduled Daily Window
                </span>
              </div>
              <button
                type="button"
                onClick={() => onUpdateBusyMode({ scheduleEnabled: !busyMode.scheduleEnabled })}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border ${
                  busyMode.scheduleEnabled
                    ? 'bg-blue-900 dark:bg-violet-600 border-transparent text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {busyMode.scheduleEnabled ? 'Scheduled' : 'Off'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sched-start" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Start Time
                </label>
                <input
                  id="sched-start"
                  type="time"
                  value={busyMode.scheduleStart}
                  onChange={(e) => onUpdateBusyMode({ scheduleStart: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="sched-end" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  End Time
                </label>
                <input
                  id="sched-end"
                  type="time"
                  value={busyMode.scheduleEnd}
                  onChange={(e) => onUpdateBusyMode({ scheduleEnd: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-medium text-slate-900 dark:text-white">
                  SMS Auto-Response Consent
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Allow NIKI to send configured Busy SMS on missed/rejected calls (requires SEND_SMS permission)
                </p>
              </div>
              <input
                type="checkbox"
                checked={busyMode.autoSmsConsent}
                onChange={(e) => onUpdateBusyMode({ autoSmsConsent: e.target.checked })}
                className="mt-1 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
              />
            </label>

            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-medium text-slate-900 dark:text-white">
                  WhatsApp Notification Reply Consent
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Prepare or send busy reply through supported Android notification actions
                </p>
              </div>
              <input
                type="checkbox"
                checked={busyMode.whatsappReplyConsent}
                onChange={(e) => onUpdateBusyMode({ whatsappReplyConsent: e.target.checked })}
                className="mt-1 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
              />
            </label>
          </div>
        </section>

        {/* Custom Auto-Response Editor */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {busyMode.activePreset} Mode Response Message
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Customize every preset response message
            </p>
          </div>

          <textarea
            rows={4}
            value={editingMessage}
            onChange={(e) => setEditingMessage(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          />

          {savedNotice && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400">{savedNotice}</p>
          )}

          <button
            type="button"
            onClick={handleSaveMessage}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Custom Response
          </button>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 mb-2">
              <Bell className="w-4 h-4 text-sky-500" />
              Deactivation & Missed Call Summary
            </div>
            {missedCalls.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No missed calls logged during Busy Mode yet.
              </p>
            ) : (
              <div className="space-y-2">
                {missedCalls.slice(0, 3).map((c) => (
                  <div key={c.id} className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <PhoneMissed className="w-3.5 h-3.5 text-rose-500" />
                      {c.contactName}
                    </span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
