# AddIT Solutions Private Limited — Coaching Institution CRM

A full-stack Customer Relationship Management (CRM) system built for coaching centers and academic institutions. Manage student records, track leads, schedule batches, handle fee billing, mark attendance, and generate AI-powered parent communications — all in one place.

---

## Features

| Module | Description |
|---|---|
| **Dashboard** | Live KPIs: active students, open leads, revenue collected, batch count, and a real-time activity feed |
| **Student Directory** | Add, edit, and soft-withdraw students; view enrolled batches, attendance history, and outstanding invoices per student |
| **Leads Pipeline** | Capture inquiries, track follow-up notes, advance leads through stages (New → Contacted → Demo Scheduled → Enrolled / Closed), and convert leads directly to enrolled students |
| **Courses Catalog** | Create and manage courses with code, duration, fees, description, and syllabus modules |
| **Batches & Schedule** | Define class batches with subject, tutor, timings, days of the week, capacity, and linked course |
| **Fees & Invoices** | Issue invoices per student per billing period, record partial or full payments, and track outstanding balances |
| **AI Communications** | Gemini-powered tools: generate personalized parent update messages and analyze lead inquiries for batch matching |

---

## Tech Stack

**Frontend**
- React 19
- TypeScript
- Tailwind CSS v4
- Vite v6
- Lucide React (icons)
- Motion (animations)

**Backend**
- Node.js + Express 4
- TypeScript (via `tsx` for dev, `esbuild` for production build)
- Google Gemini AI SDK (`@google/genai`)
- dotenv

---

## Project Structure

```
coaching-institution-crm/
├── server.ts                  # Express server: API routes + Vite dev middleware
├── vite.config.ts             # Vite + React + Tailwind config
├── tsconfig.json
├── package.json
├── .env.example               # Required environment variables
├── index.html                 # SPA entry point
└── src/
    ├── main.tsx               # React root mount
    ├── App.tsx                # Root component: state management + routing
    ├── types.ts               # TypeScript interfaces for all data models
    ├── index.css
    ├── data/
    │   └── mockData.ts        # Seed data + localStorage helpers
    └── components/
        ├── Dashboard.tsx
        ├── StudentDirectory.tsx
        ├── LeadsTracker.tsx
        ├── CoursesManager.tsx
        ├── BatchesScheduler.tsx
        ├── FeesBilling.tsx
        └── AICenter.tsx
```

---

## Data Models

All data is persisted in the browser's `localStorage` (keys prefixed with `crm_`).

| Model | Key Fields |
|---|---|
| `Student` | id, name, email, phone, parentName, parentPhone, enrolledBatches[], status, gradeOrClass |
| `Lead` | id, name, email, phone, courseOfInterest, status, followUpNotes[], nextFollowUpDate |
| `Course` | id, name, code, duration, fees, description, syllabus[] |
| `Batch` | id, name, subject, tutor, timings, maxCapacity, daysOfWeek[], courseId |
| `AttendanceRecord` | id, date, batchId, attendanceMap (studentId → Present/Absent/Late/Excused) |
| `Invoice` | id, studentId, amount, dueDate, status (Paid/Unpaid/Partial), paidAmount, items[] |
| `ActivityLog` | id, type, message, timestamp, actor |

---

## API Endpoints

All routes are served by `server.ts` on port **3000**.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/crm/ai-status` | Returns `{ configured: boolean }` — whether a valid Gemini API key is set |
| `POST` | `/api/crm/generate-message` | Generates a personalized parent/guardian update email using Gemini |
| `POST` | `/api/crm/analyze-lead` | Analyzes a raw inquiry text and returns extracted grade, subjects, timing preference, suggested batch IDs, and a draft response |

---

## Getting Started

### Prerequisites

- Node.js 18+
- A Google Gemini API key (from Google AI Studio)

### Setup

```bash
# Install dependencies
npm install

# Copy and configure environment variables
cp .env.example .env
# Edit .env and set your GEMINI_API_KEY
```

### Development

```bash
npm run dev
```

Opens the app at `http://localhost:3000` with Vite HMR.

### Production Build

```bash
npm run build
npm start
```

`build` compiles the React frontend with Vite and bundles `server.ts` with esbuild into `dist/server.cjs`. `start` runs the production server.

### Type Check

```bash
npm run lint
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Google Gemini API key for AI features |
| `APP_URL` | No | Hosted app URL (used for OAuth callbacks or self-referential links) |

---

## License

Apache-2.0 — see individual source files for license headers.
