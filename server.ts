import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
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

async function generateWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  try {
    return await ai.models.generateContent(params);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('503') || msg.includes('UNAVAILABLE')) {
      await new Promise((r) => setTimeout(r, 450));
      return await ai.models.generateContent(params);
    }
    throw err;
  }
}

function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Gemini request failed';
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) return parsed.error.message;
  } catch {
    // Use raw message
  }
  return raw;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/smart-excuse', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const transcript =
      typeof body.transcript === 'string' ? body.transcript.slice(-1200).trim() : '';
    const situationHint =
      typeof body.situationHint === 'string'
        ? body.situationHint.slice(0, 80).trim()
        : 'Social Pressure';
    const senderPreference =
      typeof body.senderPreference === 'string'
        ? body.senderPreference.slice(0, 60).trim()
        : 'Prof. Agasa';

    try {
      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: [
          `Preferred contact: ${senderPreference}`,
          `Detected category: ${situationHint}`,
          `Recent room transcript: "${transcript || 'Friends pressuring to stay longer'}"`,
        ].join('\n'),
        config: {
          systemInstruction:
            'You are a discreet Detective Conan style tactical exit assistant. Generate a concise, natural, believable urgent WhatsApp message from a trusted contact that gives the user an immediate, zero-drama excuse to leave. Keep whatsapp_message under 26 words and avoid mentioning AI or spies.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              situation_type: {
                type: Type.STRING,
                description: 'Short label describing the social trap scenario.',
              },
              urgency_score: {
                type: Type.INTEGER,
                description: 'Urgency score from 1 to 10.',
              },
              sender_name: {
                type: Type.STRING,
                description: 'Realistic contact name sending the alert.',
              },
              whatsapp_message: {
                type: Type.STRING,
                description: 'Natural, believable urgent message under 26 words.',
              },
            },
            required: ['situation_type', 'urgency_score', 'sender_name', 'whatsapp_message'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as {
        situation_type?: string;
        urgency_score?: number;
        sender_name?: string;
        whatsapp_message?: string;
      };

      res.json({
        situation_type: parsed.situation_type || situationHint,
        urgency_score: Math.min(10, Math.max(1, Number(parsed.urgency_score) || 8)),
        sender_name: parsed.sender_name || senderPreference,
        whatsapp_message:
          parsed.whatsapp_message ||
          'Locked out near the main gate without my spare key—could you come help me right now?',
      });
    } catch (err) {
      res.status(502).json({ error: formatGeminiError(err) });
    }
  });

  app.post('/api/studio-polish', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const recipient =
      typeof body.recipient === 'string' ? body.recipient.slice(0, 40) : 'Friend';
    const eventSituation =
      typeof body.eventSituation === 'string'
        ? body.eventSituation.slice(0, 120)
        : 'scheduled event';
    const realConstraint =
      typeof body.realConstraint === 'string'
        ? body.realConstraint.slice(0, 160)
        : 'prior commitment';
    const tone =
      typeof body.tone === 'string' ? body.tone.slice(0, 40) : 'Calm & Firm';
    const pushback =
      typeof body.pushback === 'string' ? body.pushback.slice(0, 200) : '';

    try {
      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: [
          `Recipient: ${recipient}`,
          `Event: ${eventSituation}`,
          `Real constraint: ${realConstraint}`,
          `Tone: ${tone}`,
          pushback ? `Recipient pushback reply: "${pushback}"` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        config: {
          systemInstruction:
            'Craft a calm, believable, respectful exit message and a firm, guilt-free pushback counter-reply. Keep each under 45 words and completely natural for WhatsApp.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              excuse_message: {
                type: Type.STRING,
                description: 'Short WhatsApp-ready exit message.',
              },
              counter_reply: {
                type: Type.STRING,
                description: 'Calm, firm follow-up handling pushback.',
              },
            },
            required: ['excuse_message', 'counter_reply'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as {
        excuse_message?: string;
        counter_reply?: string;
      };

      res.json({
        excuse_message: parsed.excuse_message || '',
        counter_reply: parsed.counter_reply || '',
      });
    } catch (err) {
      res.status(502).json({ error: formatGeminiError(err) });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
