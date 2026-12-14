import type { ChatMessage, SuggestionItem } from '../types/chat';

export const QUICK_SUGGESTIONS: SuggestionItem[] = [
  {
    id: 'coding-help',
    title: 'المساعدة في البرمجة',
    subtitle: 'بناء دالة أو حل خطأ برمجي مع شرح واضح',
    prompt: 'اكتب لي دالة TypeScript ذكية للتحقق من صحة البريد الإلكتروني وكلمة المرور القوية مع مثال عملي وشرح مختصر.',
    category: 'code',
  },
  {
    id: 'deep-explain',
    title: 'شرح عميق لموضوع',
    subtitle: 'تبسيط المفاهيم المعقدة بأسلوب منظم',
    prompt: 'اشرح لي كيف تعمل الشبكات العصبية والذكاء الاصطناعي التوليدي من الصفر بطريقة عميقة ومبسطة مع أمثلة واقعية.',
    category: 'explain',
  },
  {
    id: 'creative-writing',
    title: 'كتابة إبداعية',
    subtitle: 'صياغة أفكار أو محتوى ملهم وجذاب',
    prompt: 'اكتب لي مقدمة إبداعية قصيرة ومؤثرة لإطلاق منصة تقنية عربية حديثة تركز على البساطة والسرعة.',
    category: 'creative',
  },
  {
    id: 'quick-summary',
    title: 'تلخيص سريع ومنظم',
    subtitle: 'تحويل الأفكار الطويلة إلى نقاط عملية',
    prompt: 'لخّص لي أهم 5 مبادئ لتصميم واجهات الموبايل الحديثة بأسلوب عملي سريع القراءة.',
    category: 'summary',
  },
];

const RTL_CHAR_REGEX = /[\u0591-\u07FF\u200F\u202B\u202E\uFB1D-\uFDFD\uFE70-\uFEFC]/;
const LTR_CHAR_REGEX = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/;

/**
 * Detects dominant text direction from the first strong directional character
 * so Arabic and English messages align naturally.
 */
export function detectTextDirection(text: string): 'rtl' | 'ltr' {
  const cleaned = text.replace(/```[\s\S]*?```/g, ' ').trim();
  for (const ch of cleaned) {
    if (RTL_CHAR_REGEX.test(ch)) return 'rtl';
    if (LTR_CHAR_REGEX.test(ch)) return 'ltr';
  }
  return 'rtl';
}

/**
 * Builds clean API payload from chat messages, excluding empty error placeholders.
 */
export function buildChatPayload(messages: ChatMessage[]): Array<{ role: 'user' | 'assistant'; content: string }> {
  return messages
    .filter((msg) => !msg.isError && msg.content.trim().length > 0)
    .slice(-24)
    .map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));
}

export interface ParsedSseBatch {
  events: Array<{ text?: string; done?: boolean; error?: string }>;
  remainder: string;
}

/**
 * Incrementally parses Server-Sent Events lines across arbitrary stream chunk boundaries.
 */
export function parseSseChunk(buffer: string): ParsedSseBatch {
  const normalized = buffer.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const remainder = lines.pop() ?? '';
  const events: Array<{ text?: string; done?: boolean; error?: string }> = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || !line.startsWith('data:')) continue;
    const jsonPart = line.slice(5).trim();
    if (!jsonPart) continue;
    try {
      const parsed = JSON.parse(jsonPart) as { text?: unknown; done?: unknown; error?: unknown };
      const event: { text?: string; done?: boolean; error?: string } = {};
      if (typeof parsed.text === 'string') event.text = parsed.text;
      if (parsed.done === true) event.done = true;
      if (typeof parsed.error === 'string') event.error = parsed.error;
      events.push(event);
    } catch {
      // Ignore malformed/partial JSON lines outside complete frame boundaries
    }
  }

  return { events, remainder };
}
