import React, { useState } from 'react';
import {
  ExternalLink,
  FileText,
  Lock,
  MessageSquare,
  Plus,
  Send,
  Volume2,
} from 'lucide-react';
import { ParsedDocument, WhatsAppNotificationItem } from '../types';

interface WhatsAppSectionProps {
  notifications: WhatsAppNotificationItem[];
  onReadAloud: (item: WhatsAppNotificationItem) => void;
  onReplyNotification: (id: string, replyText: string) => void;
  onOpenAttachmentInReader: (doc: ParsedDocument) => void;
  onAddSimulatedNotification: (item: WhatsAppNotificationItem) => void;
}

export const WhatsAppSection: React.FC<WhatsAppSectionProps> = ({
  notifications,
  onReadAloud,
  onReplyNotification,
  onOpenAttachmentInReader,
  onAddSimulatedNotification,
}) => {
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [simSender, setSimSender] = useState('Vikram Singh');
  const [simText, setSimText] = useState('Please confirm if you received the inspection checklist DOCX.');
  const [includeDoc, setIncludeDoc] = useState(true);

  const handleReplySubmit = (e: React.FormEvent, item: WhatsAppNotificationItem) => {
    e.preventDefault();
    const draft = (replyDrafts[item.id] ?? '').trim();
    if (!draft) return;
    onReplyNotification(item.id, draft);
    setReplyDrafts((prev) => ({ ...prev, [item.id]: '' }));
  };

  const handleOpenAttachment = (item: WhatsAppNotificationItem) => {
    if (!item.attachment) return;
    const content = item.attachment.content;
    const paragraphs = content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    onOpenAttachmentInReader({
      id: `wa-doc-${item.id}`,
      name: item.attachment.fileName,
      format: item.attachment.fileType,
      sizeBytes: content.length,
      loadedAt: new Date().toISOString(),
      paragraphs,
      rawText: content,
    });
  };

  const handleSimulateNotification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simSender.trim() || !simText.trim()) return;
    const newItem: WhatsAppNotificationItem = {
      id: `wa-${Date.now()}`,
      senderName: simSender.trim(),
      senderPhone: '+91 97654 11229',
      messageText: simText.trim(),
      receivedAt: new Date().toISOString(),
      readAloud: false,
      replied: false,
      attachment: includeDoc
        ? {
            fileName: 'Inspection_Checklist_Note.txt',
            fileType: 'TXT',
            sizeLabel: '1.8 KB',
            content:
              'Inspection Checklist Update:\n\n1. Confirm shift handover with regional station supervisor.\n2. Verify offline voice command pack is downloaded on standby device.\n3. Submit summary before 18:00 hours.',
          }
        : undefined,
    };
    onAddSimulatedNotification(newItem);
    setSimText('');
  };

  return (
    <div className="space-y-6">
      {/* Privacy & E2EE Guarantee */}
      <div className="rounded-2xl bg-blue-50/70 dark:bg-[#0F1A36] border border-blue-200 dark:border-slate-800 p-4 flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300">
        <Lock className="w-4 h-4 text-blue-700 dark:text-sky-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Permitted Notification Integration: NIKI reads incoming WhatsApp message previews solely through Android&apos;s <span className="font-mono">NotificationListenerService</span> and sends quick replies using official notification <span className="font-mono">RemoteInput</span> actions. NIKI never bypasses WhatsApp encryption or accesses protected local chat databases.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Notification Stream */}
        <section className="lg:col-span-8 space-y-4">
          {notifications.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.senderName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.senderPhone}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {new Date(item.receivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onReadAloud(item)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-4 h-4 text-sky-500" />
                    Read Aloud
                  </button>
                  <a
                    href={`https://wa.me/${item.senderPhone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Chat
                  </a>
                </div>
              </div>

              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {item.messageText}
              </p>

              {item.attachment && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#091126] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-5 h-5 text-violet-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {item.attachment.fileName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.attachment.fileType} Attachment · {item.attachment.sizeLabel}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenAttachment(item)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    Read & Summarize in File Reader
                  </button>
                </div>
              )}

              {item.replied && item.replyText && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Replied via Notification Action: “{item.replyText}”
                </p>
              )}

              <form onSubmit={(e) => handleReplySubmit(e, item)} className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={replyDrafts[item.id] ?? ''}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder={`Reply to ${item.senderName} via notification action...`}
                  className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  Reply
                </button>
              </form>
            </div>
          ))}
        </section>

        {/* Test Notification Event Trigger */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 h-fit space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <MessageSquare className="w-4 h-4 text-emerald-500" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Test Incoming Notification
            </h3>
          </div>

          <form onSubmit={handleSimulateNotification} className="space-y-3.5">
            <div>
              <label htmlFor="wa-sim-sender" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Sender Name
              </label>
              <input
                id="wa-sim-sender"
                type="text"
                value={simSender}
                onChange={(e) => setSimSender(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="wa-sim-text" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Notification Preview Text
              </label>
              <textarea
                id="wa-sim-text"
                rows={3}
                value={simText}
                onChange={(e) => setSimText(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-xs text-slate-900 dark:text-white"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeDoc}
                onChange={(e) => setIncludeDoc(e.target.checked)}
                className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
              />
              Attach sample document notification
            </label>

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Simulate WhatsApp Notification
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
