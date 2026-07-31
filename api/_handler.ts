import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { initDb } from '../server/db.js';
import authRouter from '../server/routes/auth.js';
import { requireAuth, requireAdmin } from '../server/middleware/auth.js';
import studentsRouter  from '../server/routes/students.js';
import leadsRouter     from '../server/routes/leads.js';
import coursesRouter   from '../server/routes/courses.js';
import batchesRouter   from '../server/routes/batches.js';
import invoicesRouter  from '../server/routes/invoices.js';
import attendanceRouter from '../server/routes/attendance.js';
import activitiesRouter from '../server/routes/activities.js';

dotenv.config();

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

// DB schema init — idempotent, safe on every cold start
initDb().catch(console.error);

// Health check — no auth, no DB
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', env: { db: !!process.env.DATABASE_URL, jwt: !!process.env.JWT_SECRET } });
});

// ─── Auth routes (public) ─────────────────────────────────────────────────────
app.use('/api/auth/login', loginLimiter);
app.use('/api/auth', authRouter);

// ─── CRM routes (protected) ───────────────────────────────────────────────────
app.use('/api/crm/students',   requireAuth, studentsRouter);
app.use('/api/crm/leads',      requireAuth, leadsRouter);
app.use('/api/crm/courses',    requireAuth, coursesRouter);
app.use('/api/crm/batches',    requireAuth, batchesRouter);
app.use('/api/crm/invoices',   requireAuth, requireAdmin, invoicesRouter);
app.use('/api/crm/attendance', requireAuth, attendanceRouter);
app.use('/api/crm/activities', requireAuth, activitiesRouter);

// ─── Gemini AI (lazy-loaded to avoid ESM bundling issues) ────────────────────
let aiClient: any = null;
async function getGeminiClient(): Promise<any> {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY environment variable is required but missing.');
    const { GoogleGenAI } = await import('@google/genai');
    aiClient = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
  }
  return aiClient;
}

app.get('/api/crm/ai-status', requireAuth, (req, res) => {
  const hasKey = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY';
  res.json({ configured: hasKey });
});

app.post('/api/crm/generate-message', requireAuth, async (req, res) => {
  try {
    const { student, batchNames, attendanceRate, customComments } = req.body;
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

    const result = await (await getGeminiClient()).models.generateContent({ model: 'gemini-3.5-flash', contents: prompt });
    res.json({ success: true, message: result.text });
  } catch (error: any) {
    console.error('Error in /api/crm/generate-message:', error);
    res.status(500).json({ success: false, error: 'Failed to generate message.' });
  }
});

app.post('/api/crm/analyze-lead', requireAuth, async (req, res) => {
  try {
    const { leadName, inquiryText, availableBatches } = req.body;

    const prompt = `You are an Admissions Assistant at a premium coaching center.
An inquiry has been received from ${leadName || 'a prospective student/parent'}:
Inquiry Text: "${inquiryText}"

We offer the following classes/batches:
${JSON.stringify(availableBatches, null, 2)}

Analyze this inquiry and return a JSON response containing:
1. "gradeExtract": The identified grade or educational level of the student.
2. "subjectExtract": The key subjects or topics of interest.
3. "timingExtract": Preferred timing if mentioned, otherwise "No preferred timing".
4. "suggestedBatchIds": An array of batch IDs from our available list that match their request.
5. "suggestedResponse": A warm, professional, personalized email/text draft.

Please follow the requested JSON format exactly.`;

    const { Type } = await import('@google/genai');
    const result = await (await getGeminiClient()).models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            gradeExtract:      { type: Type.STRING },
            subjectExtract:    { type: Type.STRING },
            timingExtract:     { type: Type.STRING },
            suggestedBatchIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestedResponse: { type: Type.STRING },
          },
          required: ['gradeExtract', 'subjectExtract', 'timingExtract', 'suggestedBatchIds', 'suggestedResponse'],
        },
      },
    });

    res.json({ success: true, analysis: JSON.parse(result.text || '{}') });
  } catch (error: any) {
    console.error('Error in /api/crm/analyze-lead:', error);
    res.status(500).json({ success: false, error: 'Failed to analyze lead inquiry.' });
  }
});

// Global error handler — catches any next(err) or unhandled throws in routes
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Unhandled]', err);
  res.status(500).json({ error: 'Internal server error' });
});

export default app;
