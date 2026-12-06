import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  FileText,
  Home,
  Lock,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Phone,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { BusyModeSection } from './components/BusyModeSection';
import { CallManagerSection } from './components/CallManagerSection';
import { ChatSection } from './components/ChatSection';
import { ContactsSection } from './components/ContactsSection';
import { FileReaderSection } from './components/FileReaderSection';
import { HomeSection } from './components/HomeSection';
import { PermissionsSection } from './components/PermissionsSection';
import { PinVerificationModal } from './components/PinVerificationModal';
import { PrivacySecuritySection } from './components/PrivacySecuritySection';
import { SettingsSection } from './components/SettingsSection';
import { TaskHistorySection } from './components/TaskHistorySection';
import { VoiceGallerySection } from './components/VoiceGallerySection';
import { WhatsAppSection } from './components/WhatsAppSection';
import { SAMPLE_DOCUMENTS } from './services/fileReaderService';
import { parseOfflineCommand } from './services/offlineCommandParser';
import {
  DEFAULT_VAULT_STATE,
  hashPin,
  loadVaultState,
  NikiVaultState,
  resetVaultStorage,
  saveVaultState,
} from './services/storageService';
import {
  getLanguageMeta,
  getWakeGreetingText,
  isSpeechRecognitionSupported,
  pauseSpeaking,
  resumeSpeaking,
  speakText,
  stopSpeaking,
  VoiceProfileOption,
} from './services/voiceEngine';
import {
  AppSettings,
  BusyModeConfig,
  BusyModePreset,
  ChatMessage,
  Contact,
  OwnerProfile,
  ParsedDocument,
  PendingCommandAction,
  SectionId,
  TaskLogEntry,
  VoiceSample,
  VoiceVerificationResult,
  WhatsAppNotificationItem,
} from './types';

interface NavSectionItem {
  id: SectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_SECTIONS: NavSectionItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'voice-gallery', label: 'Voice Gallery', icon: Mic },
  { id: 'ai-chat', label: 'AI Chat', icon: Bot },
  { id: 'call-manager', label: 'Call Manager', icon: Phone },
  { id: 'whatsapp', label: 'WhatsApp Assistant', icon: MessageSquare },
  { id: 'file-reader', label: 'File Reader', icon: FileText },
  { id: 'busy-mode', label: 'Busy Mode', icon: Moon },
  { id: 'contacts', label: 'Contacts', icon: Users },
  { id: 'task-history', label: 'Task History', icon: Activity },
  { id: 'permissions', label: 'Permissions', icon: Shield },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'privacy', label: 'Privacy & Security', icon: Lock },
];

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function App() {
  const [vault, setVault] = useState<NikiVaultState>(() => loadVaultState());
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [ownerAuthenticated, setOwnerAuthenticated] = useState<boolean>(false);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [lastTranscript, setLastTranscript] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Documents in File Reader
  const [documents, setDocuments] = useState<ParsedDocument[]>(SAMPLE_DOCUMENTS);
  const [activeDocId, setActiveDocId] = useState<string>(SAMPLE_DOCUMENTS[0].id);

  // Call Manager live simulation state
  const [activeIncomingCall, setActiveIncomingCall] = useState<{
    contactName: string;
    phone: string;
  } | null>(null);
  const [activeOngoingCall, setActiveOngoingCall] = useState<{
    contactName: string;
    phone: string;
    startedAt: number;
  } | null>(null);

  // PIN / Biometric modal gate
  const [pinModal, setPinModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onSuccess: () => void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    onSuccess: () => {},
  });

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const levelRafRef = useRef<number>(0);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const wakeArmedRef = useRef<boolean>(false);
  const restartTimerRef = useRef<number | null>(null);
  const isSpeakingRef = useRef<boolean>(false);
  const ignoreRecognitionUntilRef = useRef<number>(0);
  const lastWakeAtRef = useRef<number>(0);
  const awaitingFollowUpUntilRef = useRef<number>(0);
  const settingsRef = useRef<AppSettings>(vault.settings);
  const ownerRef = useRef<OwnerProfile>(vault.owner);

  useEffect(() => {
    settingsRef.current = vault.settings;
  }, [vault.settings]);

  useEffect(() => {
    ownerRef.current = vault.owner;
  }, [vault.owner]);

  // Persist vault changes
  useEffect(() => {
    saveVaultState(vault);
  }, [vault]);

  // Sync dark mode class on documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (vault.settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [vault.settings.darkMode]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  const appendLog = useCallback(
    (
      category: TaskLogEntry['category'],
      action: string,
      detail: string,
      status: TaskLogEntry['status'] = 'completed'
    ) => {
      const entry: TaskLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        category,
        action,
        detail,
        status,
        mode: vault.settings.offlineMode ? 'offline' : 'online',
      };
      setVault((prev) => ({
        ...prev,
        taskLogs: [entry, ...prev.taskLogs].slice(0, 120),
      }));
    },
    [vault.settings.offlineMode]
  );

  const speakResponse = useCallback(
    (text: string, lang?: 'en' | 'hi', overrideProfile?: VoiceProfileOption) => {
      if (!vault.settings.ttsEnabled) return;
      setIsPaused(false);
      isSpeakingRef.current = true;
      void speakText(text, {
        language: lang ?? vault.settings.language,
        gender: overrideProfile?.gender ?? vault.settings.ttsGender,
        voiceProfile: overrideProfile?.id ?? vault.settings.ttsVoiceProfile,
        ttsEngine: vault.settings.ttsEngine,
        offlineMode: vault.settings.offlineMode,
        rate: vault.settings.ttsRate,
        pitch: vault.settings.ttsPitch,
        voiceURI: overrideProfile ? '' : vault.settings.ttsVoiceURI,
        onStart: () => {
          isSpeakingRef.current = true;
          setIsSpeaking(true);
        },
        onEnd: () => {
          isSpeakingRef.current = false;
          ignoreRecognitionUntilRef.current = Date.now() + 550;
          setIsSpeaking(false);
          setIsPaused(false);
        },
        onError: () => {
          isSpeakingRef.current = false;
          ignoreRecognitionUntilRef.current = Date.now() + 300;
          setIsSpeaking(false);
          setIsPaused(false);
        },
      });
    },
    [
      vault.settings.language,
      vault.settings.offlineMode,
      vault.settings.ttsEnabled,
      vault.settings.ttsEngine,
      vault.settings.ttsGender,
      vault.settings.ttsPitch,
      vault.settings.ttsRate,
      vault.settings.ttsVoiceProfile,
      vault.settings.ttsVoiceURI,
    ]
  );

  const handleStopSpeaking = useCallback(() => {
    stopSpeaking();
    isSpeakingRef.current = false;
    ignoreRecognitionUntilRef.current = Date.now() + 300;
    setIsSpeaking(false);
    setIsPaused(false);
  }, []);

  const requestSensitiveAuth = useCallback(
    (title: string, description: string, action: () => void) => {
      setPinModal({
        isOpen: true,
        title,
        description,
        onSuccess: () => {
          setPinModal((prev) => ({ ...prev, isOpen: false }));
          action();
          appendLog('security', 'Second-Factor Verified', `${title} authorized via PIN/Biometric`);
        },
      });
    },
    [appendLog]
  );

  const hasPermission = useCallback(
    (id: string) => vault.permissions.find((p) => p.id === id)?.granted ?? false,
    [vault.permissions]
  );

  const activateBusyMode = useCallback(
    (preset: BusyModePreset, durationMinutes: number) => {
      const now = Date.now();
      const endsAt = new Date(now + durationMinutes * 60_000).toISOString();
      setVault((prev) => ({
        ...prev,
        busyMode: {
          ...prev.busyMode,
          enabled: true,
          activePreset: preset,
          durationMinutes,
          startedAt: new Date(now).toISOString(),
          endsAt,
        },
      }));
      appendLog('busy-mode', `${preset} Busy Mode Activated`, `Scheduled for ${durationMinutes} minutes`);
      showToast(`${preset} Busy Mode enabled for ${durationMinutes} min.`);
    },
    [appendLog, showToast]
  );

  const deactivateBusyMode = useCallback(() => {
    setVault((prev) => ({
      ...prev,
      busyMode: {
        ...prev.busyMode,
        enabled: false,
        startedAt: null,
        endsAt: null,
      },
    }));
    appendLog('busy-mode', 'Busy Mode Deactivated', 'Returned to normal call and notification handling');
    showToast('Busy Mode deactivated. Review missed calls in Call Manager.');
    speakResponse('Busy Mode has been deactivated.');
  }, [appendLog, showToast, speakResponse]);

  const placeOutgoingCall = useCallback(
    (contactName: string, phone: string) => {
      if (!hasPermission('perm-call-phone')) {
        showToast('Call Phone permission is currently restricted in Permissions.');
        appendLog('call', 'Call Blocked', `Missing CALL_PHONE permission for ${contactName}`, 'blocked');
        return;
      }
      const record = {
        id: `call-${Date.now()}`,
        contactName,
        phone,
        direction: 'outgoing' as const,
        timestamp: new Date().toISOString(),
        durationSec: 0,
      };
      setVault((prev) => ({
        ...prev,
        callHistory: [record, ...prev.callHistory],
      }));
      setActiveOngoingCall({ contactName, phone, startedAt: Date.now() });
      appendLog('call', 'Outgoing Call', `Calling ${contactName} (${phone})`);
      speakResponse(`Calling ${contactName}.`);
    },
    [appendLog, hasPermission, showToast, speakResponse]
  );

  const executeCommandAction = useCallback(
    (action: PendingCommandAction) => {
      switch (action.intent) {
        case 'call_contact': {
          if (action.targetPhone) {
            placeOutgoingCall(action.targetName || 'Contact', action.targetPhone);
          } else {
            setActiveSection('call-manager');
          }
          break;
        }
        case 'answer_call': {
          if (activeIncomingCall) {
            setActiveOngoingCall({ ...activeIncomingCall, startedAt: Date.now() });
            setActiveIncomingCall(null);
            appendLog('call', 'Call Answered', `Answered call from ${activeIncomingCall.contactName}`);
          } else {
            setActiveSection('call-manager');
          }
          break;
        }
        case 'reject_call': {
          if (activeIncomingCall) {
            const rejected = activeIncomingCall;
            setActiveIncomingCall(null);
            setVault((prev) => ({
              ...prev,
              callHistory: [
                {
                  id: `call-${Date.now()}`,
                  contactName: rejected.contactName,
                  phone: rejected.phone,
                  direction: 'rejected',
                  timestamp: new Date().toISOString(),
                  durationSec: 0,
                },
                ...prev.callHistory,
              ],
            }));
            appendLog('call', 'Call Rejected', `Rejected incoming call from ${rejected.contactName}`);
          } else {
            setActiveSection('call-manager');
          }
          break;
        }
        case 'send_sms': {
          if (!hasPermission('perm-sms')) {
            showToast('SEND_SMS permission is restricted. Enable it in Permissions to dispatch SMS.');
            appendLog('call', 'SMS Blocked', 'SEND_SMS permission not granted', 'blocked');
            setActiveSection('permissions');
            return;
          }
          const target = action.targetName || action.targetPhone || 'Recent Caller';
          const body = action.messageBody || vault.busyMode.customMessages[vault.busyMode.activePreset];
          appendLog('call', 'SMS Sent (Confirmed)', `To ${target}: "${body}"`);
          showToast(`Confirmed SMS dispatched to ${target}.`);
          if (action.busyModeType) {
            activateBusyMode(action.busyModeType, vault.busyMode.durationMinutes);
          }
          break;
        }
        case 'enable_busy_mode': {
          activateBusyMode(action.busyModeType || 'Office', vault.busyMode.durationMinutes);
          break;
        }
        case 'disable_busy_mode': {
          deactivateBusyMode();
          break;
        }
        case 'read_whatsapp': {
          setActiveSection('whatsapp');
          const latest = vault.whatsappNotifications[0];
          if (latest) {
            speakResponse(`Message from ${latest.senderName}: ${latest.messageText}`);
          }
          break;
        }
        case 'whatsapp_reply': {
          const latest = vault.whatsappNotifications[0];
          if (latest && action.messageBody) {
            setVault((prev) => ({
              ...prev,
              whatsappNotifications: prev.whatsappNotifications.map((item) =>
                item.id === latest.id
                  ? { ...item, replied: true, replyText: action.messageBody }
                  : item
              ),
            }));
            appendLog('whatsapp', 'WhatsApp Reply Sent', `Replied to ${latest.senderName}: "${action.messageBody}"`);
            showToast(`Notification reply sent to ${latest.senderName}.`);
          } else {
            setActiveSection('whatsapp');
          }
          break;
        }
        case 'read_file': {
          setActiveSection('file-reader');
          break;
        }
        default: {
          if (action.targetSection) {
            setActiveSection(action.targetSection);
          }
          break;
        }
      }
    },
    [
      activateBusyMode,
      activeIncomingCall,
      appendLog,
      deactivateBusyMode,
      hasPermission,
      placeOutgoingCall,
      showToast,
      speakResponse,
      vault.busyMode.activePreset,
      vault.busyMode.customMessages,
      vault.busyMode.durationMinutes,
      vault.whatsappNotifications,
    ]
  );

  const processInstruction = useCallback(
    async (rawText: string) => {
      const instruction = rawText.trim();
      if (!instruction) return;

      const isHindi = /[\u0900-\u097F]/.test(instruction);
      const userMsg: ChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        text: instruction,
        timestamp: new Date().toISOString(),
        language: isHindi ? 'hi' : 'en',
        mode: vault.settings.offlineMode ? 'offline' : 'online',
      };

      setVault((prev) => ({
        ...prev,
        chatHistory: [...prev.chatHistory, userMsg].slice(-60),
      }));
      setIsProcessing(true);

      try {
        let parsed: {
          intent: string;
          targetName: string;
          targetPhone: string;
          messageBody: string;
          busyModeType: string;
          targetSection: string;
          requiresConfirmation: boolean;
          requiresBiometricOrPin: boolean;
          replyText: string;
          replyLanguage: 'en' | 'hi';
        };

        if (vault.settings.offlineMode) {
          parsed = parseOfflineCommand(instruction, vault.contacts, vault.owner.name);
        } else {
          const res = await fetch('/api/ai/command', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              instruction,
              language: vault.settings.language,
              voiceGender: vault.settings.ttsGender,
              ownerName: vault.owner.name,
              ownerAuthenticated,
              busyMode: vault.busyMode.enabled,
              activeModeName: vault.busyMode.activePreset,
              contacts: vault.contacts,
              recentIncomingCall: activeIncomingCall,
              recentWhatsApp: vault.whatsappNotifications[0] ?? null,
              history: vault.chatHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'AI command server returned an error.');
          }
          parsed = data;
        }

        const pendingAction: PendingCommandAction | undefined =
          parsed.intent !== 'general_chat'
            ? {
                id: `act-${Date.now()}`,
                intent: parsed.intent,
                label:
                  parsed.intent === 'send_sms'
                    ? `Send SMS to ${parsed.targetName || parsed.targetPhone || 'Caller'}`
                    : parsed.intent === 'whatsapp_reply'
                    ? `Send WhatsApp Reply to ${parsed.targetName || 'Sender'}`
                    : parsed.intent === 'security_action'
                    ? 'Authorize Sensitive Security Operation'
                    : `Execute ${parsed.intent.replace(/_/g, ' ')}`,
                targetName: parsed.targetName || undefined,
                targetPhone: parsed.targetPhone || undefined,
                messageBody: parsed.messageBody || undefined,
                busyModeType: (parsed.busyModeType as BusyModePreset) || undefined,
                targetSection: (parsed.targetSection as SectionId) || undefined,
                requiresBiometricOrPin: parsed.requiresBiometricOrPin,
              }
            : undefined;

        const needsManualConfirm =
          Boolean(pendingAction) &&
          (parsed.requiresConfirmation ||
            parsed.requiresBiometricOrPin ||
            (vault.settings.requireConfirmSensitive &&
              ['send_sms', 'whatsapp_reply', 'security_action'].includes(parsed.intent)));

        const nikiMsg: ChatMessage = {
          id: `msg-n-${Date.now()}`,
          role: 'niki',
          text: parsed.replyText,
          timestamp: new Date().toISOString(),
          language: parsed.replyLanguage === 'hi' ? 'hi' : 'en',
          mode: vault.settings.offlineMode ? 'offline' : 'online',
          intent: parsed.intent,
          pendingAction: needsManualConfirm ? pendingAction : undefined,
          actionExecuted: !needsManualConfirm && Boolean(pendingAction),
        };

        setVault((prev) => ({
          ...prev,
          chatHistory: [...prev.chatHistory, nikiMsg].slice(-60),
        }));

        appendLog('voice', `Command: ${parsed.intent}`, instruction);
        speakResponse(parsed.replyText, parsed.replyLanguage === 'hi' ? 'hi' : 'en');

        if (pendingAction && !needsManualConfirm) {
          executeCommandAction(pendingAction);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach AI command service.';
        const errChat: ChatMessage = {
          id: `msg-err-${Date.now()}`,
          role: 'niki',
          text: `I encountered an issue processing that online command (${msg}). You can switch on Offline Mode in Settings to use local on-device command parsing.`,
          timestamp: new Date().toISOString(),
          language: 'en',
          mode: 'offline',
        };
        setVault((prev) => ({
          ...prev,
          chatHistory: [...prev.chatHistory, errChat].slice(-60),
        }));
      } finally {
        setIsProcessing(false);
      }
    },
    [
      activeIncomingCall,
      appendLog,
      executeCommandAction,
      ownerAuthenticated,
      speakResponse,
      vault.busyMode.activePreset,
      vault.busyMode.enabled,
      vault.chatHistory,
      vault.contacts,
      vault.owner.name,
      vault.settings.language,
      vault.settings.offlineMode,
      vault.settings.requireConfirmSensitive,
      vault.settings.ttsGender,
      vault.whatsappNotifications,
    ]
  );

  const handleWakeWordTriggered = useCallback(
    (spokenWake: string) => {
      const now = Date.now();
      if (now - lastWakeAtRef.current < 2500) return;
      lastWakeAtRef.current = now;
      awaitingFollowUpUntilRef.current = now + 15000;

      const currentSettings = settingsRef.current;
      const currentOwner = ownerRef.current;
      const greeting = getWakeGreetingText(
        currentSettings.language,
        currentSettings.ttsGender,
        currentOwner.name
      );

      setActiveSection('home');
      setLastTranscript(spokenWake);

      const userWakeMsg: ChatMessage = {
        id: `msg-u-${now}`,
        role: 'user',
        text: spokenWake,
        timestamp: new Date(now).toISOString(),
        language: /[\u0900-\u097F]/.test(spokenWake) ? 'hi' : 'en',
        mode: currentSettings.offlineMode ? 'offline' : 'online',
      };
      const nikiWakeMsg: ChatMessage = {
        id: `msg-n-${now + 1}`,
        role: 'niki',
        text: greeting.text,
        timestamp: new Date(now + 1).toISOString(),
        language: greeting.lang,
        mode: currentSettings.offlineMode ? 'offline' : 'online',
        intent: 'wake_greeting',
      };

      setVault((prev) => ({
        ...prev,
        chatHistory: [...prev.chatHistory, userWakeMsg, nikiWakeMsg].slice(-60),
      }));

      appendLog('voice', 'Wake Word ("Hi NIKI")', `NIKI auto-started and asked: "${greeting.text}"`);
      speakResponse(greeting.text, greeting.lang);
    },
    [appendLog, speakResponse]
  );

  const stopListening = useCallback(() => {
    wakeArmedRef.current = false;
    awaitingFollowUpUntilRef.current = 0;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    cancelAnimationFrame(levelRafRef.current);
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
    setIsListening(false);
  }, []);

  const launchSpeechRecognition = useCallback(() => {
    if (settingsRef.current.listeningMasterDisabled) {
      stopListening();
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecognitionCtor) return;

    const recognition = new RecognitionCtor();
    recognition.lang = getLanguageMeta(settingsRef.current.language).speechRecLang;
    recognition.continuous = settingsRef.current.wakeWordEnabled;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      if (isSpeakingRef.current || Date.now() < ignoreRecognitionUntilRef.current) {
        return;
      }

      const idx = event.results.length - 1;
      const res = event.results[idx];
      const transcript = res[0]?.transcript ?? '';
      setLastTranscript(transcript);

      if (res.isFinal && transcript.trim()) {
        const clean = transcript.trim();
        if (settingsRef.current.wakeWordEnabled) {
          const wakeRegex =
            /(?:^|\b)(?:(?:hi|hii|hey|hello|ok|okay)\s+)?nik(?:i|ki|ky|ey)\b[,\s.!?]*|(?:हाय|हेलो|हैलो|हे)?\s*निकी[,\s।!?]*/i;
          if (wakeRegex.test(clean)) {
            const stripped = clean.replace(wakeRegex, '').trim();
            if (stripped.length > 0) {
              awaitingFollowUpUntilRef.current = 0;
              setActiveSection('home');
              void processInstruction(stripped);
            } else {
              handleWakeWordTriggered(clean);
            }
          } else if (Date.now() < awaitingFollowUpUntilRef.current) {
            awaitingFollowUpUntilRef.current = 0;
            void processInstruction(clean);
          }
        } else {
          stopListening();
          void processInstruction(clean);
        }
      }
    };

    recognition.onerror = (ev) => {
      if (ev.error === 'no-speech' && wakeArmedRef.current && settingsRef.current.wakeWordEnabled) {
        return;
      }
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        stopListening();
        showToast('Microphone permission denied. Allow microphone access to use "Hi NIKI".');
        return;
      }
      if (!wakeArmedRef.current || !settingsRef.current.wakeWordEnabled) {
        stopListening();
        if (ev.error !== 'aborted') {
          showToast(`Speech recognition status: ${ev.error}`);
        }
      }
    };

    recognition.onend = () => {
      if (
        wakeArmedRef.current &&
        settingsRef.current.wakeWordEnabled &&
        !settingsRef.current.listeningMasterDisabled
      ) {
        if (restartTimerRef.current !== null) {
          window.clearTimeout(restartTimerRef.current);
        }
        restartTimerRef.current = window.setTimeout(() => {
          restartTimerRef.current = null;
          if (
            wakeArmedRef.current &&
            settingsRef.current.wakeWordEnabled &&
            !settingsRef.current.listeningMasterDisabled
          ) {
            launchSpeechRecognition();
          }
        }, 300);
      } else {
        stopListening();
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      // Ignore duplicate start race
    }
  }, [handleWakeWordTriggered, processInstruction, showToast, stopListening]);

  const startListening = useCallback(
    async (forceWakeArmed?: boolean) => {
      if (settingsRef.current.listeningMasterDisabled) {
        showToast('Microphone listening is disabled in Privacy & Security.');
        return;
      }

      if (!isSpeechRecognitionSupported()) {
        showToast('Web Speech Recognition is unavailable in this browser. Use the written command input.');
        return;
      }

      wakeArmedRef.current = forceWakeArmed ?? settingsRef.current.wakeWordEnabled;

      try {
        if (!micStreamRef.current && navigator.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: settingsRef.current.noiseReductionEnabled,
            },
          });
          micStreamRef.current = stream;
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          src.connect(analyser);
          const buf = new Uint8Array(analyser.frequencyBinCount);
          const updateMeter = () => {
            analyser.getByteTimeDomainData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i++) {
              const v = (buf[i] - 128) / 128;
              sum += v * v;
            }
            setAudioLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4));
            levelRafRef.current = requestAnimationFrame(updateMeter);
          };
          updateMeter();
        }

        launchSpeechRecognition();
      } catch (err) {
        stopListening();
        showToast(err instanceof Error ? err.message : 'Unable to start microphone.');
      }
    },
    [launchSpeechRecognition, showToast, stopListening]
  );

  const toggleListening = useCallback(async () => {
    if (isListening) {
      stopListening();
      return;
    }
    await startListening();
  }, [isListening, startListening, stopListening]);

  const handleToggleWakeWord = useCallback(async () => {
    if (vault.settings.listeningMasterDisabled) {
      showToast('Re-enable microphone listening first before arming "Hi NIKI" Wake Mode.');
      return;
    }

    const nextEnabled = !vault.settings.wakeWordEnabled;
    setVault((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        wakeWordEnabled: nextEnabled,
      },
    }));

    if (nextEnabled) {
      appendLog('voice', '"Hi NIKI" Wake Mode Armed', 'Listening for "Hi NIKI" or "Hello NIKI"');
      showToast('"Hi NIKI" Wake Mode armed — say "Hi NIKI" anytime while open.');
      if (!isListening) {
        await startListening(true);
      } else {
        wakeArmedRef.current = true;
      }
    } else {
      appendLog('voice', '"Hi NIKI" Wake Mode Disarmed', 'Continuous wake listening turned off');
      if (isListening) {
        stopListening();
      }
    }
  }, [
    appendLog,
    isListening,
    showToast,
    startListening,
    stopListening,
    vault.settings.listeningMasterDisabled,
    vault.settings.wakeWordEnabled,
  ]);

  // Auto-arm "Hi NIKI" listening on installed phone/PWA launch when owner enabled Wake Mode & mic is granted
  useEffect(() => {
    if (
      !vault.settings.wakeWordEnabled ||
      vault.settings.listeningMasterDisabled ||
      !isSpeechRecognitionSupported() ||
      isListening
    ) {
      return;
    }

    let cancelled = false;
    const autoArmIfPermitted = async () => {
      try {
        if (navigator.permissions?.query) {
          const status = await navigator.permissions.query({
            name: 'microphone' as PermissionName,
          });
          if (!cancelled && status.state === 'granted') {
            await startListening(true);
          }
        }
      } catch {
        // Fallback: browser requires manual tap if Permissions API is unavailable
      }
    };
    void autoArmIfPermitted();
    return () => {
      cancelled = true;
    };
    // Only check on startup or when wakeWordEnabled/master switch flips
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vault.settings.wakeWordEnabled, vault.settings.listeningMasterDisabled]);

  const handleToggleMasterMic = useCallback(() => {
    const nextDisabled = !vault.settings.listeningMasterDisabled;
    if (nextDisabled) {
      stopListening();
    }
    setVault((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        listeningMasterDisabled: nextDisabled,
        wakeWordEnabled: nextDisabled ? false : prev.settings.wakeWordEnabled,
      },
    }));
    appendLog(
      'security',
      nextDisabled ? 'Listening Disabled Completely' : 'Microphone Listening Enabled',
      nextDisabled ? 'Master kill-switch engaged by owner' : 'Owner re-enabled microphone access'
    );
  }, [appendLog, stopListening, vault.settings.listeningMasterDisabled]);

  const handleConfirmPendingAction = (messageId: string, action: PendingCommandAction) => {
    const run = () => {
      setVault((prev) => ({
        ...prev,
        chatHistory: prev.chatHistory.map((m) =>
          m.id === messageId ? { ...m, actionExecuted: true } : m
        ),
      }));
      executeCommandAction(action);
    };

    if (action.requiresBiometricOrPin) {
      requestSensitiveAuth(
        'Security Authorization Required',
        'Voice recognition alone cannot authorize security or account-changing tasks. Verify with PIN or Biometric.',
        run
      );
    } else {
      run();
    }
  };

  const activeNavLabel = NAV_SECTIONS.find((s) => s.id === activeSection)?.label || 'Home';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#060B18] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 clean zones */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#0B132B]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveSection('home')}
          className="text-lg font-bold tracking-tight text-blue-950 dark:text-white font-display whitespace-nowrap shrink-0"
        >
          NIKI
        </button>

        {/* Zone 2: Concise single-line desktop nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => setActiveSection('home')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'home' ? 'text-blue-900 dark:text-sky-400 font-semibold' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('voice-gallery')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'voice-gallery' ? 'text-blue-900 dark:text-sky-400 font-semibold' : ''
            }`}
          >
            Voice Gallery
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('call-manager')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'call-manager' ? 'text-blue-900 dark:text-sky-400 font-semibold' : ''
            }`}
          >
            Calls
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('file-reader')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'file-reader' ? 'text-blue-900 dark:text-sky-400 font-semibold' : ''
            }`}
          >
            Files
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('settings')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'settings' ? 'text-blue-900 dark:text-sky-400 font-semibold' : ''
            }`}
          >
            Android Blueprint
          </button>
        </nav>

        {/* Mobile current view title */}
        <span className="md:hidden text-sm font-semibold text-slate-900 dark:text-white truncate">
          {activeNavLabel}
        </span>

        {/* Zone 3: 1 Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() =>
              vault.busyMode.enabled
                ? deactivateBusyMode()
                : activateBusyMode(vault.busyMode.activePreset, vault.busyMode.durationMinutes)
            }
            className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              vault.busyMode.enabled
                ? 'bg-violet-600 hover:bg-violet-500 text-white'
                : 'bg-blue-900 hover:bg-blue-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white'
            }`}
          >
            {vault.busyMode.enabled ? `${vault.busyMode.activePreset} Busy On` : 'Enable Busy Mode'}
          </button>
        </div>
      </header>

      {/* Main Workspace: Desktop 12-Section Sidebar + Responsive Content */}
      <div className="flex-1 flex max-w-[1440px] w-full mx-auto">
        <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-slate-200 dark:border-slate-800/80 p-4 space-y-1">
          {NAV_SECTIONS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl text-left text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-900 dark:bg-violet-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0F1A36] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 pb-24 lg:pb-8">
          {toastMessage && (
            <div
              role="status"
              className="mb-5 rounded-xl bg-blue-950 text-white border border-sky-400/40 px-4 py-3 text-xs flex items-center justify-between gap-3"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
                {toastMessage}
              </span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="text-slate-300 hover:text-white"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeSection === 'home' && (
            <HomeSection
              owner={vault.owner}
              ownerAuthenticated={ownerAuthenticated}
              voiceSamples={vault.voiceSamples}
              busyMode={vault.busyMode}
              settings={vault.settings}
              isListening={isListening}
              isSpeaking={isSpeaking}
              audioLevel={audioLevel}
              lastTranscript={lastTranscript}
              recentMessages={vault.chatHistory}
              onToggleListening={toggleListening}
              onToggleWakeWord={handleToggleWakeWord}
              onStopSpeaking={handleStopSpeaking}
              onToggleMasterMic={handleToggleMasterMic}
              onSubmitCommand={processInstruction}
              onNavigate={setActiveSection}
              onUpdateSettings={(updated: Partial<AppSettings>) => {
                setVault((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, ...updated },
                }));
              }}
            />
          )}

          {activeSection === 'voice-gallery' && (
            <VoiceGallerySection
              owner={vault.owner}
              voiceSamples={vault.voiceSamples}
              ownerAuthenticated={ownerAuthenticated}
              thresholdPercent={vault.settings.voiceThreshold}
              onUpdateOwner={(updated: Partial<OwnerProfile>) => {
                setVault((prev) => ({
                  ...prev,
                  owner: { ...prev.owner, ...updated },
                }));
                appendLog('auth', 'Owner Profile Updated', 'Updated owner contact details');
              }}
              onUpdatePin={async (newPin: string) => {
                const hashed = await hashPin(newPin);
                setVault((prev) => ({
                  ...prev,
                  owner: { ...prev.owner, pinHash: hashed },
                }));
                appendLog('security', 'Security PIN Changed', 'Owner PIN hash updated locally');
                showToast('Security PIN updated.');
              }}
              onAddVoiceSample={(sample: VoiceSample) => {
                setVault((prev) => {
                  const nextSamples = [sample, ...prev.voiceSamples];
                  return {
                    ...prev,
                    voiceSamples: nextSamples,
                    owner: {
                      ...prev.owner,
                      voiceProfileStatus: nextSamples.length >= 3 ? 'enrolled' : 'partial',
                    },
                  };
                });
                appendLog('auth', 'Voice Sample Recorded', `${sample.label} (${sample.durationSec}s)`);
                showToast('Voice sample saved to My Voice Gallery.');
              }}
              onDeleteVoiceSample={(id: string) => {
                setVault((prev) => {
                  const nextSamples = prev.voiceSamples.filter((s) => s.id !== id);
                  return {
                    ...prev,
                    voiceSamples: nextSamples,
                    owner: {
                      ...prev.owner,
                      voiceProfileStatus:
                        nextSamples.length === 0
                          ? 'unregistered'
                          : nextSamples.length >= 3
                          ? 'enrolled'
                          : 'partial',
                    },
                  };
                });
                appendLog('auth', 'Voice Sample Deleted', `Removed sample ${id}`);
                showToast('Voice sample deleted.');
              }}
              onReRegisterProfile={() => {
                setVault((prev) => ({
                  ...prev,
                  voiceSamples: [],
                  owner: { ...prev.owner, voiceProfileStatus: 'unregistered' },
                }));
                setOwnerAuthenticated(false);
                appendLog('auth', 'Voice Profile Reset', 'Ready for fresh voice sample enrollment');
                showToast('Voice profile cleared for re-registration.');
              }}
              onVerificationResult={(result: VoiceVerificationResult) => {
                setOwnerAuthenticated(result.matched);
                appendLog(
                  'auth',
                  result.matched ? 'Owner Voice Verified' : 'Voice Verification Mismatch',
                  result.note,
                  result.matched ? 'completed' : 'blocked'
                );
                speakResponse(
                  result.matched
                    ? `Welcome back ${vault.owner.name.split(' ')[0]}. Your voice matched with ${result.similarityScore} percent similarity.`
                    : `Voice similarity was ${result.similarityScore} percent, below threshold.`
                );
              }}
              requestSensitiveAuth={requestSensitiveAuth}
            />
          )}

          {activeSection === 'ai-chat' && (
            <ChatSection
              messages={vault.chatHistory}
              ownerName={vault.owner.name}
              isListening={isListening}
              isProcessing={isProcessing}
              isSpeaking={isSpeaking}
              offlineMode={vault.settings.offlineMode}
              listeningMasterDisabled={vault.settings.listeningMasterDisabled}
              onSendMessage={processInstruction}
              onToggleListening={toggleListening}
              onStopSpeaking={handleStopSpeaking}
              onSpeakMessage={speakResponse}
              onConfirmAction={handleConfirmPendingAction}
              onClearHistory={() => {
                setVault((prev) => ({
                  ...prev,
                  chatHistory: DEFAULT_VAULT_STATE.chatHistory,
                }));
              }}
            />
          )}

          {activeSection === 'call-manager' && (
            <CallManagerSection
              contacts={vault.contacts}
              callHistory={vault.callHistory}
              busyMode={vault.busyMode}
              activeIncomingCall={activeIncomingCall}
              activeOngoingCall={activeOngoingCall}
              onSimulateIncomingCall={(contactName, phone) => {
                setActiveIncomingCall({ contactName, phone });
                appendLog('call', 'Incoming Call Detected', `${contactName} (${phone})`);
                speakResponse(`Incoming call from ${contactName}.`);
              }}
              onAnswerCall={() => {
                if (!activeIncomingCall) return;
                setActiveOngoingCall({ ...activeIncomingCall, startedAt: Date.now() });
                appendLog('call', 'Call Answered', activeIncomingCall.contactName);
                setActiveIncomingCall(null);
              }}
              onRejectCall={(sendAutoSms) => {
                if (!activeIncomingCall) return;
                const autoMsg = sendAutoSms
                  ? vault.busyMode.customMessages[vault.busyMode.activePreset]
                  : undefined;
                setVault((prev) => ({
                  ...prev,
                  callHistory: [
                    {
                      id: `call-${Date.now()}`,
                      contactName: activeIncomingCall.contactName,
                      phone: activeIncomingCall.phone,
                      direction: 'rejected',
                      timestamp: new Date().toISOString(),
                      durationSec: 0,
                      autoResponded: sendAutoSms,
                      responseMessage: autoMsg,
                    },
                    ...prev.callHistory,
                  ],
                }));
                appendLog(
                  'call',
                  sendAutoSms ? 'Call Rejected + Busy SMS' : 'Call Rejected',
                  activeIncomingCall.contactName
                );
                setActiveIncomingCall(null);
              }}
              onEndOngoingCall={() => {
                if (!activeOngoingCall) return;
                const durationSec = Math.max(
                  1,
                  Math.round((Date.now() - activeOngoingCall.startedAt) / 1000)
                );
                setVault((prev) => ({
                  ...prev,
                  callHistory: [
                    {
                      id: `call-${Date.now()}`,
                      contactName: activeOngoingCall.contactName,
                      phone: activeOngoingCall.phone,
                      direction: 'outgoing',
                      timestamp: new Date().toISOString(),
                      durationSec,
                    },
                    ...prev.callHistory,
                  ],
                }));
                setActiveOngoingCall(null);
              }}
              onPlaceOutgoingCall={placeOutgoingCall}
              onSendSms={(name, phone, msg) => {
                appendLog('call', 'SMS Response Sent', `To ${name} (${phone}): "${msg}"`);
                showToast(`SMS response sent to ${name}.`);
              }}
              onToggleBusyMode={() =>
                vault.busyMode.enabled
                  ? deactivateBusyMode()
                  : activateBusyMode(vault.busyMode.activePreset, vault.busyMode.durationMinutes)
              }
            />
          )}

          {activeSection === 'whatsapp' && (
            <WhatsAppSection
              notifications={vault.whatsappNotifications}
              onReadAloud={(item: WhatsAppNotificationItem) => {
                setVault((prev) => ({
                  ...prev,
                  whatsappNotifications: prev.whatsappNotifications.map((n) =>
                    n.id === item.id ? { ...n, readAloud: true } : n
                  ),
                }));
                const text = `WhatsApp message from ${item.senderName}: ${item.messageText}`;
                appendLog('whatsapp', 'Read WhatsApp Notification', item.senderName);
                speakResponse(text, /[\u0900-\u097F]/.test(item.messageText) ? 'hi' : 'en');
              }}
              onReplyNotification={(id, replyText) => {
                const target = vault.whatsappNotifications.find((n) => n.id === id);
                setVault((prev) => ({
                  ...prev,
                  whatsappNotifications: prev.whatsappNotifications.map((n) =>
                    n.id === id ? { ...n, replied: true, replyText } : n
                  ),
                }));
                appendLog(
                  'whatsapp',
                  'WhatsApp Notification Reply',
                  `To ${target?.senderName ?? 'Contact'}: "${replyText}"`
                );
                showToast(`Reply sent to ${target?.senderName ?? 'sender'}.`);
              }}
              onOpenAttachmentInReader={(doc: ParsedDocument) => {
                setDocuments((prev) => {
                  const exists = prev.some((d) => d.id === doc.id);
                  return exists ? prev : [doc, ...prev];
                });
                setActiveDocId(doc.id);
                setActiveSection('file-reader');
                appendLog('whatsapp', 'Opened WhatsApp Attachment', doc.name);
              }}
              onAddSimulatedNotification={(item: WhatsAppNotificationItem) => {
                setVault((prev) => ({
                  ...prev,
                  whatsappNotifications: [item, ...prev.whatsappNotifications],
                }));
                appendLog('whatsapp', 'WhatsApp Notification Received', `From ${item.senderName}`);
              }}
            />
          )}

          {activeSection === 'file-reader' && (
            <FileReaderSection
              documents={documents}
              activeDocId={activeDocId}
              offlineMode={vault.settings.offlineMode}
              isSpeaking={isSpeaking}
              isPaused={isPaused}
              onSelectDoc={setActiveDocId}
              onAddDoc={(doc) => {
                setDocuments((prev) => [doc, ...prev]);
                setActiveDocId(doc.id);
              }}
              onUpdateDoc={(updatedDoc) => {
                setDocuments((prev) =>
                  prev.map((d) => (d.id === updatedDoc.id ? updatedDoc : d))
                );
              }}
              onSpeakText={speakResponse}
              onPauseSpeech={() => {
                pauseSpeaking();
                setIsPaused(true);
              }}
              onResumeSpeech={() => {
                resumeSpeaking();
                setIsPaused(false);
              }}
              onStopSpeech={handleStopSpeaking}
              onLogTask={(action, detail) => appendLog('file', action, detail)}
            />
          )}

          {activeSection === 'busy-mode' && (
            <BusyModeSection
              busyMode={vault.busyMode}
              callHistory={vault.callHistory}
              onUpdateBusyMode={(updated: Partial<BusyModeConfig>) => {
                setVault((prev) => ({
                  ...prev,
                  busyMode: { ...prev.busyMode, ...updated },
                }));
              }}
              onActivateBusyMode={activateBusyMode}
              onDeactivateBusyMode={deactivateBusyMode}
            />
          )}

          {activeSection === 'contacts' && (
            <ContactsSection
              contacts={vault.contacts}
              onAddContact={(contact) => {
                const item: Contact = { ...contact, id: `c-${Date.now()}` };
                setVault((prev) => ({ ...prev, contacts: [item, ...prev.contacts] }));
                appendLog('call', 'Contact Added', `${item.name} (${item.phone})`);
              }}
              onDeleteContact={(id) => {
                setVault((prev) => ({
                  ...prev,
                  contacts: prev.contacts.filter((c) => c.id !== id),
                }));
              }}
              onToggleFavorite={(id) => {
                setVault((prev) => ({
                  ...prev,
                  contacts: prev.contacts.map((c) =>
                    c.id === id ? { ...c, favorite: !c.favorite } : c
                  ),
                }));
              }}
              onCallContact={(contact) => {
                setActiveSection('call-manager');
                placeOutgoingCall(contact.name, contact.phone);
              }}
            />
          )}

          {activeSection === 'task-history' && (
            <TaskHistorySection
              logs={vault.taskLogs}
              onClearLogs={() => {
                setVault((prev) => ({ ...prev, taskLogs: [] }));
                showToast('Activity logs cleared.');
              }}
              requestSensitiveAuth={requestSensitiveAuth}
            />
          )}

          {activeSection === 'permissions' && (
            <PermissionsSection
              permissions={vault.permissions}
              onTogglePermission={(id) => {
                setVault((prev) => ({
                  ...prev,
                  permissions: prev.permissions.map((p) =>
                    p.id === id ? { ...p, granted: !p.granted } : p
                  ),
                }));
              }}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsSection
              settings={vault.settings}
              onUpdateSettings={(updated: Partial<AppSettings>) => {
                setVault((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, ...updated },
                }));
              }}
              onTestVoice={(overrideProfile) => {
                const langMeta = getLanguageMeta(vault.settings.language);
                speakResponse(langMeta.sampleGreeting, undefined, overrideProfile);
              }}
            />
          )}

          {activeSection === 'privacy' && (
            <PrivacySecuritySection
              owner={vault.owner}
              voiceSamples={vault.voiceSamples}
              settings={vault.settings}
              onToggleMasterMic={handleToggleMasterMic}
              onToggleConfirmSensitive={() => {
                setVault((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    requireConfirmSensitive: !prev.settings.requireConfirmSensitive,
                  },
                }));
              }}
              onWipeVoiceSamples={() => {
                setVault((prev) => ({
                  ...prev,
                  voiceSamples: [],
                  owner: { ...prev.owner, voiceProfileStatus: 'unregistered' },
                }));
                setOwnerAuthenticated(false);
                appendLog('security', 'Voice Templates Wiped', 'Deleted all local voice samples');
                showToast('All local voice samples deleted.');
              }}
              onFactoryReset={() => {
                resetVaultStorage();
                setVault(DEFAULT_VAULT_STATE);
                setOwnerAuthenticated(false);
                showToast('All local NIKI vault data erased.');
              }}
              requestSensitiveAuth={requestSensitiveAuth}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Thumb-Zone Navigation Bar (<= 15% viewport height with header) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-[#0B132B]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center"
      >
        {[
          { id: 'home' as SectionId, label: 'Home', icon: Home },
          { id: 'ai-chat' as SectionId, label: 'Chat', icon: Bot },
          { id: 'call-manager' as SectionId, label: 'Calls', icon: Phone },
          { id: 'file-reader' as SectionId, label: 'Files', icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveSection(tab.id);
                setMobileMenuOpen(false);
              }}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                active
                  ? 'text-blue-900 dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            mobileMenuOpen ? 'text-violet-500' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span>Modules</span>
        </button>
      </nav>

      {/* Mobile Full 12-Section Bottom Sheet */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-[#0F1A36] border-t border-slate-200 dark:border-slate-800 p-5 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                All NIKI Modules
              </h3>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500"
                aria-label="Close modules drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_SECTIONS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left text-xs font-medium flex items-center gap-2.5 ${
                      active
                        ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/40 text-blue-950 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-sky-500" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Second-Factor PIN / Biometric Verification Modal */}
      <PinVerificationModal
        isOpen={pinModal.isOpen}
        title={pinModal.title}
        description={pinModal.description}
        storedPinHash={vault.owner.pinHash}
        biometricEnabled={vault.owner.biometricEnabled}
        onSuccess={() => pinModal.onSuccess()}
        onCancel={() => setPinModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
