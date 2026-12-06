export interface BlueprintTab {
  id: string;
  label: string;
  fileName: string;
  content: string;
}

export const ANDROID_BLUEPRINT_TABS: BlueprintTab[] = [
  {
    id: 'structure',
    label: 'Architecture & Folder Tree',
    fileName: 'ARCHITECTURE.md',
    content: `NIKI – Personal AI Assistant (Android 10+ Modular Architecture)

niki_assistant/
├── lib/
│   ├── main.dart                         # App entry, Navy/Violet theme, 12-module router
│   ├── core/
│   │   ├── database/niki_db.dart         # Encrypted SQLite (sqflite_sqlcipher) local vault
│   │   └── security/biometric_gate.dart  # Second-factor Biometric/PIN verification
│   ├── services/
│   │   ├── niki_native_bridge.dart       # Flutter MethodChannel <-> Kotlin native bridge
│   │   ├── voice_auth_service.dart       # MFCC/TFLite speaker verification + cosine match
│   │   ├── speech_engine.dart            # Offline/Online SpeechRecognizer + TTS (EN/HI)
│   │   ├── command_processor.dart        # Local intent parser + Gemini cloud fallback
│   │   ├── busy_mode_service.dart        # Presets, timer, schedule, consent-gated SMS
│   │   └── file_reader_service.dart      # SAF picker + TXT/PDF/DOCX/RTF/CSV reader
│   └── ui/screens/                       # 12 dashboard screens + Home Mic Orb
└── android/app/src/main/
    ├── AndroidManifest.xml               # Scoped permissions, Role & Listener declarations
    └── kotlin/com/niki/assistant/
        ├── MainActivity.kt               # MethodChannel dispatcher, Telecom & SAF bridge
        ├── NikiForegroundVoiceService.kt # Explicit-consent foreground mic + wake word
        ├── NikiCallScreeningService.kt   # Android 10+ CallScreeningService + Caller ID TTS
        └── NikiNotificationListener.kt   # WhatsApp notification reader + RemoteInput reply`,
  },
  {
    id: 'flutter',
    label: 'Flutter Source (Dart)',
    fileName: 'lib/services/niki_native_bridge.dart',
    content: `import 'package:flutter/services.dart';

class NikiNativeBridge {
  static const MethodChannel _channel = MethodChannel('com.niki.assistant/native');

  static Future<bool> startVoiceForegroundService({required bool wakeWordEnabled}) async {
    return await _channel.invokeMethod<bool>('startVoiceService', {
          'wakeWordEnabled': wakeWordEnabled,
        }) ??
        false;
  }

  static Future<void> stopVoiceForegroundService() async {
    await _channel.invokeMethod<void>('stopVoiceService');
  }

  static Future<bool> placeCall(String phoneNumber) async {
    return await _channel.invokeMethod<bool>('placeCall', {'phone': phoneNumber}) ?? false;
  }

  static Future<bool> answerIncomingCall() async {
    // Supported only when NIKI holds RoleManager.ROLE_DIALER or OEM permits TelecomManager.acceptRingingCall()
    return await _channel.invokeMethod<bool>('answerCall') ?? false;
  }

  static Future<bool> rejectIncomingCall() async {
    return await _channel.invokeMethod<bool>('rejectCall') ?? false;
  }

  static Future<bool> sendConfirmedSms({
    required String phone,
    required String message,
    required bool ownerConfirmed,
  }) async {
    if (!ownerConfirmed) return false;
    return await _channel.invokeMethod<bool>('sendSms', {
          'phone': phone,
          'message': message,
        }) ??
        false;
  }

  static Future<bool> replyWhatsAppNotification({
    required String notificationKey,
    required String replyText,
    required bool ownerConfirmed,
  }) async {
    if (!ownerConfirmed) return false;
    return await _channel.invokeMethod<bool>('replyWhatsAppNotification', {
          'key': notificationKey,
          'replyText': replyText,
        }) ??
        false;
  }

  static Future<String?> pickDocumentViaSaf() async {
    return await _channel.invokeMethod<String>('pickDocumentSaf');
  }

  static Future<bool> authenticateBiometric(String reason) async {
    return await _channel.invokeMethod<bool>('authenticateBiometric', {'reason': reason}) ?? false;
  }
}`,
  },
  {
    id: 'kotlin-calls',
    label: 'Kotlin Call & Foreground Service',
    fileName: 'NikiCallScreeningService.kt',
    content: `package com.niki.assistant

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.telecom.Call
import android.telecom.CallScreeningService
import androidx.core.app.NotificationCompat
import java.util.Locale

class NikiCallScreeningService : CallScreeningService() {
    override fun onScreenCall(callDetails: Call.Details) {
        val number = callDetails.handle?.schemeSpecificPart ?: "Unknown"
        val broadcast = Intent("com.niki.assistant.INCOMING_CALL").apply {
            putExtra("phone", number)
        }
        sendBroadcast(broadcast)

        val response = CallResponse.Builder()
            .setDisallowCall(false)
            .setSkipNotification(false)
            .build()
        respondToCall(callDetails, response)
    }
}

class NikiForegroundVoiceService : Service(), TextToSpeech.OnInitListener {
    private var speechRecognizer: SpeechRecognizer? = null
    private var tts: TextToSpeech? = null
    private val wakeRegex = Regex("""\\b(hi|hello|hey|ok)\\s+niki\\b|हाय\\s*निकी|हेलो\\s*निकी""", RegexOption.IGNORE_CASE)

    override fun onCreate() {
        super.onCreate()
        tts = TextToSpeech(this, this)
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            tts?.language = Locale("en", "IN")
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val channelId = "niki_voice_channel"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "NIKI Voice Activation",
                NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }

        val notification = NotificationCompat.Builder(this, channelId)
            .setContentTitle("NIKI Voice Assistant Active")
            .setContentText("Say \\"Hi NIKI\\" anytime · Listening explicitly enabled")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true)
            .build()

        startForeground(101, notification)
        startWakeWordLoop()
        return START_STICKY
    }

    private fun startWakeWordLoop() {
        speechRecognizer?.destroy()
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this).apply {
            setRecognitionListener(object : RecognitionListener {
                override fun onResults(results: Bundle?) {
                    val spoken = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
                    if (wakeRegex.containsMatchIn(spoken)) {
                        launchNikiAndGreetOwner()
                    } else {
                        startWakeWordLoop()
                    }
                }
                override fun onError(error: Int) { startWakeWordLoop() }
                override fun onReadyForSpeech(params: Bundle?) {}
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
        }
        val recIntent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-IN")
        }
        speechRecognizer?.startListening(recIntent)
    }

    private fun launchNikiAndGreetOwner() {
        // Bring NIKI to foreground on Android 10+ when "Hi NIKI" is heard
        val launchIntent = Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            putExtra("WAKE_TRIGGERED", true)
            putExtra("WAKE_GREETING", "How can NIKI help?")
        }
        startActivity(launchIntent)
        tts?.speak("Hi! How can NIKI help?", TextToSpeech.QUEUE_FLUSH, null, "niki_wake_greet")
    }

    override fun onDestroy() {
        speechRecognizer?.destroy()
        tts?.shutdown()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}`,
  },
  {
    id: 'kotlin-whatsapp',
    label: 'Kotlin WhatsApp Listener',
    fileName: 'NikiNotificationListener.kt',
    content: `package com.niki.assistant

import android.app.RemoteInput
import android.content.Intent
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

class NikiNotificationListener : NotificationListenerService() {
    companion object {
        private const val WHATSAPP_PACKAGE = "com.whatsapp"
        val replyActions = mutableMapOf<String, android.app.Notification.Action>()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName != WHATSAPP_PACKAGE) return
        val extras = sbn.notification.extras
        val sender = extras.getString("android.title") ?: return
        val message = extras.getCharSequence("android.text")?.toString() ?: return

        // Cache permitted RemoteInput reply action without touching WhatsApp DB
        sbn.notification.actions?.firstOrNull { it.remoteInputs?.isNotEmpty() == true }?.let { action ->
            replyActions[sbn.key] = action
        }

        val intent = Intent("com.niki.assistant.WHATSAPP_NOTIFICATION").apply {
            putExtra("key", sbn.key)
            putExtra("sender", sender)
            putExtra("message", message)
        }
        sendBroadcast(intent)
    }

    fun sendNotificationReply(key: String, replyText: String): Boolean {
        val action = replyActions[key] ?: return false
        val remoteInput = action.remoteInputs?.firstOrNull() ?: return false
        val intent = Intent()
        val bundle = Bundle().apply {
            putCharSequence(remoteInput.resultKey, replyText)
        }
        RemoteInput.addResultsToIntent(arrayOf(remoteInput), intent, bundle)
        action.actionIntent.send(this, 0, intent)
        return true
    }
}`,
  },
  {
    id: 'manifest-sql',
    label: 'AndroidManifest & SQLite',
    fileName: 'AndroidManifest.xml + schema.sql',
    content: `<!-- AndroidManifest.xml (Android 10+ / API 29+) -->
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.READ_CONTACTS" />
<uses-permission android:name="android.permission.CALL_PHONE" />
<uses-permission android:name="android.permission.ANSWER_PHONE_CALLS" />
<uses-permission android:name="android.permission.READ_CALL_LOG" />
<uses-permission android:name="android.permission.SEND_SMS" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
<uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />
<uses-permission android:name="android.permission.USE_BIOMETRIC" />

<!-- Local SQLite Vault Schema (Encrypted via SQLCipher) -->
CREATE TABLE owner_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT,
  pin_hash TEXT NOT NULL,
  biometric_enabled INTEGER DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE voice_samples (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  phrase TEXT NOT NULL,
  language TEXT NOT NULL,
  embedding_json TEXT NOT NULL,
  pitch_hz REAL NOT NULL,
  duration_sec REAL NOT NULL,
  recorded_at TEXT NOT NULL
);

CREATE TABLE busy_mode_config (
  preset TEXT PRIMARY KEY,
  custom_message TEXT NOT NULL,
  duration_minutes INTEGER DEFAULT 45,
  auto_sms_consent INTEGER DEFAULT 0
);

CREATE TABLE task_logs (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  mode TEXT NOT NULL,
  created_at TEXT NOT NULL
);`,
  },
  {
    id: 'build-apk',
    label: 'APK Build & Troubleshooting',
    fileName: 'BUILD_AND_TEST.md',
    content: `1. Prerequisites
   - Flutter SDK 3.24+ & Dart 3.5+
   - Android Studio Ladybug / Android SDK API 35 (minSdk 29 for Android 10+)
   - Java 17 JDK

2. Build & Run Debug APK
   flutter pub get
   flutter build apk --debug
   adb install build/app/outputs/flutter-apk/app-debug.apk

3. Generate Signed Release APK
   keytool -genkey -v -keystore ~/niki-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias niki
   # Configure android/key.properties
   flutter build apk --release --split-per-abi
   # Output: build/app/outputs/flutter-apk/app-arm64-v8a-release.apk

4. Testing & Troubleshooting Checklist
   - Notification Access: Settings > Apps > Special App Access > Notification Access > Enable NIKI.
   - Default Caller ID / Screening: Settings > Apps > Default Apps > Caller ID & Spam > Select NIKI.
   - OEM Battery Killer (Xiaomi/Samsung/OnePlus): Disable battery restriction for NIKI so ForegroundVoiceService stays alive when explicitly enabled.
   - Call Answer Restriction: On Android 10+, automatic answering requires Default Dialer role; fallback announces caller and opens native dialer controls.`,
  },
  {
    id: 'capacitor-ci-apk',
    label: 'Web-to-APK & Cloud CI (.apk)',
    fileName: '.github/workflows/build-niki-apk.yml',
    content: `# Option A: Wrap this NIKI Web App directly into an Android .apk using Capacitor
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "NIKI" "com.niki.assistant" --web-dir dist
npm run build
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
# Output APK: android/app/build/outputs/apk/debug/app-debug.apk

# Option B: Automatic Cloud APK Build via GitHub Actions (No local Android Studio required)
# Save as .github/workflows/build-niki-apk.yml and push to GitHub:
name: Build NIKI Android APK
on:
  workflow_dispatch:
  push:
    branches: [ main ]
jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'
      - run: npm ci && npm run build
      - run: |
          npm install @capacitor/core @capacitor/cli @capacitor/android
          npx cap init "NIKI" "com.niki.assistant" --web-dir dist || true
          npx cap add android || true
          npx cap sync android
          cd android && chmod +x gradlew && ./gradlew assembleDebug
      - uses: actions/upload-artifact@v4
        with:
          name: niki-assistant-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk`,
  },
];
