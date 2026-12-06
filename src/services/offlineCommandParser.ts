import { BusyModePreset, Contact, SectionId } from '../types';

export interface ParsedCommandResult {
  intent: string;
  targetName: string;
  targetPhone: string;
  messageBody: string;
  busyModeType: BusyModePreset | '';
  targetSection: SectionId | '';
  requiresConfirmation: boolean;
  requiresBiometricOrPin: boolean;
  replyText: string;
  replyLanguage: 'en' | 'hi';
}

function findContact(text: string, contacts: Contact[]): Contact | undefined {
  const lower = text.toLowerCase();
  return contacts.find((c) => {
    const first = c.name.toLowerCase().split(' ')[0];
    return lower.includes(c.name.toLowerCase()) || (first.length >= 3 && lower.includes(first));
  });
}

export function parseOfflineCommand(
  rawText: string,
  contacts: Contact[],
  ownerName: string
): ParsedCommandResult {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const isHindi = /[\u0900-\u097F]/.test(text) || /\b(karo|bhejo|padho|batao|kholo|namaste|kaise|busy hoon)\b/i.test(lower);
  const matchedContact = findContact(text, contacts);

  // Highly sensitive operations -> always require PIN/Biometric
  if (/(delete|wipe|erase|reset).*(voice|profile|data|logs|pin)|change pin|bank|upi|transfer money/i.test(lower)) {
    return {
      intent: 'security_action',
      targetName: '',
      targetPhone: '',
      messageBody: '',
      busyModeType: '',
      targetSection: 'privacy',
      requiresConfirmation: true,
      requiresBiometricOrPin: true,
      replyText: isHindi
        ? 'सुरक्षा नीति के अनुसार, संवेदनशील या प्रोफ़ाइल बदलने वाले कार्यों के लिए पिन या बायोमेट्रिक सत्यापन आवश्यक है।'
        : 'Security policy requires PIN or biometric verification before modifying voice profiles, security settings, or deleting private data.',
      replyLanguage: isHindi ? 'hi' : 'en',
    };
  }

  // Answer / Reject call
  if (/\b(answer|pick up|accept)\b.*call|कॉल उठाओ|फोन उठाओ/i.test(lower)) {
    return {
      intent: 'answer_call',
      targetName: '',
      targetPhone: '',
      messageBody: '',
      busyModeType: '',
      targetSection: 'call-manager',
      requiresConfirmation: false,
      requiresBiometricOrPin: false,
      replyText: isHindi
        ? 'कॉल मैनेजर में सक्रिय इनकमिंग कॉल को स्वीकार करने का प्रयास कर रही हूँ।'
        : 'Answering the incoming call via Call Manager where supported by the device dialer role.',
      replyLanguage: isHindi ? 'hi' : 'en',
    };
  }

  if (/\b(reject|decline|end|cut)\b.*call|कॉल काटो|फोन काटो/i.test(lower)) {
    return {
      intent: 'reject_call',
      targetName: '',
      targetPhone: '',
      messageBody: '',
      busyModeType: '',
      targetSection: 'call-manager',
      requiresConfirmation: false,
      requiresBiometricOrPin: false,
      replyText: isHindi
        ? 'इनकमिंग कॉल अस्वीकार की जा रही है।'
        : 'Rejecting the incoming call and logging it to missed/rejected history.',
      replyLanguage: isHindi ? 'hi' : 'en',
    };
  }

  // Busy mode + optional message
  if (/\b(i am busy|busy mode|driving mode|meeting mode|office mode|do not disturb)\b|बिज़ी|व्यस्त/i.test(lower)) {
    let preset: BusyModePreset = 'Office';
    if (/meeting|मीटिंग/i.test(lower)) preset = 'Meeting';
    else if (/driving|ड्राइविंग/i.test(lower)) preset = 'Driving';
    else if (/personal|पर्सनल/i.test(lower)) preset = 'Personal';

    const wantsMessage = /\b(send|message|sms|reply|tell)\b|मैसेज|संदेश/i.test(lower);
    const defaultMsg = 'I am currently busy and unable to attend your call. I will contact you as soon as possible.';

    return {
      intent: wantsMessage ? 'send_sms' : 'enable_busy_mode',
      targetName: matchedContact?.name ?? '',
      targetPhone: matchedContact?.phone ?? '',
      messageBody: wantsMessage ? defaultMsg : '',
      busyModeType: preset,
      targetSection: 'busy-mode',
      requiresConfirmation: wantsMessage,
      requiresBiometricOrPin: false,
      replyText: isHindi
        ? `${preset} बिज़ी मोड सक्रिय करने के लिए तैयार हूँ।${wantsMessage ? ' क्या मैं यह संदेश भेज दूँ?' : ''}`
        : `Ready to activate ${preset} Busy Mode.${wantsMessage ? ' Please confirm before sending the SMS response.' : ''}`,
      replyLanguage: isHindi ? 'hi' : 'en',
    };
  }

  if (/\b(disable|turn off|stop)\b.*busy|बिज़ी मोड बंद/i.test(lower)) {
    return {
      intent: 'disable_busy_mode',
      targetName: '',
      targetPhone: '',
      messageBody: '',
      busyModeType: '',
      targetSection: 'busy-mode',
      requiresConfirmation: false,
      requiresBiometricOrPin: false,
      replyText: isHindi ? 'बिज़ी मोड बंद कर दिया गया है।' : 'Busy Mode has been deactivated.',
      replyLanguage: isHindi ? 'hi' : 'en',
    };
  }

  // WhatsApp notification read / reply
  if (/whatsapp|व्हाट्सएप|नोटिफिकेशन|message read/i.test(lower)) {
    const isReply = /\b(reply|send)\b|जवाब/i.test(lower);
    return {
      intent: isReply ? 'whatsapp_reply' : 'read_whatsapp',
      targetName: matchedContact?.name ?? '',
      targetPhone: matchedContact?.phone ?? '',
      messageBody: isReply ? 'I received your message and will reply shortly.' : '',
      busyModeType: '',
      targetSection: 'whatsapp',
      requiresConfirmation: isReply,
      requiresBiometricOrPin: false,
      replyText: isHindi
        ? 'व्हाट्सएप असिस्टेंट खोल रही हूँ ताकि नवीनतम संदेश पढ़ा जा सके।'
        : 'Opening WhatsApp Assistant to read your permitted message notifications aloud.',
      replyLanguage: isHindi ? 'hi' : 'en',
    };
  }

  // Call contact
  if (/\b(call|dial|ring)\b|कॉल|फ़ोन/i.test(lower)) {
    return {
      intent: 'call_contact',
      targetName: matchedContact?.name ?? 'Unknown Contact',
      targetPhone: matchedContact?.phone ?? '',
      messageBody: '',
      busyModeType: '',
      targetSection: 'call-manager',
      requiresConfirmation: !matchedContact,
      requiresBiometricOrPin: false,
      replyText: matchedContact
        ? isHindi
          ? `${matchedContact.name} को कॉल करने की तैयारी है।`
          : `Preparing outgoing call to ${matchedContact.name} (${matchedContact.phone}).`
        : isHindi
          ? 'संपर्क सूची में यह नाम नहीं मिला। कृपया कॉल मैनेजर में नंबर चुनें।'
          : 'I could not find that name in your contacts. Opening Call Manager.',
      replyLanguage: isHindi ? 'hi' : 'en',
    };
  }

  // Send SMS
  if (/\b(sms|text|send message)\b|मैसेज भेजो|संदेश भेजो/i.test(lower)) {
    return {
      intent: 'send_sms',
      targetName: matchedContact?.name ?? '',
      targetPhone: matchedContact?.phone ?? '',
      messageBody: 'I am currently unavailable. I will call you back soon.',
      busyModeType: '',
      targetSection: 'call-manager',
      requiresConfirmation: true,
      requiresBiometricOrPin: false,
      replyText: isHindi
        ? 'एसएमएस भेजने से पहले कृपया संदेश की पुष्टि करें।'
        : 'I have drafted the SMS. Please review and confirm before sending.',
      replyLanguage: isHindi ? 'hi' : 'en',
    };
  }

  // File reader / summarize
  if (/\b(file|document|pdf|docx|read aloud|summarize)\b|फ़ाइल|दस्तावेज़/i.test(lower)) {
    return {
      intent: 'read_file',
      targetName: '',
      targetPhone: '',
      messageBody: '',
      busyModeType: '',
      targetSection: 'file-reader',
      requiresConfirmation: false,
      requiresBiometricOrPin: false,
      replyText: isHindi
        ? 'फ़ाइल रीडर खोल रही हूँ जहाँ आप PDF, DOCX, TXT, RTF या CSV पढ़ सकते हैं।'
        : 'Opening File Reader. Select a TXT, PDF, DOCX, RTF, or CSV file to read aloud or summarize.',
      replyLanguage: isHindi ? 'hi' : 'en',
    };
  }

  // Voice gallery
  if (/voice gallery|voice sample|enroll|register voice|आवाज़/i.test(lower)) {
    return {
      intent: 'open_section',
      targetName: '',
      targetPhone: '',
      messageBody: '',
      busyModeType: '',
      targetSection: 'voice-gallery',
      requiresConfirmation: false,
      requiresBiometricOrPin: false,
      replyText: isHindi
        ? 'आपकी वॉइस गैलरी खोल रही हूँ।'
        : 'Opening My Voice Gallery for voice registration and verification.',
      replyLanguage: isHindi ? 'hi' : 'en',
    };
  }

  return {
    intent: 'general_chat',
    targetName: '',
    targetPhone: '',
    messageBody: '',
    busyModeType: '',
    targetSection: '',
    requiresConfirmation: false,
    requiresBiometricOrPin: false,
    replyText: isHindi
      ? `नमस्ते ${ownerName}, मैं ऑफ़लाइन मोड में हूँ। आप कॉल करने, बिज़ी मोड चालू करने, व्हाट्सएप सूचनाएं पढ़ने या फ़ाइल रीडर खोलने के लिए कह सकते हैं।`
      : `Hello ${ownerName}. I am operating in offline local mode. You can ask me to call a contact, toggle Busy Mode, read WhatsApp notifications, or open the File Reader.`,
    replyLanguage: isHindi ? 'hi' : 'en',
  };
}
