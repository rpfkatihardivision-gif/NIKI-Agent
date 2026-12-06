import React, { useRef, useEffect, useState } from 'react';
import {
  Check,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChatMessage, PendingCommandAction } from '../types';

interface ChatSectionProps {
  messages: ChatMessage[];
  ownerName: string;
  isListening: boolean;
  isProcessing: boolean;
  isSpeaking: boolean;
  offlineMode: boolean;
  listeningMasterDisabled: boolean;
  onSendMessage: (text: string) => void;
  onToggleListening: () => void;
  onStopSpeaking: () => void;
  onSpeakMessage: (text: string, lang: 'en' | 'hi') => void;
  onConfirmAction: (messageId: string, action: PendingCommandAction) => void;
  onClearHistory: () => void;
}

const SAMPLE_PROMPTS = [
  'NIKI, call Rahul.',
  'NIKI, I am busy. Send a message that I will call later.',
  'NIKI, read my latest WhatsApp notification.',
  'निकी, राहुल को कॉल करो।',
  'NIKI, open File Reader and summarize my brief.',
];

export const ChatSection: React.FC<ChatSectionProps> = ({
  messages,
  ownerName,
  isListening,
  isProcessing,
  isSpeaking,
  offlineMode,
  listeningMasterDisabled,
  onSendMessage,
  onToggleListening,
  onStopSpeaking,
  onSpeakMessage,
  onConfirmAction,
  onClearHistory,
}) => {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isProcessing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;
    onSendMessage(input.trim());
    setInput('');
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 flex flex-col h-[calc(100vh-11.5rem)] min-h-[520px]">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            AI Personal Chat
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            English, Hindi & Hinglish · {offlineMode ? 'Local Offline Command Engine' : 'Gemini Cloud NLU + Local Actions'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isSpeaking && (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <VolumeX className="w-4 h-4" />
              Stop Speaking
            </button>
          )}
          <button
            type="button"
            onClick={onClearHistory}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Chat
          </button>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm ${
                msg.role === 'user'
                  ? 'bg-blue-900 dark:bg-violet-600 text-white'
                  : 'bg-slate-50 dark:bg-[#091126] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
              }`}
            >
              <div className="flex items-center justify-between gap-4 text-[11px] opacity-75 mb-1">
                <span>{msg.role === 'user' ? ownerName.split(' ')[0] : 'NIKI'}</span>
                <span className="font-mono tabular-nums">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {' · '}
                  {msg.mode === 'offline' ? 'Offline' : 'Online'}
                </span>
              </div>

              <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>

              {msg.role === 'niki' && (
                <div className="mt-2.5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSpeakMessage(msg.text, msg.language)}
                    className="text-xs font-medium text-blue-700 dark:text-sky-400 hover:underline flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Speak Aloud
                  </button>
                </div>
              )}

              {msg.pendingAction && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 mb-2.5">
                    <ShieldCheck className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {msg.pendingAction.label}
                      </p>
                      {msg.pendingAction.messageBody && (
                        <p className="mt-1 italic text-slate-600 dark:text-slate-400">
                          “{msg.pendingAction.messageBody}”
                        </p>
                      )}
                    </div>
                  </div>
                  {msg.actionExecuted ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <Check className="w-3.5 h-3.5" />
                      Confirmed & Executed
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onConfirmAction(msg.id, msg.pendingAction!)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium transition-colors"
                    >
                      {msg.pendingAction.requiresBiometricOrPin
                        ? 'Verify PIN / Biometric & Execute'
                        : 'Confirm & Execute'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {isProcessing && (
          <div className="flex items-start">
            <div className="rounded-2xl px-4 py-3 bg-slate-50 dark:bg-[#091126] border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              NIKI is understanding your instruction...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Prompt Suggestions + Input Bar */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {SAMPLE_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onSendMessage(p)}
              className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#091126] hover:border-sky-400 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0"
            >
              {p}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleListening}
            disabled={listeningMasterDisabled}
            aria-label={isListening ? 'Stop listening' : 'Speak command'}
            className={`min-h-[48px] min-w-[48px] rounded-xl flex items-center justify-center transition-colors shrink-0 ${
              listeningMasterDisabled
                ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                : isListening
                ? 'bg-rose-600 text-white'
                : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            {listeningMasterDisabled ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a voice or written command in English, Hindi, or Hinglish..."
            className="flex-1 h-12 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          />

          <button
            type="submit"
            disabled={isProcessing || !input.trim()}
            className="min-h-[48px] px-5 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
