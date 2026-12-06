import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const standaloneUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  if (isInstalled) {
    return null;
  }

  if (isInstallable && !isInIframe) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`min-h-[40px] px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
          compact ? '' : 'w-full justify-center'
        }`}
      >
        <Download className="w-4 h-4" />
        Install Mobile App
      </button>
    );
  }

  const handleCopyUrl = async () => {
    if (!standaloneUrl) return;
    try {
      await navigator.clipboard.writeText(standaloneUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
          compact ? '' : 'w-full justify-center'
        }`}
      >
        <Smartphone className="w-4 h-4 text-sky-500" />
        {isInIframe ? 'Open / Install on Phone' : 'Install on Mobile'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-sky-500" />
                <h3
                  id="mobile-install-guide-title"
                  className="text-base font-semibold text-slate-900 dark:text-white"
                >
                  Open &amp; Install Standalone NIKI App
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white"
                aria-label="Close mobile guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInIframe && (
              <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl p-3 leading-relaxed">
                Do not install from the AI Studio chat page—that installs the chat wrapper. Open the standalone URL below directly in Chrome first:
              </p>
            )}

            {standaloneUrl && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#060B18] border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate">
                    {standaloneUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
                  >
                    {copied ? 'Copied' : 'Copy URL'}
                  </button>
                </div>
                <a
                  href={standaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[42px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  Open Standalone App (No Chat)
                </a>
              </div>
            )}

            {isIOS ? (
              <ol className="list-decimal pl-5 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <li>Open the standalone URL above in Safari on your iPhone.</li>
                <li>Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                <li>Select <strong>Add to Home Screen</strong> to launch NIKI standalone.</li>
              </ol>
            ) : (
              <ol className="list-decimal pl-5 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <li>Open the standalone URL above in <strong>Chrome on your Android phone</strong>.</li>
                <li>Tap Chrome&apos;s three-dot menu (⋮) and choose <strong>Install app</strong> (not &ldquo;Add to Home screen&rdquo; from AI Studio).</li>
                <li>Launch NIKI from your phone&apos;s home screen and tap <strong>Enable Hi NIKI</strong>.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
