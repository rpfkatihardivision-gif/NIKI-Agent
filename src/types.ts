export type SectionId =
  | 'home'
  | 'voice-gallery'
  | 'ai-chat'
  | 'call-manager'
  | 'whatsapp'
  | 'file-reader'
  | 'busy-mode'
  | 'contacts'
  | 'task-history'
  | 'permissions'
  | 'settings'
  | 'privacy';

export type AssistantLanguage =
  | 'bilingual'
  | 'en'
  | 'hi'
  | 'hinglish'
  | 'bn'
  | 'mr'
  | 'ta'
  | 'te'
  | 'gu'
  | 'pa';

export type VoiceGender = 'female' | 'male';

export type VoiceProfileId =
  | 'kore'
  | 'zephyr'
  | 'aoede'
  | 'leda'
  | 'puck'
  | 'charon'
  | 'fenrir'
  | 'orus';

export interface OwnerProfile {
  name: string;
  mobile: string;
  email: string;
  pinHash: string;
  biometricEnabled: boolean;
  registeredAt: string;
  voiceProfileStatus: 'unregistered' | 'partial' | 'enrolled';
}

export interface VoiceSample {
  id: string;
  label: string;
  phrase: string;
  language: 'en' | 'hi';
  recordedAt: string;
  durationSec: number;
  spectralVector: number[];
  pitchHz: number;
  energyRms: number;
  audioDataUrl?: string;
}

export interface VoiceVerificationResult {
  matched: boolean;
  similarityScore: number;
  threshold: number;
  pitchDeltaHz: number;
  verifiedAt: string;
  note: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  relation: string;
  favorite: boolean;
  whatsappEnabled: boolean;
}

export interface CallRecord {
  id: string;
  contactName: string;
  phone: string;
  direction: 'incoming' | 'outgoing' | 'missed' | 'rejected';
  timestamp: string;
  durationSec: number;
  autoResponded?: boolean;
  responseMessage?: string;
}

export interface WhatsAppNotificationItem {
  id: string;
  senderName: string;
  senderPhone: string;
  messageText: string;
  receivedAt: string;
  readAloud: boolean;
  replied: boolean;
  replyText?: string;
  attachment?: {
    fileName: string;
    fileType: 'PDF' | 'DOCX' | 'TXT';
    sizeLabel: string;
    content: string;
  };
}

export interface ParsedDocument {
  id: string;
  name: string;
  format: 'TXT' | 'PDF' | 'DOCX' | 'RTF' | 'CSV';
  sizeBytes: number;
  loadedAt: string;
  paragraphs: string[];
  rawText: string;
  summary?: {
    summary: string;
    keyPoints: string[];
    actionItems: string[];
  };
  translatedText?: string;
  translatedLang?: string;
}

export type BusyModePreset = 'Office' | 'Meeting' | 'Personal' | 'Driving' | 'Custom';

export interface BusyModeConfig {
  enabled: boolean;
  activePreset: BusyModePreset;
  durationMinutes: number;
  startedAt: string | null;
  endsAt: string | null;
  scheduleEnabled: boolean;
  scheduleStart: string;
  scheduleEnd: string;
  autoSmsConsent: boolean;
  whatsappReplyConsent: boolean;
  customMessages: Record<BusyModePreset, string>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'niki';
  text: string;
  timestamp: string;
  language: 'en' | 'hi';
  mode: 'online' | 'offline';
  intent?: string;
  pendingAction?: PendingCommandAction;
  actionExecuted?: boolean;
}

export interface PendingCommandAction {
  id: string;
  intent: string;
  label: string;
  targetName?: string;
  targetPhone?: string;
  messageBody?: string;
  busyModeType?: BusyModePreset;
  targetSection?: SectionId;
  requiresBiometricOrPin?: boolean;
}

export interface TaskLogEntry {
  id: string;
  timestamp: string;
  category: 'voice' | 'auth' | 'call' | 'whatsapp' | 'file' | 'busy-mode' | 'security';
  action: string;
  detail: string;
  status: 'completed' | 'blocked' | 'pending' | 'offline';
  mode: 'online' | 'offline';
}

export interface PermissionItem {
  id: string;
  androidPermission: string;
  title: string;
  purpose: string;
  category: 'Voice & Audio' | 'Calls & SMS' | 'Notifications' | 'Files & Background';
  granted: boolean;
  androidLimitation: string;
}

export interface AppSettings {
  language: AssistantLanguage;
  wakeWordEnabled: boolean;
  listeningMasterDisabled: boolean;
  offlineMode: boolean;
  ttsEnabled: boolean;
  ttsEngine: 'neural' | 'device';
  ttsGender: VoiceGender;
  ttsVoiceProfile: VoiceProfileId;
  ttsRate: number;
  ttsPitch: number;
  ttsVoiceURI: string;
  darkMode: boolean;
  batteryOptimizationIgnored: boolean;
  foregroundServiceNotification: boolean;
  noiseReductionEnabled: boolean;
  requireConfirmSensitive: boolean;
  voiceThreshold: number;
}
