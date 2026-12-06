import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import { ParsedDocument } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

function stripRtf(rtf: string): string {
  // Remove RTF header groups like fonttbl, colortbl, stylesheet, info
  let cleaned = rtf.replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|pict|object)[^}]*\}/gi, '');
  // Replace paragraph and line breaks
  cleaned = cleaned.replace(/\\par[d]?|\\line/gi, '\n');
  cleaned = cleaned.replace(/\\tab/gi, '  ');
  // Decode hex escapes \'hh
  cleaned = cleaned.replace(/\\'([0-9a-fA-F]{2})/g, (_m, hex) =>
    String.fromCharCode(parseInt(hex, 16))
  );
  // Remove remaining RTF control words and braces
  cleaned = cleaned.replace(/\\[a-z]+-?\d* ?/gi, '');
  cleaned = cleaned.replace(/[{}]/g, '');
  return cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n\n');
}

function formatCsvReadable(csvText: string): string {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return '';
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows = lines.slice(1).map((line, idx) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const pairs = cols.map((val, cIdx) => `${headers[cIdx] || `Column ${cIdx + 1}`}: ${val}`);
    return `Row ${idx + 1} — ${pairs.join(', ')}.`;
  });
  return [`Columns: ${headers.join(', ')}.`, ...rows].join('\n\n');
}

export async function parseUploadedFile(file: File): Promise<ParsedDocument> {
  const ext = file.name.split('.').pop()?.toUpperCase() || 'TXT';
  let format: ParsedDocument['format'] = 'TXT';
  let rawText = '';

  if (ext === 'PDF') {
    format = 'PDF';
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pageTexts: string[] = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      pageTexts.push(`Page ${pageNum}: ${strings.join(' ')}`);
    }
    rawText = pageTexts.join('\n\n');
  } else if (ext === 'DOCX') {
    format = 'DOCX';
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    rawText = result.value;
  } else if (ext === 'RTF') {
    format = 'RTF';
    const text = await file.text();
    rawText = stripRtf(text);
  } else if (ext === 'CSV') {
    format = 'CSV';
    const text = await file.text();
    rawText = formatCsvReadable(text);
  } else {
    format = 'TXT';
    rawText = await file.text();
  }

  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return {
    id: `doc-${Date.now()}`,
    name: file.name,
    format,
    sizeBytes: file.size,
    loadedAt: new Date().toISOString(),
    paragraphs: paragraphs.length > 0 ? paragraphs : [normalized || 'Document appears to be empty.'],
    rawText: normalized,
  };
}

export function offlineExtractiveSummary(text: string): {
  summary: string;
  keyPoints: string[];
  actionItems: string[];
} {
  const sentences = text
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  const summary =
    sentences.slice(0, 3).join(' ') ||
    text.slice(0, 260);

  const keyPoints = sentences.slice(0, 4);
  const actionItems = sentences.filter((s) =>
    /\b(must|need to|please|action|deadline|submit|review|call|schedule|confirm)\b/i.test(s)
  ).slice(0, 3);

  return {
    summary,
    keyPoints: keyPoints.length > 0 ? keyPoints : [summary],
    actionItems: actionItems.length > 0 ? actionItems : ['Review full document details locally.'],
  };
}

export const SAMPLE_DOCUMENTS: ParsedDocument[] = [
  {
    id: 'sample-brief-pdf',
    name: 'Q4_Field_Operations_Brief.pdf',
    format: 'PDF',
    sizeBytes: 42800,
    loadedAt: new Date(Date.now() - 3600_000).toISOString(),
    paragraphs: [
      'Operations Briefing: Regional Mobile Readiness & Inspection Schedule for December 2026.',
      'All field coordinators must confirm roster attendance before 09:30 IST. During active inspection windows, mobile devices should remain in Office or Meeting Busy Mode so incoming non-urgent calls receive an automatic callback SMS.',
      'Action Item 1: Verify biometric access and local voice profiles on handheld devices prior to morning dispatch.',
      'Action Item 2: Submit signed safety compliance PDFs via the WhatsApp operations group before 17:00 IST.',
    ],
    rawText:
      'Operations Briefing: Regional Mobile Readiness & Inspection Schedule for December 2026.\n\nAll field coordinators must confirm roster attendance before 09:30 IST. During active inspection windows, mobile devices should remain in Office or Meeting Busy Mode so incoming non-urgent calls receive an automatic callback SMS.\n\nAction Item 1: Verify biometric access and local voice profiles on handheld devices prior to morning dispatch.\n\nAction Item 2: Submit signed safety compliance PDFs via the WhatsApp operations group before 17:00 IST.',
  },
  {
    id: 'sample-hindi-txt',
    name: 'NIKI_Hindi_Voice_Guide.txt',
    format: 'TXT',
    sizeBytes: 3420,
    loadedAt: new Date(Date.now() - 7200_000).toISOString(),
    paragraphs: [
      'निकी (NIKI) पर्सनल असिस्टेंट उपयोग निर्देशिका — हिंदी एवं अंग्रेज़ी द्विभाषी सहायता।',
      'आप "Hello NIKI" बोलकर असिस्टेंट को सक्रिय कर सकते हैं। जब आप मीटिंग या ड्राइविंग में व्यस्त हों, तो बिज़ी मोड चालू करें ताकि सभी मिस्ड कॉल्स का रिकॉर्ड सुरक्षित रहे।',
      'सुरक्षा नियम: केवल आवाज़ की पहचान से कोई भी वित्तीय या संवेदनशील बदलाव नहीं किया जाता। प्रोफ़ाइल हटाने या पिन बदलने के लिए पिन अथवा बायोमेट्रिक पुष्टि अनिवार्य है।',
    ],
    rawText:
      'निकी (NIKI) पर्सनल असिस्टेंट उपयोग निर्देशिका — हिंदी एवं अंग्रेज़ी द्विभाषी सहायता।\n\nआप "Hello NIKI" बोलकर असिस्टेंट को सक्रिय कर सकते हैं। जब आप मीटिंग या ड्राइविंग में व्यस्त हों, तो बिज़ी मोड चालू करें ताकि सभी मिस्ड कॉल्स का रिकॉर्ड सुरक्षित रहे।\n\nसुरक्षा नियम: केवल आवाज़ की पहचान से कोई भी वित्तीय या संवेदनशील बदलाव नहीं किया जाता। प्रोफ़ाइल हटाने या पिन बदलने के लिए पिन अथवा बायोमेट्रिक पुष्टि अनिवार्य है।',
  },
];
