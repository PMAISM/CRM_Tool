import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import {
  INITIAL_STUDENTS,
  INITIAL_LEADS,
  INITIAL_COURSES,
  INITIAL_BATCHES,
  INITIAL_INVOICES,
  INITIAL_ATTENDANCE,
  INITIAL_ACTIVITIES,
} from '../src/data/mockData.js';

export type Queryable = Pick<Pool, 'query'>;

let _pool: Pool | null = null;

export function getPool(): Pool {
  if (!_pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL environment variable is required');
    const isLocal = url.includes('localhost') || url.includes('127.0.0.1');
    _pool = new Pool({
      connectionString: url,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
    // Prevent unhandled 'error' events from crashing the process
    _pool.on('error', (err) => {
      console.error('[Pool] Idle client error:', err.message);
    });
  }
  return _pool;
}

export async function initDb(): Promise<void> {
  const pool = getPool();
  await createSchema(pool);
  await seedDefaultUsers(pool);
  if (process.env.SEED_DEMO_DATA === 'true') {
    await seedIfEmpty(pool);
  }
}

// ─── Schema ───────────────────────────────────────────────────────────────────
async function createSchema(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      "tenantId" TEXT NOT NULL,
      "branchId" TEXT NOT NULL,
      "assignedCounsellorId" TEXT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      "parentName" TEXT NOT NULL,
      "parentPhone" TEXT NOT NULL,
      "parentEmail" TEXT,
      "enrolledBatches" TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'Active',
      "joinDate" TEXT NOT NULL,
      "gradeOrClass" TEXT NOT NULL,
      notes TEXT,
      "createdAt" TEXT NOT NULL,
      "updatedAt" TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      "tenantId" TEXT NOT NULL,
      "branchId" TEXT NOT NULL,
      "assignedCounsellorId" TEXT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      "courseOfInterest" TEXT NOT NULL,
      "gradeOrClass" TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      "inquiryDate" TEXT NOT NULL,
      "followUpNotes" TEXT NOT NULL DEFAULT '[]',
      "nextFollowUpDate" TEXT,
      "rawInquiryText" TEXT,
      "createdAt" TEXT NOT NULL,
      "updatedAt" TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      "tenantId" TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      duration TEXT NOT NULL,
      fees REAL NOT NULL DEFAULT 0,
      description TEXT NOT NULL DEFAULT '',
      syllabus TEXT,
      "createdAt" TEXT NOT NULL,
      "updatedAt" TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS batches (
      id TEXT PRIMARY KEY,
      "tenantId" TEXT NOT NULL,
      "branchId" TEXT NOT NULL,
      "courseId" TEXT,
      name TEXT NOT NULL,
      subject TEXT NOT NULL,
      tutor TEXT NOT NULL,
      timings TEXT NOT NULL,
      "maxCapacity" INTEGER NOT NULL DEFAULT 0,
      "currentEnrollment" INTEGER NOT NULL DEFAULT 0,
      "daysOfWeek" TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'active',
      "createdAt" TEXT NOT NULL,
      "updatedAt" TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      "tenantId" TEXT NOT NULL,
      "branchId" TEXT NOT NULL,
      "studentId" TEXT NOT NULL,
      "studentName" TEXT NOT NULL,
      amount REAL NOT NULL DEFAULT 0,
      "dueDate" TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Unpaid',
      "paidAmount" REAL NOT NULL DEFAULT 0,
      "paymentDate" TEXT,
      "billingPeriod" TEXT NOT NULL,
      items TEXT NOT NULL DEFAULT '[]',
      "createdAt" TEXT NOT NULL,
      "updatedAt" TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      "tenantId" TEXT NOT NULL,
      "branchId" TEXT NOT NULL,
      date TEXT NOT NULL,
      "batchId" TEXT NOT NULL,
      "attendanceMap" TEXT NOT NULL DEFAULT '{}',
      "createdAt" TEXT NOT NULL,
      "updatedAt" TEXT NOT NULL,
      UNIQUE("tenantId", "batchId", date)
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'staff',
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "createdAt" TEXT NOT NULL,
      "updatedAt" TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      "tenantId" TEXT NOT NULL,
      "actorUserId" TEXT,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      actor TEXT NOT NULL DEFAULT 'Admin Owner',
      "createdAt" TEXT NOT NULL,
      "updatedAt" TEXT NOT NULL
    );
  `);
}

// ─── Default users ────────────────────────────────────────────────────────────
async function seedDefaultUsers(pool: Pool): Promise<void> {
  const now = new Date().toISOString();
  const users = [
    { id: 'user_admin_1', name: 'Admin', email: 'admin@pmaism.com', password: 'Admin@123', role: 'admin' },
    { id: 'user_staff_1', name: 'Staff', email: 'staff@pmaism.com', password: 'Staff@123', role: 'staff' },
  ];
  for (const u of users) {
    const { rows } = await pool.query('SELECT id FROM users WHERE email = $1', [u.email]);
    if (rows.length === 0) {
      const hash = await bcrypt.hash(u.password, 10);
      await pool.query(
        `INSERT INTO users (id,name,email,password,role,"isActive","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [u.id, u.name, u.email, hash, u.role, true, now, now],
      );
    }
  }
}

// ─── Seed helpers ─────────────────────────────────────────────────────────────
const j = (v: any): any =>
  Array.isArray(v) || (v && typeof v === 'object') ? JSON.stringify(v) : (v ?? null);

async function ins(
  pool: Pool,
  table: string,
  cols: string[],
  vals: any[],
): Promise<void> {
  const quoted = cols.map(c => (/[A-Z]/.test(c) ? `"${c}"` : c)).join(', ');
  const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
  await pool.query(`INSERT INTO ${table} (${quoted}) VALUES (${placeholders})`, vals);
}

async function seedIfEmpty(pool: Pool): Promise<void> {
  const { rows } = await pool.query('SELECT COUNT(*) AS n FROM courses');
  if (parseInt(rows[0].n, 10) > 0) return;

  for (const s of INITIAL_STUDENTS) {
    await ins(pool, 'students', [
      'id','tenantId','branchId','assignedCounsellorId','name','email','phone',
      'parentName','parentPhone','parentEmail','enrolledBatches','status',
      'joinDate','gradeOrClass','notes','createdAt','updatedAt',
    ], [
      s.id, s.tenantId, s.branchId, s.assignedCounsellorId ?? null,
      s.name, s.email, s.phone, s.parentName, s.parentPhone, s.parentEmail ?? null,
      j(s.enrolledBatches), s.status, s.joinDate, s.gradeOrClass, s.notes ?? null,
      s.createdAt, s.updatedAt,
    ]);
  }

  for (const l of INITIAL_LEADS) {
    await ins(pool, 'leads', [
      'id','tenantId','branchId','assignedCounsellorId','name','email','phone',
      'courseOfInterest','gradeOrClass','status','inquiryDate','followUpNotes',
      'nextFollowUpDate','rawInquiryText','createdAt','updatedAt',
    ], [
      l.id, l.tenantId, l.branchId, l.assignedCounsellorId ?? null,
      l.name, l.email, l.phone, l.courseOfInterest, l.gradeOrClass, l.status,
      l.inquiryDate, j(l.followUpNotes), l.nextFollowUpDate ?? null,
      l.rawInquiryText ?? null, l.createdAt, l.updatedAt,
    ]);
  }

  for (const c of INITIAL_COURSES) {
    await ins(pool, 'courses', [
      'id','tenantId','name','code','duration','fees','description','syllabus','createdAt','updatedAt',
    ], [
      c.id, c.tenantId, c.name, c.code, c.duration, c.fees,
      c.description, j(c.syllabus ?? null), c.createdAt, c.updatedAt,
    ]);
  }

  for (const b of INITIAL_BATCHES) {
    await ins(pool, 'batches', [
      'id','tenantId','branchId','courseId','name','subject','tutor','timings',
      'maxCapacity','currentEnrollment','daysOfWeek','status','createdAt','updatedAt',
    ], [
      b.id, b.tenantId, b.branchId, b.courseId ?? null,
      b.name, b.subject, b.tutor, b.timings, b.maxCapacity, b.currentEnrollment,
      j(b.daysOfWeek), b.status, b.createdAt, b.updatedAt,
    ]);
  }

  for (const i of INITIAL_INVOICES) {
    await ins(pool, 'invoices', [
      'id','tenantId','branchId','studentId','studentName','amount','dueDate',
      'status','paidAmount','paymentDate','billingPeriod','items','createdAt','updatedAt',
    ], [
      i.id, i.tenantId, i.branchId, i.studentId, i.studentName,
      i.amount, i.dueDate, i.status, i.paidAmount, i.paymentDate ?? null,
      i.billingPeriod, j(i.items), i.createdAt, i.updatedAt,
    ]);
  }

  for (const a of INITIAL_ATTENDANCE) {
    await ins(pool, 'attendance', [
      'id','tenantId','branchId','date','batchId','attendanceMap','createdAt','updatedAt',
    ], [
      a.id, a.tenantId, a.branchId, a.date, a.batchId,
      j(a.attendanceMap), a.createdAt, a.updatedAt,
    ]);
  }

  for (const ac of INITIAL_ACTIVITIES) {
    await ins(pool, 'activities', [
      'id','tenantId','actorUserId','type','message','timestamp','actor','createdAt','updatedAt',
    ], [
      ac.id, ac.tenantId, ac.actorUserId ?? null, ac.type,
      ac.message, ac.timestamp, ac.actor, ac.createdAt, ac.updatedAt,
    ]);
  }

  console.log('[DB] Seeded demo data.');
}

// ─── Shared activity logger ───────────────────────────────────────────────────
export async function insertActivity(
  db: Queryable,
  tenantId: string,
  actorUserId: string,
  type: string,
  message: string,
  actor: string,
): Promise<void> {
  const now = new Date().toISOString();
  await db.query(
    `INSERT INTO activities (id,"tenantId","actorUserId",type,message,timestamp,actor,"createdAt","updatedAt")
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      tenantId, actorUserId, type, message, now, actor, now, now,
    ],
  );
}
