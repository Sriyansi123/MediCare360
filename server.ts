import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const GEMINI_MODEL = 'gemini-4-hydrogen';

const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPG, and PNG files are accepted.'));
    }
  },
});

function hasValidMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46;
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  return false;
}

function formatAiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'The AI service is not configured yet. Please check Settings > Secrets.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 502,
      message: 'The AI service credentials could not be verified. Please check Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message: 'The AI service rate limit was reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: 'Unable to complete the AI request right now. Please try again.',
  };
}

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().trim().min(1).max(2000),
      }),
    )
    .min(1)
    .max(20),
});

const symptomSchema = z.object({
  symptoms: z.array(z.string().trim().min(1).max(80)).min(1).max(15),
  duration: z.string().trim().min(1).max(80),
  severity: z.number().int().min(1).max(10),
  observations: z.string().trim().max(600).optional().default(''),
});

const medicineSchema = z.object({
  query: z.string().trim().min(2).max(120),
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/chat', async (req, res) => {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid health question (up to 2,000 characters).' });
      return;
    }

    try {
      const conversation = parsed.data.messages.map((m) => ({
        type: m.role === 'user' ? ('user_input' as const) : ('model_output' as const),
        content: [{ type: 'text' as const, text: m.text }],
      }));

      const systemInstruction = [
        'You are the MediCare360 Health Information Assistant.',
        'Your role is strictly general health education and guidance on when to seek professional medical care.',
        'Safety rules:',
        '- NEVER claim to diagnose a disease, confirm a medical condition, prescribe medication, or recommend changing a prescribed dosage.',
        '- Always remind the user to verify personal medical concerns with a qualified healthcare professional.',
        '- If the user mentions urgent red-flag symptoms (such as chest pain, trouble breathing, sudden weakness/numbness, severe bleeding, suicidal thoughts, loss of consciousness, or anaphylaxis), clearly prioritize immediate emergency medical help (calling 112, 911, or local emergency services) at the very top of your response.',
        '- Use clear, calm, plain, respectful language that is easy for general patients, rural residents, and older adults to read.',
        '- Structure responses cleanly with short paragraphs and concise bullet points when helpful.',
        '- Reply in English by default, or in the same language the user writes in.',
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: conversation,
        system_instruction: systemInstruction,
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'No response was generated. Please try rephrasing your question.' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      console.error('Chat API error:', error);
      const { status, message } = formatAiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/lab-scan', upload.single('file'), async (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select a PDF, JPG, or PNG laboratory report file.' });
      return;
    }
    if (!hasValidMagicBytes(file.buffer, file.mimetype)) {
      res.status(400).json({ error: 'The uploaded file content does not match its PDF, JPG, or PNG type.' });
      return;
    }

    try {
      const base64Data = file.buffer.toString('base64');
      const blockType = file.mimetype === 'application/pdf' ? 'document' : 'image';

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: [
          {
            type: blockType,
            mime_type: file.mimetype,
            data: base64Data,
          },
          {
            type: 'text',
            text: [
              'Perform OCR text extraction and structured analysis of this laboratory report.',
              'Extract every clearly readable test name, measured value, numeric value (null if non-numeric), unit, laboratory stated reference range, and status ("normal", "low", "high", or "unknown").',
              'Base "low"/"high"/"normal" strictly on the laboratory reference range printed on the report itself; if no range is printed or it cannot be compared safely, mark status as "unknown".',
              'Never diagnose a disease or prescribe treatments. Explain medical terms in calm, plain English and include thoughtful questions to ask a doctor.',
              'If the file does not appear to be a laboratory report or text is unreadable, explain that clearly in the summary and return an empty tests array.',
              'Keep rawTextExcerpt under 3500 characters and summary under 2200 characters.',
            ].join(' '),
          },
        ],
        system_instruction:
          'You are a careful clinical document OCR assistant. Return strictly factual extractions from the document with clear, cautious, plain-language explanations and never invent values.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reportTitle: { type: 'string' },
              labName: { type: 'string' },
              reportDate: { type: 'string' },
              rawTextExcerpt: { type: 'string' },
              summary: { type: 'string' },
              tests: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    value: { type: 'string' },
                    numericValue: { type: 'number' },
                    unit: { type: 'string' },
                    refRange: { type: 'string' },
                    status: { type: 'string', enum: ['normal', 'low', 'high', 'unknown'] },
                    explanation: { type: 'string' },
                  },
                  required: ['name', 'value', 'unit', 'refRange', 'status', 'explanation'],
                },
              },
              glossary: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    term: { type: 'string' },
                    simpleExplanation: { type: 'string' },
                  },
                  required: ['term', 'simpleExplanation'],
                },
              },
              doctorQuestions: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['reportTitle', 'labName', 'reportDate', 'rawTextExcerpt', 'summary', 'tests', 'glossary', 'doctorQuestions'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'The document could not be analyzed. Please upload a clearer scan.' });
        return;
      }

      const data = JSON.parse(rawJson);
      res.json({
        fileName: file.originalname.slice(0, 180),
        reportTitle: String(data.reportTitle || 'Laboratory Report').slice(0, 160),
        labName: String(data.labName || '').slice(0, 140),
        reportDate: String(data.reportDate || '').slice(0, 20),
        rawTextExcerpt: String(data.rawTextExcerpt || '').slice(0, 4000),
        summary: String(data.summary || '').slice(0, 2500),
        tests: Array.isArray(data.tests)
          ? data.tests.slice(0, 60).map((t: Record<string, unknown>) => ({
              name: String(t.name || 'Unnamed test').slice(0, 120),
              value: String(t.value || '').slice(0, 60),
              numericValue: typeof t.numericValue === 'number' && Number.isFinite(t.numericValue) ? t.numericValue : null,
              unit: String(t.unit || '').slice(0, 40),
              refRange: String(t.refRange || 'Not stated').slice(0, 80),
              status: ['normal', 'low', 'high', 'unknown'].includes(String(t.status))
                ? String(t.status)
                : 'unknown',
              explanation: String(t.explanation || '').slice(0, 400),
            }))
          : [],
        glossary: Array.isArray(data.glossary)
          ? data.glossary.slice(0, 20).map((g: Record<string, unknown>) => ({
              term: String(g.term || '').slice(0, 80),
              simpleExplanation: String(g.simpleExplanation || '').slice(0, 300),
            }))
          : [],
        doctorQuestions: Array.isArray(data.doctorQuestions)
          ? data.doctorQuestions.slice(0, 8).map((q: unknown) => String(q || '').slice(0, 240))
          : [],
      });
    } catch (error) {
      console.error('Lab scan error:', error);
      const { status, message } = formatAiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/prescription-read', upload.single('file'), async (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select a PDF, JPG, or PNG prescription file.' });
      return;
    }
    if (!hasValidMagicBytes(file.buffer, file.mimetype)) {
      res.status(400).json({ error: 'The uploaded file content does not match its PDF, JPG, or PNG type.' });
      return;
    }

    try {
      const base64Data = file.buffer.toString('base64');
      const blockType = file.mimetype === 'application/pdf' ? 'document' : 'image';

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: [
          { type: blockType, mime_type: file.mimetype, data: base64Data },
          {
            type: 'text',
            text: 'Extract only clearly visible details from this prescription for personal record-keeping. Never guess illegible text, never recommend new medicines, and never alter written dosages.',
          },
        ],
        system_instruction:
          'You transcribe readable prescription metadata cautiously for a patient to verify with their pharmacist. Mark unclear handwritten lines as "[illegible - verify with pharmacist]".',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              doctorName: { type: 'string' },
              clinicName: { type: 'string' },
              issuedDate: { type: 'string' },
              extractedSummary: { type: 'string' },
            },
            required: ['title', 'doctorName', 'clinicName', 'issuedDate', 'extractedSummary'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Unable to read the prescription file.' });
        return;
      }
      const data = JSON.parse(rawJson);
      res.json({
        fileName: file.originalname.slice(0, 180),
        title: String(data.title || 'Uploaded Prescription').slice(0, 140),
        doctorName: String(data.doctorName || '').slice(0, 120),
        clinicName: String(data.clinicName || '').slice(0, 140),
        issuedDate: String(data.issuedDate || '').slice(0, 10),
        extractedSummary: String(data.extractedSummary || '').slice(0, 2000),
      });
    } catch (error) {
      console.error('Prescription read error:', error);
      const { status, message } = formatAiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/symptom-info', async (req, res) => {
    const parsed = symptomSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please select at least one symptom, duration, and severity (1–10).' });
      return;
    }

    try {
      const { symptoms, duration, severity, observations } = parsed.data;
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: `Provide cautious educational information (NOT a diagnosis) for these self-reported symptoms:\nSymptoms: ${symptoms.join(', ')}\nDuration: ${duration}\nSeverity (1-10): ${severity}\nObservations: ${observations || 'None'}`,
        system_instruction:
          'You provide calm, general educational information about symptoms. Never present a confirmed disease diagnosis or prescribe medication. Always advise consulting a healthcare professional and clearly state urgent warning signs requiring immediate care.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              overview: { type: 'string' },
              possibleEducationalCauses: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    topic: { type: 'string' },
                    description: { type: 'string' },
                  },
                  required: ['topic', 'description'],
                },
              },
              generalComfortSteps: { type: 'array', items: { type: 'string' } },
              whenToSeeDoctor: { type: 'array', items: { type: 'string' } },
              urgentWarningSigns: { type: 'array', items: { type: 'string' } },
            },
            required: ['overview', 'possibleEducationalCauses', 'generalComfortSteps', 'whenToSeeDoctor', 'urgentWarningSigns'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Unable to generate educational guidance right now.' });
        return;
      }
      res.json(JSON.parse(rawJson));
    } catch (error) {
      console.error('Symptom info error:', error);
      const { status, message } = formatAiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/medicine-info', async (req, res) => {
    const parsed = medicineSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a medicine name to look up.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: `Provide neutral, educational general reference information about the medicine: "${parsed.data.query}". Do NOT prescribe, do NOT recommend starting or stopping it, and do NOT give personalized dosing changes.`,
        system_instruction:
          'You are a careful medicine safety reference assistant. Provide neutral factual overview, common side effects, general storage/food safety notes, and when to consult a pharmacist or doctor. Never prescribe or advise changing prescribed dosages.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              category: { type: 'string' },
              generalPurpose: { type: 'string' },
              commonSideEffects: { type: 'array', items: { type: 'string' } },
              safetyNotes: { type: 'array', items: { type: 'string' } },
              storageAndFoodNotes: { type: 'string' },
              whenToAskPharmacist: { type: 'string' },
            },
            required: [
              'name',
              'category',
              'generalPurpose',
              'commonSideEffects',
              'safetyNotes',
              'storageAndFoodNotes',
              'whenToAskPharmacist',
            ],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Unable to retrieve medicine reference information right now.' });
        return;
      }
      res.json(JSON.parse(rawJson));
    } catch (error) {
      console.error('Medicine info error:', error);
      const { status, message } = formatAiError(error);
      res.status(status).json({ error: message });
    }
  });

  // Multer & JSON error handler
  app.use((err: Error, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'File exceeds the 8 MB upload limit.' });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    if (err && err.message) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MediCare360 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
