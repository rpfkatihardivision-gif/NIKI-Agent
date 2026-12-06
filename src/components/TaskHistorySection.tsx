import React, { useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { TaskLogEntry } from '../types';

interface TaskHistorySectionProps {
  logs: TaskLogEntry[];
  onClearLogs: () => void;
  requestSensitiveAuth: (title: string, description: string, action: () => void) => void;
}

const CATEGORIES: Array<{ id: 'all' | TaskLogEntry['category']; label: string }> = [
  { id: 'all', label: 'All Activity' },
  { id: 'voice', label: 'Voice' },
  { id: 'auth', label: 'Auth' },
  { id: 'call', label: 'Calls' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'file', label: 'Files' },
  { id: 'busy-mode', label: 'Busy Mode' },
  { id: 'security', label: 'Security' },
];

export const TaskHistorySection: React.FC<TaskHistorySectionProps> = ({
  logs,
  onClearLogs,
  requestSensitiveAuth,
}) => {
  const [filter, setFilter] = useState<'all' | TaskLogEntry['category']>('all');
  const [query, setQuery] = useState('');

  const filtered = logs.filter((entry) => {
    const matchesCat = filter === 'all' || entry.category === filter;
    const matchesQuery =
      !query.trim() ||
      entry.action.toLowerCase().includes(query.toLowerCase()) ||
      entry.detail.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQuery;
  });

  return (
    <section className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Task History & Activity Logs
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Transparent audit trail of assistant commands, authentications, and mobile tasks
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            requestSensitiveAuth(
              'Clear Activity Logs',
              'Clearing your local activity audit logs requires PIN or Biometric verification.',
              onClearLogs
            )
          }
          disabled={logs.length === 0}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Logs
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#091126] rounded-xl overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === cat.id
                  ? 'bg-white dark:bg-[#16254B] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter logs..."
            className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-xs text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
          No activity entries match the selected filter.
        </p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((entry) => (
            <div
              key={entry.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="text-sm font-medium text-slate-900 dark:text-white">
                    {entry.action}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{entry.category}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      entry.status === 'blocked'
                        ? 'text-rose-600 dark:text-rose-400 font-medium'
                        : entry.status === 'completed'
                        ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                        : 'text-amber-600 dark:text-amber-400 font-medium'
                    }
                  >
                    {entry.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {entry.detail}
                </p>
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {new Date(entry.timestamp).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                {' · '}
                {entry.mode}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
