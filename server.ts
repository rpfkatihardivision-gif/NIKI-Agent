import express from 'express';
import http from 'http';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

let cachedAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

function getTtsGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  if (!cachedTtsAi) {
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAi;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/ai/command', async (req, res) => {
    try {
      const {
        instruction,
        language = 'bilingual',
        voiceGender = 'female',
        ownerName = 'Owner',
        ownerAuthenticated = false,
        busyMode = false,
        activeModeName = 'None',
        contacts = [],
        recentIncomingCall = null,
        recentWhatsApp = null,
        history = [],
      } = req.body ?? {};

      if (!instruction || typeof instruction !== 'string') {
        return res.status(400).json({ error: 'Instruction text is required.' });
      }

      const ai = getGeminiClient();

      const contactListStr = Array.isArray(contacts)
        ? contacts
            .slice(0, 25)
            .map((c: { name?: string; phone?: string; relation?: string }) => `${c.name} (${c.phone}${c.relation ? ', ' + c.relation : ''})`)
            .join('; ')
        : '';

      const historyStr = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) => `${h.role === 'user' ? 'Owner' : 'NIKI'}: ${h.text}`)
            .join('\n')
        : '';

      const personaGenderRule =
        voiceGender === 'male'
          ? 'Use a natural, polite male voice persona (masculine grammar in Hindi/Indian languages, e.g., "मैं तैयार हूँ", "मैं मदद कर रहा हूँ").'
          : 'Use a warm, intelligent female voice persona (feminine grammar in Hindi/Indian languages, e.g., "मैं निकी हूँ, आपकी पर्सनल असिस्टेंट", "मैं मदद कर रही हूँ", "मैं तैयार हूँ").';

      const systemInstruction = `You are NIKI, a personal intelligent voice and mobile assistant designed for Android phones.
You understand English, Hindi (Devanagari), Hinglish, Bengali, Marathi, Tamil, Telugu, Gujarati, and Punjabi.
${personaGenderRule}
Owner Name: ${ownerName}
Owner Voice/Auth Status: ${ownerAuthenticated ? 'Verified Owner' : 'Unverified / Guest Speaker'}
Busy Mode: ${busyMode ? `Active (${activeModeName})` : 'Off'}
Preferred Language Setting: ${language}
Saved Contacts: ${contactListStr || 'None'}
Active/Recent Incoming Call: ${recentIncomingCall ? JSON.stringify(recentIncomingCall) : 'None'}
Latest WhatsApp Notification: ${recentWhatsApp ? JSON.stringify(recentWhatsApp) : 'None'}

Rules:
1. Identify the user's requested intent accurately.
2. Match the user's spoken/written language or Preferred Language Setting (${language}) naturally. If they speak Hindi, Hinglish, Marathi, Bengali, Tamil, Telugu, Gujarati, or Punjabi, respond concisely in that language; otherwise respond in clear English.
3. For sensitive actions (sending SMS, sending WhatsApp reply, changing Busy Mode on someone else's behalf, deleting data), set requiresConfirmation = true.
4. For highly sensitive security/account actions (deleting voice profile, changing security PIN, wiping logs, financial requests), set requiresBiometricOrPin = true and explain that voice recognition alone is never enough for sensitive operations.
5. Keep replyText concise (1-3 sentences) so it sounds natural when spoken via Text-to-Speech.
6. Match contact names from Saved Contacts when resolving call_contact, send_sms, or whatsapp_reply.`;

      const prompt = `${historyStr ? `Recent Conversation:\n${historyStr}\n\n` : ''}Current Instruction: "${instruction}"`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intent: {
                type: Type.STRING,
                description:
                  'One of: call_contact, answer_call, reject_call, send_sms, whatsapp_reply, read_whatsapp, enable_busy_mode, disable_busy_mode, read_file, summarize_text, translate_text, open_section, security_action, general_chat',
              },
              targetName: {
                type: Type.STRING,
                description: 'Matched contact name or recipient if applicable, else empty string.',
              },
              targetPhone: {
                type: Type.STRING,
                description: 'Matched contact phone number if found in Saved Contacts, else empty string.',
              },
              messageBody: {
                type: Type.STRING,
                description: 'Drafted SMS or WhatsApp reply text if applicable, else empty string.',
              },
              busyModeType: {
                type: Type.STRING,
                description: 'One of Office, Meeting, Personal, Driving, Custom if enabling Busy Mode, else empty string.',
              },
              targetSection: {
                type: Type.STRING,
                description:
                  'Dashboard section id if navigating or opening a feature: home, voice-gallery, ai-chat, call-manager, whatsapp, file-reader, busy-mode, contacts, task-history, permissions, settings, privacy, or empty string.',
              },
              requiresConfirmation: {
                type: Type.BOOLEAN,
                description: 'True if NIKI must ask the owner to confirm before executing.',
              },
              requiresBiometricOrPin: {
                type: Type.BOOLEAN,
                description: 'True if operation involves security, profile deletion, PIN changes, or sensitive privacy actions.',
              },
              replyText: {
                type: Type.STRING,
                description: 'Natural spoken response from NIKI in English or Hindi/Hinglish.',
              },
              replyLanguage: {
                type: Type.STRING,
                description: 'en or hi',
              },
            },
            required: [
              'intent',
              'targetName',
              'targetPhone',
              'messageBody',
              'busyModeType',
              'targetSection',
              'requiresConfirmation',
              'requiresBiometricOrPin',
              'replyText',
              'replyLanguage',
            ],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      return res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to process AI command.';
      console.error('Error in /api/ai/command:', error);
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/summarize', async (req, res) => {
    try {
      const { text, title = 'Document', language = 'en' } = req.body ?? {};
      if (!text || typeof text !== 'string') {
        return res.status(400).json({ error: 'Document text is required for summarization.' });
      }

      const ai = getGeminiClient();
      const truncated = text.slice(0, 28000);
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Summarize the following document titled "${title}" in ${language === 'hi' ? 'Hindi (clear Devanagari)' : 'English'}.\n\nDocument:\n${truncated}`,
        config: {
          systemInstruction:
            'You are NIKI File Reading Assistant. Produce a crisp executive summary, 3 to 5 key takeaways, and any action items.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              actionItems: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['summary', 'keyPoints', 'actionItems'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to summarize document.';
      console.error('Error in /api/ai/summarize:', error);
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/translate', async (req, res) => {
    try {
      const { text, targetLanguage = 'Hindi' } = req.body ?? {};
      if (!text || typeof text !== 'string') {
        return res.status(400).json({ error: 'Text is required for translation.' });
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate the following text accurately and naturally into ${targetLanguage}. Preserve formatting and numbers.\n\nText:\n${text.slice(0, 12000)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      return res.json({
        translatedText: (response.text ?? '').trim(),
        targetLanguage,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to translate text.';
      console.error('Error in /api/ai/translate:', error);
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, voiceName = 'Kore', style = 'Warm, clear personal assistant' } = req.body ?? {};
      if (!text || typeof text !== 'string') {
        return res.status(400).json({ error: 'Text is required for speech synthesis.' });
      }

      const allowedVoices = new Set([
        'Kore',
        'Zephyr',
        'Aoede',
        'Leda',
        'Puck',
        'Charon',
        'Fenrir',
        'Orus',
      ]);
      const chosenVoice = allowedVoices.has(voiceName) ? voiceName : 'Kore';

      const ttsAi = getTtsGeminiClient();
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: text.slice(0, 2000),
                speechMetadata: {
                  style: String(style).slice(0, 120),
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: chosenVoice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: 'TTS model returned no audio data.' });
      }

      return res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        voiceName: chosenVoice,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate speech.';
      console.error('Error in /api/ai/tts:', error);
      return res.status(500).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    if (vite.config.server.hmr === false) {
      app.get('/@vite/client', (req, res, next) => {
        delete req.headers['accept-encoding'];
        delete req.headers['if-none-match'];
        const origWrite = res.write.bind(res);
        const origEnd = res.end.bind(res);
        const chunks: Buffer[] = [];
        res.write = ((chunk: unknown) => {
          if (chunk) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
          }
          return true;
        }) as typeof res.write;
        res.end = ((chunk?: unknown) => {
          if (chunk) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
          }
          let body = Buffer.concat(chunks).toString('utf8');
          body = body.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR disabled: skipped WebSocket connect */'
          );
          res.removeHeader('content-length');
          res.removeHeader('etag');
          res.write = origWrite;
          res.end = origEnd;
          return origEnd(body);
        }) as typeof res.end;
        next();
      });
    }

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`NIKI Assistant server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NIKI server:', err);
  process.exit(1);
});
