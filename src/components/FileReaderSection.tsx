import React, { useRef, useState } from 'react';
import {
  FileText,
  Languages,
  Pause,
  Play,
  Search,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { ParsedDocument } from '../types';
import { offlineExtractiveSummary, parseUploadedFile } from '../services/fileReaderService';

interface FileReaderSectionProps {
  documents: ParsedDocument[];
  activeDocId: string;
  offlineMode: boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  onSelectDoc: (id: string) => void;
  onAddDoc: (doc: ParsedDocument) => void;
  onUpdateDoc: (doc: ParsedDocument) => void;
  onSpeakText: (text: string, lang?: 'en' | 'hi') => void;
  onPauseSpeech: () => void;
  onResumeSpeech: () => void;
  onStopSpeech: () => void;
  onLogTask: (action: string, detail: string) => void;
}

export const FileReaderSection: React.FC<FileReaderSectionProps> = ({
  documents,
  activeDocId,
  offlineMode,
  isSpeaking,
  isPaused,
  onSelectDoc,
  onAddDoc,
  onUpdateDoc,
  onSpeakText,
  onPauseSpeech,
  onResumeSpeech,
  onStopSpeech,
  onLogTask,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedParagraphIdx, setSelectedParagraphIdx] = useState<number | null>(null);
  const [targetLang, setTargetLang] = useState<'Hindi' | 'English' | 'Hinglish'>('Hindi');
  const [loadingParse, setLoadingParse] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [loadingTranslate, setLoadingTranslate] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const activeDoc = documents.find((d) => d.id === activeDocId) || documents[0];

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setLoadingParse(true);
    try {
      const parsed = await parseUploadedFile(file);
      onAddDoc(parsed);
      setSelectedParagraphIdx(null);
      onLogTask('Loaded Document', `${parsed.name} (${parsed.format}, ${parsed.paragraphs.length} paragraphs)`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to parse selected file.');
    } finally {
      setLoadingParse(false);
      e.target.value = '';
    }
  };

  const handleSummarize = async () => {
    if (!activeDoc) return;
    setErrorMsg('');
    setLoadingSummary(true);
    try {
      if (offlineMode) {
        const local = offlineExtractiveSummary(activeDoc.rawText);
        onUpdateDoc({ ...activeDoc, summary: local });
        onLogTask('Offline Document Summary', activeDoc.name);
      } else {
        const hasHindi = /[\u0900-\u097F]/.test(activeDoc.rawText);
        const res = await fetch('/api/ai/summarize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: activeDoc.rawText,
            title: activeDoc.name,
            language: hasHindi ? 'hi' : 'en',
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Summarization failed.');
        onUpdateDoc({ ...activeDoc, summary: data });
        onLogTask('AI Document Summary', activeDoc.name);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to summarize document.');
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleTranslate = async () => {
    if (!activeDoc) return;
    setErrorMsg('');
    if (offlineMode) {
      setErrorMsg('Cloud translation requires online mode. Switch off Offline Mode in Settings to translate.');
      return;
    }
    setLoadingTranslate(true);
    const textToTranslate =
      selectedParagraphIdx !== null
        ? activeDoc.paragraphs[selectedParagraphIdx] || activeDoc.rawText
        : activeDoc.rawText;
    try {
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToTranslate,
          targetLanguage: targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Translation failed.');
      onUpdateDoc({
        ...activeDoc,
        translatedText: data.translatedText,
        translatedLang: targetLang,
      });
      onLogTask('Translated Document', `${activeDoc.name} → ${targetLang}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to translate text.');
    } finally {
      setLoadingTranslate(false);
    }
  };

  const matchCount =
    searchQuery.trim() && activeDoc
      ? (activeDoc.rawText.match(new RegExp(searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')) || []).length
      : 0;

  return (
    <div className="space-y-6">
      {/* File Picker & Document Selector */}
      <div className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            File Reading Assistant
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Supports TXT, PDF, DOCX, RTF, and CSV via local Storage Access picker
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select loaded document"
            value={activeDoc?.id || ''}
            onChange={(e) => {
              onSelectDoc(e.target.value);
              setSelectedParagraphIdx(null);
            }}
            className="h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-xs font-medium text-slate-900 dark:text-white max-w-xs"
          >
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name} ({doc.format})
              </option>
            ))}
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.pdf,.docx,.rtf,.csv,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/csv,application/rtf"
            onChange={handleFilePick}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loadingParse}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            {loadingParse ? 'Parsing File...' : 'Select File from Device'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 p-3.5 text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {activeDoc && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Document Content + Search + Paragraph TTS */}
          <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-5 h-5 text-sky-500 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {activeDoc.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {activeDoc.format} · {(activeDoc.sizeBytes / 1024).toFixed(1)} KB · {activeDoc.paragraphs.length} paragraphs
                  </p>
                </div>
              </div>

              {/* Speech Playback Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const text =
                      selectedParagraphIdx !== null
                        ? activeDoc.paragraphs[selectedParagraphIdx]
                        : activeDoc.rawText;
                    onSpeakText(text, /[\u0900-\u097F]/.test(text) ? 'hi' : 'en');
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-4 h-4 text-sky-500" />
                  {selectedParagraphIdx !== null ? 'Read Selected' : 'Read All Aloud'}
                </button>
                {isSpeaking && !isPaused && (
                  <button
                    type="button"
                    onClick={onPauseSpeech}
                    aria-label="Pause reading"
                    className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200"
                  >
                    <Pause className="w-4 h-4" />
                  </button>
                )}
                {isPaused && (
                  <button
                    type="button"
                    onClick={onResumeSpeech}
                    aria-label="Resume reading"
                    className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200"
                  >
                    <Play className="w-4 h-4" />
                  </button>
                )}
                {(isSpeaking || isPaused) && (
                  <button
                    type="button"
                    onClick={onStopSpeech}
                    aria-label="Stop reading"
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-rose-600 text-white flex items-center justify-center"
                  >
                    <Square className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Word Search */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search specific words in document..."
                  className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
              {searchQuery.trim() && (
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {matchCount} match{matchCount === 1 ? '' : 'es'}
                </span>
              )}
            </div>

            {/* Paragraphs */}
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {activeDoc.paragraphs.map((para, idx) => {
                const isSelected = selectedParagraphIdx === idx;
                const matchesSearch =
                  searchQuery.trim() && para.toLowerCase().includes(searchQuery.toLowerCase());
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedParagraphIdx(isSelected ? null : idx)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors text-sm leading-relaxed ${
                      isSelected
                        ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30 text-slate-900 dark:text-white'
                        : matchesSearch
                        ? 'border-sky-400 bg-sky-50/60 dark:bg-sky-950/25 text-slate-900 dark:text-slate-100'
                        : 'border-slate-100 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 mr-2">
                      §{idx + 1}
                    </span>
                    {para}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Summarize & Translate Panel */}
          <section className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Document Summary
                </h3>
                <button
                  type="button"
                  onClick={handleSummarize}
                  disabled={loadingSummary}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {loadingSummary ? 'Summarizing...' : 'Summarize'}
                </button>
              </div>

              {activeDoc.summary ? (
                <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  <p>{activeDoc.summary.summary}</p>
                  {activeDoc.summary.keyPoints.length > 0 && (
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white mb-1">Key Points</p>
                      <ul className="list-disc pl-4 space-y-1">
                        {activeDoc.summary.keyPoints.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {activeDoc.summary.actionItems.length > 0 && (
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white mb-1">Action Items</p>
                      <ul className="list-disc pl-4 space-y-1">
                        {activeDoc.summary.actionItems.map((act, i) => (
                          <li key={i}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onSpeakText(activeDoc.summary!.summary)}
                    className="text-blue-700 dark:text-sky-400 font-medium hover:underline flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Read Summary Aloud
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click Summarize to extract key points and action items from {activeDoc.name}.
                </p>
              )}
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Translate Text
                </h3>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Target language"
                    value={targetLang}
                    onChange={(e) => setTargetLang(e.target.value as 'Hindi' | 'English' | 'Hinglish')}
                    className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Hindi">Hindi</option>
                    <option value="English">English</option>
                    <option value="Hinglish">Hinglish</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleTranslate}
                    disabled={loadingTranslate}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    <Languages className="w-3.5 h-3.5 text-sky-500" />
                    {loadingTranslate ? 'Translating...' : 'Translate'}
                  </button>
                </div>
              </div>

              {activeDoc.translatedText ? (
                <div className="space-y-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Translated into {activeDoc.translatedLang}
                  </p>
                  <p className="whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {activeDoc.translatedText}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onSpeakText(
                        activeDoc.translatedText!,
                        activeDoc.translatedLang === 'Hindi' ? 'hi' : 'en'
                      )
                    }
                    className="text-blue-700 dark:text-sky-400 font-medium hover:underline flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Speak Translation
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedParagraphIdx !== null
                    ? `Paragraph §${selectedParagraphIdx + 1} selected for targeted translation.`
                    : 'Select a paragraph on the left or translate the full document.'}
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
