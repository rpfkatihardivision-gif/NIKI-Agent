import React, { useState } from 'react';
import {
  Info,
  MessageSquare,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  Send,
  Volume2,
} from 'lucide-react';
import { BusyModeConfig, CallRecord, Contact } from '../types';

interface CallManagerSectionProps {
  contacts: Contact[];
  callHistory: CallRecord[];
  busyMode: BusyModeConfig;
  activeIncomingCall: { contactName: string; phone: string } | null;
  activeOngoingCall: { contactName: string; phone: string; startedAt: number } | null;
  onSimulateIncomingCall: (contactName: string, phone: string) => void;
  onAnswerCall: () => void;
  onRejectCall: (sendAutoSms: boolean) => void;
  onEndOngoingCall: () => void;
  onPlaceOutgoingCall: (contactName: string, phone: string) => void;
  onSendSms: (contactName: string, phone: string, message: string) => void;
  onToggleBusyMode: () => void;
}

export const CallManagerSection: React.FC<CallManagerSectionProps> = ({
  contacts,
  callHistory,
  busyMode,
  activeIncomingCall,
  activeOngoingCall,
  onSimulateIncomingCall,
  onAnswerCall,
  onRejectCall,
  onEndOngoingCall,
  onPlaceOutgoingCall,
  onSendSms,
  onToggleBusyMode,
}) => {
  const [selectedContactId, setSelectedContactId] = useState(contacts[0]?.id || '');
  const [customDialName, setCustomDialName] = useState('');
  const [customDialPhone, setCustomDialPhone] = useState('');
  const [smsRecipient, setSmsRecipient] = useState(contacts[0]?.phone || '');
  const [smsRecipientName, setSmsRecipientName] = useState(contacts[0]?.name || '');
  const [smsMessage, setSmsMessage] = useState(busyMode.customMessages[busyMode.activePreset]);
  const [smsNotice, setSmsNotice] = useState('');

  const handleTriggerIncoming = () => {
    const contact = contacts.find((c) => c.id === selectedContactId);
    if (contact) {
      onSimulateIncomingCall(contact.name, contact.phone);
    } else if (customDialPhone.trim()) {
      onSimulateIncomingCall(customDialName.trim() || 'Unknown Caller', customDialPhone.trim());
    }
  };

  const handleOutgoingDial = (e: React.FormEvent) => {
    e.preventDefault();
    const contact = contacts.find((c) => c.id === selectedContactId);
    const targetName = customDialPhone.trim() ? (customDialName.trim() || 'Dialed Number') : contact?.name || 'Contact';
    const targetPhone = customDialPhone.trim() || contact?.phone || '';
    if (!targetPhone) return;
    onPlaceOutgoingCall(targetName, targetPhone);
  };

  const handleConfirmSms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsRecipient.trim() || !smsMessage.trim()) return;
    onSendSms(smsRecipientName || smsRecipient, smsRecipient, smsMessage.trim());
    setSmsNotice(`SMS queued with confirmation for ${smsRecipientName || smsRecipient}.`);
    setTimeout(() => setSmsNotice(''), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Android Telecom Role Notice */}
      <div className="rounded-2xl bg-blue-50/70 dark:bg-[#0F1A36] border border-blue-200 dark:border-slate-800 p-4 flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300">
        <Info className="w-4 h-4 text-blue-700 dark:text-sky-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Android 10+ Compliance: Incoming call screening and answering rely on the Android <span className="font-mono">TelecomManager</span>, <span className="font-mono">CallScreeningService</span>, and Default Dialer role (<span className="font-mono">RoleManager</span>). Not all OEM devices permit unrestricted automatic call answering without the user setting NIKI as the default phone handler.
        </p>
      </div>

      {/* Live Incoming / Ongoing Call Banner */}
      {activeIncomingCall && (
        <section className="rounded-2xl bg-blue-950 text-white border border-sky-400/40 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0">
              <PhoneIncoming className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-sky-300">Incoming Call · Announced Aloud by NIKI</p>
              <h3 className="text-xl font-semibold mt-0.5">{activeIncomingCall.contactName}</h3>
              <p className="text-xs font-mono tabular-nums text-slate-300">{activeIncomingCall.phone}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onAnswerCall}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PhoneCall className="w-4 h-4" />
              Answer Call
            </button>
            <button
              type="button"
              onClick={() => onRejectCall(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PhoneOff className="w-4 h-4" />
              Reject
            </button>
            <button
              type="button"
              onClick={() => onRejectCall(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-4 h-4" />
              Reject & Send Busy SMS
            </button>
          </div>
        </section>
      )}

      {activeOngoingCall && (
        <section className="rounded-2xl bg-emerald-950 text-white border border-emerald-500/40 p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PhoneCall className="w-5 h-5 text-emerald-300" />
            <div>
              <p className="text-sm font-semibold">Connected with {activeOngoingCall.contactName}</p>
              <p className="text-xs font-mono text-emerald-200">{activeOngoingCall.phone}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onEndOngoingCall}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <PhoneOff className="w-4 h-4" />
            End Call
          </button>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Outgoing Call & Incoming Caller ID Tester */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Call Control & Caller Announcer
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Contact-matched caller ID & voice-commanded dialing
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleBusyMode}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                busyMode.enabled
                  ? 'bg-violet-600 border-transparent text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {busyMode.enabled ? `Busy: ${busyMode.activePreset}` : 'Enable Busy Mode'}
            </button>
          </div>

          <form onSubmit={handleOutgoingDial} className="space-y-4">
            <div>
              <label htmlFor="call-contact-select" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Select Contact
              </label>
              <select
                id="call-contact-select"
                value={selectedContactId}
                onChange={(e) => setSelectedContactId(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="custom-dial-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Or Custom Caller Name
                </label>
                <input
                  id="custom-dial-name"
                  type="text"
                  value={customDialName}
                  onChange={(e) => setCustomDialName(e.target.value)}
                  placeholder="Optional name"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
              <div>
                <label htmlFor="custom-dial-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Or Custom Phone Number
                </label>
                <input
                  id="custom-dial-phone"
                  type="tel"
                  value={customDialPhone}
                  onChange={(e) => setCustomDialPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="submit"
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Phone className="w-4 h-4" />
                Make Outgoing Call
              </button>
              <button
                type="button"
                onClick={handleTriggerIncoming}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-sky-500/60 bg-sky-50 dark:bg-sky-950/30 hover:bg-sky-100 dark:hover:bg-sky-900/40 text-sky-900 dark:text-sky-200 text-xs font-medium flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-4 h-4" />
                Test Incoming Call & Announce
              </button>
            </div>
          </form>
        </section>

        {/* Caller SMS Response Composer */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Caller SMS Response Composer
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Requires owner confirmation before dispatching SMS
            </p>
          </div>

          <form onSubmit={handleConfirmSms} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="sms-contact-pick" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Quick Fill from Contacts
                </label>
                <select
                  id="sms-contact-pick"
                  onChange={(e) => {
                    const c = contacts.find((item) => item.id === e.target.value);
                    if (c) {
                      setSmsRecipient(c.phone);
                      setSmsRecipientName(c.name);
                    }
                  }}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white"
                >
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="sms-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Recipient Number
                </label>
                <input
                  id="sms-phone"
                  type="tel"
                  value={smsRecipient}
                  onChange={(e) => setSmsRecipient(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sms-body" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Response Message
              </label>
              <textarea
                id="sms-body"
                rows={3}
                value={smsMessage}
                onChange={(e) => setSmsMessage(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091126] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            {smsNotice && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400">{smsNotice}</p>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              Confirm & Send SMS Response
            </button>
          </form>
        </section>
      </div>

      {/* Call & Missed-Call History */}
      <section className="rounded-2xl bg-white dark:bg-[#0F1A36] border border-slate-200 dark:border-slate-800 p-6">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
          Call & Missed-Call History
        </h3>

        {callHistory.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No call records logged yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {callHistory.map((call) => (
              <div key={call.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                    {call.direction === 'missed' || call.direction === 'rejected' ? (
                      <PhoneMissed className="w-4 h-4 text-rose-500" />
                    ) : call.direction === 'incoming' ? (
                      <PhoneIncoming className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <PhoneCall className="w-4 h-4 text-sky-500" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        {call.contactName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{call.phone}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{call.direction}</span>
                    </div>
                    {call.responseMessage && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        Auto-response: “{call.responseMessage}”
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {new Date(call.timestamp).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {call.durationSec > 0 ? ` · ${call.durationSec}s` : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
