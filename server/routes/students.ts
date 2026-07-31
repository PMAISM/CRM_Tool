import { Router } from 'express';
import { getPool, insertActivity } from '../db.js';
import { DEMO_TENANT_ID, DEMO_BRANCH_ID, DEMO_USER_ID } from '../../src/config/demoTenant.js';

const router = Router();

const parse = (row: any) => row ? {
  ...row,
  enrolledBatches: typeof row.enrolledBatches === 'string'
    ? JSON.parse(row.enrolledBatches)
    : (row.enrolledBatches ?? []),
} : null;

// GET /api/crm/students
router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const { rows } = await pool.query(
      'SELECT * FROM students WHERE "tenantId" = $1 ORDER BY "createdAt" DESC',
      [DEMO_TENANT_ID],
    );
    res.json(rows.map(parse));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/crm/students
router.post('/', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const s = {
      ...req.body,
      id:        `stu-${Date.now()}`,
      tenantId:  DEMO_TENANT_ID,
      branchId:  DEMO_BRANCH_ID,
      joinDate:  now.split('T')[0],
      createdAt: now,
      updatedAt: now,
    };
    await pool.query(
      `INSERT INTO students
        (id,"tenantId","branchId","assignedCounsellorId",name,email,phone,"parentName","parentPhone",
         "parentEmail","enrolledBatches",status,"joinDate","gradeOrClass",notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
      [
        s.id, s.tenantId, s.branchId, s.assignedCounsellorId ?? null,
        s.name, s.email, s.phone, s.parentName, s.parentPhone, s.parentEmail ?? null,
        JSON.stringify(s.enrolledBatches ?? []), s.status ?? 'Active', s.joinDate,
        s.gradeOrClass, s.notes ?? null, s.createdAt, s.updatedAt,
      ],
    );

    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'student',
      `Enrolled: ${s.name} (${s.gradeOrClass})`, 'Admin Owner');

    const { rows } = await pool.query('SELECT * FROM students WHERE id = $1', [s.id]);
    res.status(201).json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/crm/students/:id
router.put('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const s = req.body;
    await pool.query(
      `UPDATE students SET
        "assignedCounsellorId"=$1, name=$2, email=$3, phone=$4, "parentName"=$5,
        "parentPhone"=$6, "parentEmail"=$7, "enrolledBatches"=$8, status=$9,
        "gradeOrClass"=$10, notes=$11, "updatedAt"=$12
       WHERE id=$13 AND "tenantId"=$14`,
      [
        s.assignedCounsellorId ?? null, s.name, s.email, s.phone, s.parentName,
        s.parentPhone, s.parentEmail ?? null, JSON.stringify(s.enrolledBatches ?? []),
        s.status, s.gradeOrClass, s.notes ?? null, now, req.params.id, DEMO_TENANT_ID,
      ],
    );

    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'student',
      `Updated profile: ${s.name}`, 'Admin Owner');

    const { rows } = await pool.query('SELECT * FROM students WHERE id = $1', [req.params.id]);
    res.json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/crm/students/:id  — soft delete (set Inactive)
router.delete('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const { rows: found } = await pool.query(
      'SELECT name FROM students WHERE id = $1 AND "tenantId" = $2',
      [req.params.id, DEMO_TENANT_ID],
    );
    if (!found[0]) return res.status(404).json({ error: 'Not found' });

    await pool.query(
      'UPDATE students SET status = $1, "updatedAt" = $2 WHERE id = $3 AND "tenantId" = $4',
      ['Inactive', now, req.params.id, DEMO_TENANT_ID],
    );

    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'student',
      `${found[0].name} marked Inactive`, 'Admin Owner');

    const { rows } = await pool.query('SELECT * FROM students WHERE id = $1', [req.params.id]);
    res.json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
