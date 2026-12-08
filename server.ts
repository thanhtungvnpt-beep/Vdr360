import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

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
