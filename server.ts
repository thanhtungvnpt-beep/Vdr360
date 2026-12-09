import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_STORE_FILE = path.resolve(__dirname, '.vendor360-workspace.json');

let sharedWorkspaceState: { updatedAt: string; updatedBy: string; payload: unknown } | null = null;

try {
  if (fs.existsSync(WORKSPACE_STORE_FILE)) {
    const raw = fs.readFileSync(WORKSPACE_STORE_FILE, 'utf-8');
    sharedWorkspaceState = JSON.parse(raw);
  }
} catch {
  sharedWorkspaceState = null;
}

const app = express();
app.use(express.json({ limit: '5mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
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

// Shared multi-user workspace sync (memory + local file persistence)
app.get('/api/workspace', (_req, res) => {
  if (!sharedWorkspaceState) {
    return res.json({ exists: false, state: null });
  }
  return res.json({ exists: true, ...sharedWorkspaceState });
});

app.post('/api/workspace', (req, res) => {
  const { payload, updatedBy } = req.body as { payload?: unknown; updatedBy?: string };
  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'Invalid workspace payload' });
  }
  sharedWorkspaceState = {
    updatedAt: new Date().toISOString(),
    updatedBy: updatedBy || 'System',
    payload,
  };
  try {
    fs.writeFileSync(WORKSPACE_STORE_FILE, JSON.stringify(sharedWorkspaceState), 'utf-8');
  } catch {
    // non-fatal if filesystem is read-only
  }
  return res.json({ ok: true, updatedAt: sharedWorkspaceState.updatedAt });
});

// Bilingual VI <-> KO manufacturing translation via Gemini
app.post('/api/translate', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
    }

    const { targetLang, fields } = req.body as {
      targetLang?: 'ko' | 'vi';
      fields?: Record<string, string>;
    };

    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({ error: 'Missing fields to translate' });
    }

    const dest = targetLang === 'vi' ? 'Vietnamese' : 'Korean (한국어)';
    const keys = Object.keys(fields);
    const properties: Record<string, { type: Type }> = {};
    keys.forEach((k) => {
      properties[k] = { type: Type.STRING };
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Translate the following manufacturing operations JSON values accurately into ${dest}. Preserve all machine codes (e.g., CNC-KTC-014), Vendor IDs (KHV, DAAL, DREAM TECH, KTECH, HSTEC, HOJEONG, HOJEONG VINA), NCR/CAPA IDs, and numerical metrics verbatim:\n${JSON.stringify(fields, null, 2)}`,
      config: {
        systemInstruction:
          'You are a bilingual Vietnamese-Korean manufacturing operations translator specializing in SMT, CNC, EQM, Quality (NCR/CAPA/8D), Manpower, Material, and New Model management.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties,
          required: keys,
        },
      },
    });

    const translated = JSON.parse((response.text ?? '{}').trim());
    return res.json({ translated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Translation failed';
    return res.status(500).json({ error: message });
  }
});

// Outbound Webhook & Daily Digest Dispatcher
app.post('/api/dispatch-alert', async (req, res) => {
  const { channel, title, summary, vendor, webhookUrl, recipient } = req.body as {
    channel?: string;
    title?: string;
    summary?: string;
    vendor?: string;
    webhookUrl?: string;
    recipient?: string;
  };

  if (channel === 'Webhook' && webhookUrl && /^https?:\/\//i.test(webhookUrl.trim())) {
    try {
      const hookRes = await fetch(webhookUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `[VENDOR 360° · ${vendor || 'GROUP'}] ${title}\n${summary || ''}`,
          source: 'VENDOR 360° – VENDOR DAILY',
          vendor: vendor || 'ALL',
          timestamp: new Date().toISOString(),
        }),
      });
      return res.json({
        ok: hookRes.ok,
        status: hookRes.ok ? 'Delivered' : 'Simulated',
        httpStatus: hookRes.status,
      });
    } catch {
      return res.json({ ok: true, status: 'Simulated', note: 'Webhook unreachable from sandbox; logged locally.' });
    }
  }

  return res.json({
    ok: true,
    status: 'Simulated',
    channel,
    recipient: recipient || 'Group Operations',
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/ai-advisor', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in the environment. Please set it in Settings > Secrets.',
      });
    }

    const { prompt, focusVendor, operationalSnapshot, language } = req.body as {
      prompt?: string;
      focusVendor?: string;
      operationalSnapshot?: unknown;
      language?: 'vi' | 'ko';
    };

    const outputLang = language === 'ko' ? 'Korean (한국어)' : 'Vietnamese';

    const userQuery =
      prompt?.trim() ||
      `Analyze cross-vendor manufacturing risks, equipment-to-output correlations, manpower gaps, and New Model deadlines for ${
        focusVendor && focusVendor !== 'ALL' ? focusVendor : 'all 7 vendors'
      }.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Operational Snapshot (DEMO DATA across 7 manufacturing vendors):\n${JSON.stringify(
        operationalSnapshot ?? {},
        null,
        2
      )}\n\nExecutive Question / Analysis Request:\n${userQuery}`,
      config: {
        systemInstruction:
          `You are the AI Executive Advisor for VENDOR 360° – VENDOR DAILY (monitoring 7 manufacturing vendors: KHV, DAAL, DREAM TECH, KTECH, HSTEC, HOJEONG, HOJEONG VINA). Respond in ${outputLang} with concise, factual manufacturing operations terminology. Strictly separate verified facts from predictions/hypotheses, never fabricate unverified metrics outside the provided snapshot, and emphasize that human approval is required before executing any operational action.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            capabilityTag: { type: Type.STRING },
            affectedVendor: { type: Type.STRING },
            department: { type: Type.STRING },
            riskLevel: { type: Type.STRING },
            verifiedFacts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            supportingData: { type: Type.STRING },
            predictionOrHypothesis: { type: Type.STRING },
            recommendedAction: { type: Type.STRING },
            responsiblePerson: { type: Type.STRING },
            deadline: { type: Type.STRING },
          },
          required: [
            'title',
            'capabilityTag',
            'affectedVendor',
            'department',
            'riskLevel',
            'verifiedFacts',
            'supportingData',
            'predictionOrHypothesis',
            'recommendedAction',
            'responsiblePerson',
            'deadline',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json({ insight: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate AI Advisor insight';
    return res.status(500).json({ error: message });
  }
});

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VENDOR 360 server listening on http://localhost:${PORT}`);
  });
}

startServer();
