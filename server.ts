/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

// ─── CRM data routes ──────────────────────────────────────────────────────────
import { initDb } from './server/db.js';
import authRouter from './server/routes/auth.js';
import { requireAuth, requireAdmin } from './server/middleware/auth.js';
import studentsRouter  from './server/routes/students.js';
import leadsRouter     from './server/routes/leads.js';
import coursesRouter   from './server/routes/courses.js';
import batchesRouter   from './server/routes/batches.js';
import invoicesRouter  from './server/routes/invoices.js';
import attendanceRouter from './server/routes/attendance.js';
import activitiesRouter from './server/routes/activities.js';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.APP_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10kb' }));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
});

const PORT = 3000;

// ─── Initialise DB (creates schema + seeds on first run) ──────────────────────

// ─── Auth routes (public) ─────────────────────────────────────────────────────
app.use('/api/auth/login', loginLimiter);
app.use('/api/auth', authRouter);

// ─── Mount CRM CRUD routes (protected) ───────────────────────────────────────
app.use('/api/crm/students',   requireAuth, studentsRouter);
app.use('/api/crm/leads',      requireAuth, leadsRouter);
app.use('/api/crm/courses',    requireAuth, coursesRouter);
app.use('/api/crm/batches',    requireAuth, batchesRouter);
app.use('/api/crm/invoices',   requireAuth, requireAdmin, invoicesRouter);
app.use('/api/crm/attendance', requireAuth, attendanceRouter);
app.use('/api/crm/activities', requireAuth, activitiesRouter);

// Lazy initialization of Gemini client to prevent crash on startup if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required but missing.');
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Check if Gemini API Key is configured (for frontend visual warnings)
app.get('/api/crm/ai-status', requireAuth, (req, res) => {
  const hasKey = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY';
  res.json({ configured: hasKey });
});

// API endpoint to generate high-quality personalized notification message for parents
app.post('/api/crm/generate-message', requireAuth, async (req, res) => {
  try {
    const { student, batchNames, attendanceRate, recentGrades, customComments } = req.body;

    // TODO: Production backend must resolve institution identity from the authenticated
    // tenant context (JWT / session), NOT from the request payload.
    // The institutionName below is accepted from the client for demo display only.
    // In production, look up tenant.legalName from the database using the verified tenantId.
    const institutionName: string =
      typeof req.body.institutionName === 'string' && req.body.institutionName.trim()
        ? req.body.institutionName.trim()
        : 'The Institution';

    const emailFooter = `The Academic Office, ${institutionName}`;

    const prompt = `You are the lead academic administrator/coordinator of a prestigious coaching institute.
Draft a warm, highly professional, encouraging, and informative update message (suitable for email or WhatsApp) to the student's parent/guardian.

Student Details:
- Student Name: ${student.name}
- Grade/Class: ${student.gradeOrClass}
- Enrolled Classes: ${batchNames.join(', ')}
- Attendance Rate: ${attendanceRate}%
- Recent Performance Notes: ${student.notes || 'N/A'}
- Custom Tutor Comments to include: "${customComments || 'Always shows keen interest and behaves respectfully.'}"

Rules:
1. Speak directly to the Parent/Guardian (${student.parentName}).
2. Sound warm, polite, supportive, and scholarly. Emphasize partnership in the child's academic journey.
3. Keep it balanced: celebrate their strengths while gently highlighting growth opportunities if notes indicate.
4. Keep the output under 250 words. Do not use generic placeholders. Signature should be "${emailFooter}".`;

    const ai = getGeminiClient();
    const result = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ success: true, message: result.text });
  } catch (error: any) {
    console.error('Error in /api/crm/generate-message:', error);
    res.status(500).json({ success: false, error: 'Failed to generate message.' });
  }
});

// API endpoint to analyze custom client inquiries / leads
app.post('/api/crm/analyze-lead', requireAuth, async (req, res) => {
  try {
    const { leadName, inquiryText, availableBatches } = req.body;

    const prompt = `You are an Admissions Assistant at a premium coaching center.
An inquiry has been received from ${leadName || 'a prospective student/parent'}:
Inquiry Text: "${inquiryText}"

We offer the following classes/batches:
${JSON.stringify(availableBatches, null, 2)}

Analyze this inquiry and return a JSON response containing:
1. "gradeExtract": The identified grade or educational level of the student (e.g. "Grade 11", "Unspecified").
2. "subjectExtract": The key subjects or topics of interest (e.g. "Mathematics", "Physics").
3. "timingExtract": Preferred timing if mentioned, otherwise "No preferred timing".
4. "suggestedBatchIds": An array of batch IDs from our available list that match their request.
5. "suggestedResponse": A warm, professional, personalized email/text draft inviting them for a free evaluation or trial class in the matched batch, directly addressing their specific requests.

Please follow the requested JSON format exactly.`;

    const ai = getGeminiClient();
    const result = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            gradeExtract: { type: Type.STRING },
            subjectExtract: { type: Type.STRING },
            timingExtract: { type: Type.STRING },
            suggestedBatchIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            suggestedResponse: { type: Type.STRING },
          },
          required: ['gradeExtract', 'subjectExtract', 'timingExtract', 'suggestedBatchIds', 'suggestedResponse'],
        },
      },
    });

    const parsed = JSON.parse(result.text || '{}');
    res.json({ success: true, analysis: parsed });
  } catch (error: any) {
    console.error('Error in /api/crm/analyze-lead:', error);
    res.status(500).json({ success: false, error: 'Failed to analyze lead inquiry.' });
  }
});

// Set up static serving or Vite dev middleware
async function startServer() {
  await initDb();
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
