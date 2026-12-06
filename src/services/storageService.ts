import {
  AppSettings,
  BusyModeConfig,
  CallRecord,
  ChatMessage,
  Contact,
  OwnerProfile,
  PermissionItem,
  TaskLogEntry,
  VoiceSample,
  WhatsAppNotificationItem,
} from '../types';

const STORAGE_KEY = 'niki_assistant_vault_v1';

export async function hashPin(pin: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(`niki-salt-${pin}`);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `pin-${pin}`;
}

export interface NikiVaultState {
  owner: OwnerProfile;
  voiceSamples: VoiceSample[];
  contacts: Contact[];
  callHistory: CallRecord[];
  whatsappNotifications: WhatsAppNotificationItem[];
  busyMode: BusyModeConfig;
  chatHistory: ChatMessage[];
  taskLogs: TaskLogEntry[];
  permissions: PermissionItem[];
  settings: AppSettings;
}

export const DEFAULT_PERMISSIONS: PermissionItem[] = [
  {
    id: 'perm-mic',
    androidPermission: 'android.permission.RECORD_AUDIO',
    title: 'Microphone & Voice Activation',
    purpose: 'Captures owner voice samples, speaker verification tests, and spoken commands.',
    category: 'Voice & Audio',
    granted: true,
    androidLimitation: 'Requires foreground service notification on Android 10+ when listening in background.',
  },
  {
    id: 'perm-contacts',
    androidPermission: 'android.permission.READ_CONTACTS',
    title: 'Phone Contacts Lookup',
    purpose: 'Identifies callers by name and resolves voice commands such as "NIKI, call Rahul".',
    category: 'Calls & SMS',
    granted: true,
    androidLimitation: 'Read-only contact access; NIKI never uploads contacts to external servers.',
  },
  {
    id: 'perm-call-phone',
    androidPermission: 'android.permission.CALL_PHONE + TelecomManager',
    title: 'Outgoing & Incoming Call Control',
    purpose: 'Initiates voice-commanded calls and handles answer/reject actions where OEM permits.',
    category: 'Calls & SMS',
    granted: true,
    androidLimitation:
      'Android 10+ restricts unrestricted call answering to the system Default Dialer or RoleManager CALL_SCREENING role; behavior varies by OEM.',
  },
  {
    id: 'perm-call-log',
    androidPermission: 'android.permission.READ_CALL_LOG',
    title: 'Missed Call History',
    purpose: 'Logs missed and rejected calls during Busy Mode for owner follow-up.',
    category: 'Calls & SMS',
    granted: true,
    androidLimitation: 'Google Play restricts READ_CALL_LOG to default phone/assistant handlers.',
  },
  {
    id: 'perm-sms',
    androidPermission: 'android.permission.SEND_SMS',
    title: 'Busy Mode SMS Auto-Response',
    purpose: 'Sends owner-approved callback SMS messages when Busy Mode is active.',
    category: 'Calls & SMS',
    granted: false,
    androidLimitation: 'Never dispatches automated SMS without explicit owner consent and confirmation.',
  },
  {
    id: 'perm-notif',
    androidPermission: 'android.service.notification.NotificationListenerService',
    title: 'WhatsApp Notification Listener',
    purpose: 'Reads incoming WhatsApp notification previews aloud and sends RemoteInput quick replies.',
    category: 'Notifications',
    granted: true,
    androidLimitation:
      'Operates strictly via permitted Android notifications; never bypasses WhatsApp end-to-end encryption or local databases.',
  },
  {
    id: 'perm-saf',
    androidPermission: 'Intent.ACTION_OPEN_DOCUMENT (SAF)',
    title: 'Storage Access Framework (Files)',
    purpose: 'Allows user-selected reading of TXT, PDF, DOCX, RTF, and CSV documents.',
    category: 'Files & Background',
    granted: true,
    androidLimitation: 'Scoped to files explicitly picked by the owner; no broad background file scanning.',
  },
  {
    id: 'perm-fg-battery',
    androidPermission: 'FOREGROUND_SERVICE_MICROPHONE + REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    title: 'Foreground Service & Battery Exemption',
    purpose: 'Keeps explicit wake-word listening stable when screen locks with a persistent notification.',
    category: 'Files & Background',
    granted: true,
    androidLimitation: 'User can disable continuous listening completely at any moment.',
  },
  {
    id: 'perm-biometric',
    androidPermission: 'androidx.biometric.BiometricPrompt',
    title: 'Android Biometric / PIN Gate',
    purpose: 'Required second factor for security changes, profile deletion, and sensitive operations.',
    category: 'Voice & Audio',
    granted: true,
    androidLimitation: 'Voice recognition alone is never treated as sufficient for sensitive operations.',
  },
];

export const DEFAULT_VAULT_STATE: NikiVaultState = {
  owner: {
    name: 'Owner',
    mobile: '+91 98765 43210',
    email: '',
    pinHash: '',
    biometricEnabled: true,
    registeredAt: new Date(Date.now() - 86400_000 * 3).toISOString(),
    voiceProfileStatus: 'unregistered',
  },
  voiceSamples: [],
  contacts: [
    {
      id: 'c-1',
      name: 'Rahul Verma',
      phone: '+91 98111 22334',
      relation: 'Colleague',
      favorite: true,
      whatsappEnabled: true,
    },
    {
      id: 'c-2',
      name: 'Priya Nair',
      phone: '+91 98220 55441',
      relation: 'Manager',
      favorite: true,
      whatsappEnabled: true,
    },
    {
      id: 'c-3',
      name: 'Dr. Kavita Mehta',
      phone: '+91 99100 77882',
      relation: 'Family',
      favorite: true,
      whatsappEnabled: true,
    },
    {
      id: 'c-4',
      name: 'Vikram Singh',
      phone: '+91 97654 11229',
      relation: 'Operations',
      favorite: false,
      whatsappEnabled: true,
    },
  ],
  callHistory: [
    {
      id: 'call-1',
      contactName: 'Priya Nair',
      phone: '+91 98220 55441',
      direction: 'missed',
      timestamp: new Date(Date.now() - 2800_000).toISOString(),
      durationSec: 0,
      autoResponded: true,
      responseMessage: 'I am currently in a meeting and will call you back shortly.',
    },
    {
      id: 'call-2',
      contactName: 'Rahul Verma',
      phone: '+91 98111 22334',
      direction: 'outgoing',
      timestamp: new Date(Date.now() - 9400_000).toISOString(),
      durationSec: 184,
    },
  ],
  whatsappNotifications: [
    {
      id: 'wa-1',
      senderName: 'Priya Nair',
      senderPhone: '+91 98220 55441',
      messageText: 'Please review the Q4 Field Operations brief before our 4 PM sync and confirm attendance.',
      receivedAt: new Date(Date.now() - 900_000).toISOString(),
      readAloud: false,
      replied: false,
      attachment: {
        fileName: 'Q4_Field_Operations_Brief.pdf',
        fileType: 'PDF',
        sizeLabel: '42.8 KB',
        content:
          'Operations Briefing: Regional Mobile Readiness & Inspection Schedule for December 2026.\n\nAll field coordinators must confirm roster attendance before 09:30 IST. During active inspection windows, mobile devices should remain in Office or Meeting Busy Mode so incoming non-urgent calls receive an automatic callback SMS.\n\nAction Item 1: Verify biometric access and local voice profiles on handheld devices prior to morning dispatch.',
      },
    },
    {
      id: 'wa-2',
      senderName: 'Rahul Verma',
      senderPhone: '+91 98111 22334',
      messageText: 'Bhai, sham ko 6 baje call karoon kya? Document bhej diya hai.',
      receivedAt: new Date(Date.now() - 2400_000).toISOString(),
      readAloud: true,
      replied: false,
    },
  ],
  busyMode: {
    enabled: false,
    activePreset: 'Office',
    durationMinutes: 45,
    startedAt: null,
    endsAt: null,
    scheduleEnabled: false,
    scheduleStart: '10:00',
    scheduleEnd: '18:00',
    autoSmsConsent: false,
    whatsappReplyConsent: false,
    customMessages: {
      Office: 'I am currently busy at the office and unable to attend your call. I will contact you as soon as possible.',
      Meeting: 'I am currently in a meeting and cannot take calls right now. I will return your call once it concludes.',
      Personal: 'I am taking some personal time right now and will get back to you soon.',
      Driving: 'I am currently driving and keeping my focus on the road. I will call you back once parked safely.',
      Custom: 'I am currently unavailable. Please leave a message and I will respond shortly.',
    },
  },
  chatHistory: [
    {
      id: 'msg-welcome',
      role: 'niki',
      text: 'Hello! I am NIKI, your personal AI assistant. Speak in English or Hindi, test your voice authentication in My Voice Gallery, or ask me to manage calls, WhatsApp notifications, and documents.',
      timestamp: new Date().toISOString(),
      language: 'en',
      mode: 'online',
    },
  ],
  taskLogs: [
    {
      id: 'log-1',
      timestamp: new Date(Date.now() - 3600_000).toISOString(),
      category: 'security',
      action: 'Local Vault Initialized',
      detail: 'Private local workspace ready. Default PIN 1234 set for sensitive action demos.',
      status: 'completed',
      mode: 'offline',
    },
  ],
  permissions: DEFAULT_PERMISSIONS,
  settings: {
    language: 'bilingual',
    wakeWordEnabled: false,
    listeningMasterDisabled: false,
    offlineMode: false,
    ttsEnabled: true,
    ttsEngine: 'neural',
    ttsGender: 'female',
    ttsVoiceProfile: 'kore',
    ttsRate: 1.0,
    ttsPitch: 1.05,
    ttsVoiceURI: '',
    darkMode: true,
    batteryOptimizationIgnored: true,
    foregroundServiceNotification: true,
    noiseReductionEnabled: true,
    requireConfirmSensitive: true,
    voiceThreshold: 78,
  },
};

export function loadVaultState(): NikiVaultState {
  if (typeof window === 'undefined') return DEFAULT_VAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_VAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<NikiVaultState>;
    const parsedOwner = { ...DEFAULT_VAULT_STATE.owner, ...(parsed.owner ?? {}) };
    if (parsedOwner.name === 'Aarav Sharma') parsedOwner.name = 'Owner';
    if (parsedOwner.email === 'aarav.sharma@example.com') parsedOwner.email = '';
    return {
      ...DEFAULT_VAULT_STATE,
      ...parsed,
      owner: parsedOwner,
      busyMode: {
        ...DEFAULT_VAULT_STATE.busyMode,
        ...(parsed.busyMode ?? {}),
        customMessages: {
          ...DEFAULT_VAULT_STATE.busyMode.customMessages,
          ...(parsed.busyMode?.customMessages ?? {}),
        },
      },
      settings: { ...DEFAULT_VAULT_STATE.settings, ...(parsed.settings ?? {}) },
      permissions: parsed.permissions?.length ? parsed.permissions : DEFAULT_PERMISSIONS,
    };
  } catch {
    return DEFAULT_VAULT_STATE;
  }
}

export function saveVaultState(state: NikiVaultState): void {
  if (typeof window === 'undefined') return;
  try {
    // Strip oversized audio data URLs if quota gets tight
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    try {
      const compact: NikiVaultState = {
        ...state,
        voiceSamples: state.voiceSamples.map((s) => ({ ...s, audioDataUrl: undefined })),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota failures silently
    }
  }
}

export function resetVaultStorage(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
}
