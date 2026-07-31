import { Router } from 'express';
import { getPool, insertActivity } from '../db.js';
import { DEMO_TENANT_ID, DEMO_BRANCH_ID, DEMO_USER_ID } from '../../src/config/demoTenant.js';
import { getCurrentBillingPeriodKey, getDefaultDueDate } from '../../src/utils/billing.js';

const router = Router();

const parse = (row: any) => row ? {
  ...row,
  followUpNotes: typeof row.followUpNotes === 'string'
    ? JSON.parse(row.followUpNotes)
    : (row.followUpNotes ?? []),
} : null;

// GET /api/crm/leads
router.get('/', async (req, res) => {
  try {
    const { rows } = await getPool().query(
      'SELECT * FROM leads WHERE "tenantId" = $1 ORDER BY "createdAt" DESC',
      [DEMO_TENANT_ID],
    );
    res.json(rows.map(parse));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/crm/leads
router.post('/', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const l = {
      ...req.body,
      id:          `lead-${Date.now()}`,
      tenantId:    DEMO_TENANT_ID,
      branchId:    DEMO_BRANCH_ID,
      inquiryDate: now.split('T')[0],
      createdAt:   now,
      updatedAt:   now,
    };
    await pool.query(
      `INSERT INTO leads
        (id,"tenantId","branchId","assignedCounsellorId",name,email,phone,"courseOfInterest",
         "gradeOrClass",status,"inquiryDate","followUpNotes","nextFollowUpDate","rawInquiryText","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [
        l.id, l.tenantId, l.branchId, l.assignedCounsellorId ?? null,
        l.name, l.email, l.phone, l.courseOfInterest, l.gradeOrClass,
        l.status ?? 'New', l.inquiryDate, JSON.stringify(l.followUpNotes ?? []),
        l.nextFollowUpDate ?? null, l.rawInquiryText ?? null, l.createdAt, l.updatedAt,
      ],
    );

    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'lead',
      `New inquiry: ${l.name} — ${l.courseOfInterest}`, 'Admin Owner');

    const { rows } = await pool.query('SELECT * FROM leads WHERE id = $1', [l.id]);
    res.status(201).json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/crm/leads/:id
router.put('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const l = req.body;
    await pool.query(
      `UPDATE leads SET
        "assignedCounsellorId"=$1, name=$2, email=$3, phone=$4, "courseOfInterest"=$5,
        "gradeOrClass"=$6, status=$7, "followUpNotes"=$8, "nextFollowUpDate"=$9,
        "rawInquiryText"=$10, "updatedAt"=$11
       WHERE id=$12 AND "tenantId"=$13`,
      [
        l.assignedCounsellorId ?? null, l.name, l.email, l.phone, l.courseOfInterest,
        l.gradeOrClass, l.status, JSON.stringify(l.followUpNotes ?? []),
        l.nextFollowUpDate ?? null, l.rawInquiryText ?? null, now,
        req.params.id, DEMO_TENANT_ID,
      ],
    );

    const { rows } = await pool.query('SELECT * FROM leads WHERE id = $1', [req.params.id]);
    res.json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/crm/leads/:id  — hard delete
router.delete('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const { rows: found } = await pool.query(
      'SELECT name FROM leads WHERE id = $1 AND "tenantId" = $2',
      [req.params.id, DEMO_TENANT_ID],
    );
    if (!found[0]) return res.status(404).json({ error: 'Not found' });

    await pool.query('DELETE FROM leads WHERE id = $1 AND "tenantId" = $2',
      [req.params.id, DEMO_TENANT_ID]);
    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'lead',
      'Inquiry closed/archived', 'Admin Owner');
    res.json({ id: req.params.id });
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/crm/leads/:id/enroll  — atomic: create student + invoice + update lead + batch
router.post('/:id/enroll', async (req, res) => {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { batchId } = req.body as { batchId: string };
    const now  = new Date().toISOString();
    const today = now.split('T')[0];

    const { rows: leadRows } = await client.query(
      'SELECT * FROM leads WHERE id = $1 AND "tenantId" = $2',
      [req.params.id, DEMO_TENANT_ID],
    );
    if (!leadRows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Lead not found' });
    }
    const lead = parse(leadRows[0]);

    const { rows: batchRows } = await client.query('SELECT * FROM batches WHERE id = $1', [batchId]);
    const batch = batchRows[0] ?? null;
    const { rows: courseRows } = batch?.courseId
      ? await client.query('SELECT fees FROM courses WHERE id = $1', [batch.courseId])
      : { rows: [] };
    const amount = courseRows[0]?.fees ?? 45000;

    const studentId = `stu-${Date.now()}`;
    const invoiceId = `inv-${Date.now() + 1}`;

    // 1. Create student
    await client.query(
      `INSERT INTO students
        (id,"tenantId","branchId",name,email,phone,"parentName","parentPhone","parentEmail",
         "enrolledBatches",status,"joinDate","gradeOrClass",notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [
        studentId, DEMO_TENANT_ID, DEMO_BRANCH_ID,
        lead.name, lead.email, lead.phone,
        `${lead.name} Guardian`, lead.phone, lead.email,
        JSON.stringify([batchId]), 'Active', today, lead.gradeOrClass,
        `Converted from lead. Original inquiry: "${lead.rawInquiryText ?? 'None'}"`,
        now, now,
      ],
    );

    // 2. Mark lead enrolled
    await client.query(
      'UPDATE leads SET status = $1, "updatedAt" = $2 WHERE id = $3',
      ['Enrolled', now, lead.id],
    );

    // 3. Create invoice
    await client.query(
      `INSERT INTO invoices
        (id,"tenantId","branchId","studentId","studentName",amount,"dueDate",status,"paidAmount",
         "billingPeriod",items,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        invoiceId, DEMO_TENANT_ID, DEMO_BRANCH_ID, studentId, lead.name,
        amount, getDefaultDueDate(15), 'Unpaid', 0,
        getCurrentBillingPeriodKey(),
        JSON.stringify([{ description: `First Month Tuition — ${batch?.name ?? 'Academic Coaching'}`, amount }]),
        now, now,
      ],
    );

    // 4. Increment batch enrollment
    await client.query(
      'UPDATE batches SET "currentEnrollment" = "currentEnrollment" + 1, "updatedAt" = $1 WHERE id = $2',
      [now, batchId],
    );

    // 5. Log activities
    await insertActivity(client, DEMO_TENANT_ID, DEMO_USER_ID, 'student',
      `Lead converted: ${lead.name} enrolled in ${batch?.name ?? 'batch'}`, 'Admin Owner');
    await insertActivity(client, DEMO_TENANT_ID, DEMO_USER_ID, 'fee',
      `Invoice ${invoiceId} issued for ${lead.name}`, 'Admin Owner');

    await client.query('COMMIT');

    const [stuRes, invRes, updLeadRes, batchRes] = await Promise.all([
      pool.query('SELECT * FROM students WHERE id = $1', [studentId]),
      pool.query('SELECT * FROM invoices WHERE id = $1', [invoiceId]),
      pool.query('SELECT * FROM leads WHERE id = $1', [lead.id]),
      pool.query('SELECT * FROM batches WHERE id = $1', [batchId]),
    ]);

    const inv = invRes.rows[0];
    const b   = batchRes.rows[0];
    res.json({
      student: parse(stuRes.rows[0]),
      lead:    parse(updLeadRes.rows[0]),
      invoice: inv ? { ...inv, items: JSON.parse(inv.items) } : null,
      batch:   b   ? { ...b, daysOfWeek: JSON.parse(b.daysOfWeek) } : null,
    });
  } catch (err: any) {
    await client.query('ROLLBACK');
    console.error(err); res.status(500).json({ error: "Internal server error" });
  } finally {
    client.release();
  }
});

export default router;
