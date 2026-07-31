import { Router } from 'express';
import { getPool, insertActivity } from '../db.js';
import { DEMO_TENANT_ID, DEMO_BRANCH_ID, DEMO_USER_ID } from '../../src/config/demoTenant.js';

const router = Router();

const parse = (row: any) => row ? {
  ...row,
  daysOfWeek: typeof row.daysOfWeek === 'string'
    ? JSON.parse(row.daysOfWeek)
    : (row.daysOfWeek ?? []),
} : null;

// GET /api/crm/batches
router.get('/', async (req, res) => {
  try {
    const { rows } = await getPool().query(
      'SELECT * FROM batches WHERE "tenantId" = $1 ORDER BY "createdAt" DESC',
      [DEMO_TENANT_ID],
    );
    res.json(rows.map(parse));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/crm/batches
router.post('/', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const b = {
      ...req.body,
      id:                `batch-${Date.now()}`,
      tenantId:          DEMO_TENANT_ID,
      branchId:          DEMO_BRANCH_ID,
      currentEnrollment: 0,
      status:            'active',
      createdAt:         now,
      updatedAt:         now,
    };
    await pool.query(
      `INSERT INTO batches
        (id,"tenantId","branchId","courseId",name,subject,tutor,timings,"maxCapacity",
         "currentEnrollment","daysOfWeek",status,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        b.id, b.tenantId, b.branchId, b.courseId ?? null,
        b.name, b.subject, b.tutor, b.timings, b.maxCapacity,
        b.currentEnrollment, JSON.stringify(b.daysOfWeek ?? []),
        b.status, b.createdAt, b.updatedAt,
      ],
    );

    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'batch',
      `New batch created: ${b.name}`, 'Admin Owner');

    const { rows } = await pool.query('SELECT * FROM batches WHERE id = $1', [b.id]);
    res.status(201).json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/crm/batches/:id
router.put('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const b = req.body;
    await pool.query(
      `UPDATE batches SET
        "courseId"=$1,name=$2,subject=$3,tutor=$4,timings=$5,"maxCapacity"=$6,
        "currentEnrollment"=$7,"daysOfWeek"=$8,status=$9,"updatedAt"=$10
       WHERE id=$11 AND "tenantId"=$12`,
      [
        b.courseId ?? null, b.name, b.subject, b.tutor, b.timings,
        b.maxCapacity, b.currentEnrollment, JSON.stringify(b.daysOfWeek ?? []),
        b.status, now, req.params.id, DEMO_TENANT_ID,
      ],
    );

    const { rows } = await pool.query('SELECT * FROM batches WHERE id = $1', [req.params.id]);
    res.json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/crm/batches/:id
router.delete('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const { rows: found } = await pool.query(
      'SELECT name FROM batches WHERE id = $1 AND "tenantId" = $2',
      [req.params.id, DEMO_TENANT_ID],
    );
    if (!found[0]) return res.status(404).json({ error: 'Not found' });

    await pool.query('DELETE FROM batches WHERE id = $1 AND "tenantId" = $2',
      [req.params.id, DEMO_TENANT_ID]);
    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'batch',
      `Batch discontinued: ${found[0].name}`, 'Admin Owner');
    res.json({ id: req.params.id });
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
