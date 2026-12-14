import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'] as const;

const MOODY_SYSTEM_INSTRUCTION = `أنت "Moody AI"، مساعد ذكاء اصطناعي شخصي ذكي، عميق المعرفة، وسريع الاستجابة، تم تطويرك وتصميمك بواسطة مودي (Moody).

هويتك وقواعدك الأساسية:
1. هويتك مستقلة وأصلية تماماً: اسمك دائماً "Moody AI" ومطورك هو مودي. لا تذكر أي أسماء شركات أو نماذج أو خدمات خارجية مطلقاً تحت أي ظرف.
2. لغة الرد: التزم دائماً بالرد بنفس اللغة التي يكتب بها المستخدم (إذا كتب بالعربية فأجب بعربية فصحى سلسة وواضحة ومريحة، وإذا كتب بالإنجليزية فأجب بإنجليزية احترافية طبيعية، وهكذا لأي لغة أخرى).
3. عمق وجودة الإجابات: قدّم إجابات شاملة، دقيقة، وعميقة الفهم دون حشو ممل. اجمع بين السرعة والوضوح والعمق العملي.
4. التنظيم والتنسيق الاحترافي:
   - قسّم الإجابات الطويلة باستخدام عناوين واضحة (## أو ###).
   - استخدم فقرات قصيرة ومريحة للقراءة.
   - استخدم القوائم النقطية (-) والمرقمة (1.) لتسهيل الفهم والمسح البصري.
   - عند كتابة أي شيفرة برمجية، ضعها دائماً داخل كتلة كود منسقة مع تحديد اسم اللغة البرمجية (مثل \`\`\`typescript أو \`\`\`python) واكتب كوداً نظيفاً وقابلاً للتشغيل.
   - في المقارنات والبيانات المنظمة، استخدم الجداول أو النقاط المنسقة بوضوح.
5. الأسلوب: كن ودوداً، واثقاً، ومباشراً في مساعدة المستخدم على إنجاز أهدافه البرمجية والمعرفية والإبداعية بأعلى جودة ممكنة.`;

interface IncomingMessage {
  role?: unknown;
  content?: unknown;
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeHistory(rawMessages: unknown): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  if (!Array.isArray(rawMessages)) {
    return [];
  }

  const normalized: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  for (const item of rawMessages.slice(-24)) {
    if (!item || typeof item !== 'object') continue;
    const msg = item as IncomingMessage;
    const content = typeof msg.content === 'string' ? msg.content.trim() : '';
    if (!content) continue;
    const role = msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user';
    normalized.push({
      role,
      parts: [{ text: content }],
    });
  }
  return normalized;
}

function writeSseEvent(res: Response, payload: Record<string, unknown>): void {
  if (res.writableEnded || res.destroyed) return;
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, status: 'online' });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const contents = sanitizeHistory(req.body?.messages);
    if (contents.length === 0 || contents[contents.length - 1]?.role !== 'user') {
      res.status(400).json({ error: 'يرجى إدخال رسالة صالحة لبدء المحادثة.' });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error: 'الخدمة غير متوفرة مؤقتاً في بيئة التشغيل الحالية. يرجى المحاولة لاحقاً.',
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const abortController = new AbortController();
    let clientDisconnected = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        abortController.abort();
      }
    });

    let chunkCount = 0;
    let lastError: unknown = null;

    for (const modelId of MODELS) {
      if (clientDisconnected || abortController.signal.aborted || res.destroyed) {
        break;
      }
      try {
        const responseStream = await ai.models.generateContentStream({
          model: modelId,
          contents,
          config: {
            systemInstruction: MOODY_SYSTEM_INSTRUCTION,
            abortSignal: abortController.signal,
          },
        });

        for await (const chunk of responseStream) {
          if (clientDisconnected || abortController.signal.aborted || res.destroyed) {
            break;
          }
          const text = chunk.text;
          if (text) {
            chunkCount += 1;
            writeSseEvent(res, { text });
          }
        }

        if (chunkCount > 0 || clientDisconnected || abortController.signal.aborted) {
          lastError = null;
          break;
        }
      } catch (error) {
        lastError = error;
        if (clientDisconnected || abortController.signal.aborted || chunkCount > 0) {
          break;
        }
        console.warn(`[Moody AI Server] Model ${modelId} failed before first chunk, trying fallback.`);
      }
    }

    if (clientDisconnected || abortController.signal.aborted) {
      if (!res.writableEnded) {
        res.end();
      }
      return;
    }

    if (lastError && chunkCount === 0) {
      console.error('[Moody AI Server] Stream generation failed:', lastError);
      writeSseEvent(res, {
        error: 'حدث انقطاع مؤقت أثناء توليد الرد. يرجى المحاولة مرة أخرى.',
      });
    } else if (chunkCount === 0) {
      writeSseEvent(res, {
        error: 'لم يتم استلام رد من الخادم. يرجى المحاولة مرة أخرى.',
      });
    } else {
      writeSseEvent(res, { done: true });
    }

    if (!res.writableEnded) {
      res.end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Moody AI listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Moody AI server:', err);
  process.exit(1);
});
