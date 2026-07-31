import { Router } from 'express';
import { getPool, insertActivity } from '../db.js';
import { DEMO_TENANT_ID, DEMO_BRANCH_ID, DEMO_USER_ID } from '../../src/config/demoTenant.js';

const router = Router();

const parse = (row: any) => row ? {
  ...row,
  attendanceMap: typeof row.attendanceMap === 'string'
    ? JSON.parse(row.attendanceMap)
    : (row.attendanceMap ?? {}),
} : null;

// GET /api/crm/attendance
router.get('/', async (req, res) => {
  try {
    const { rows } = await getPool().query(
      'SELECT * FROM attendance WHERE "tenantId" = $1 ORDER BY date DESC',
      [DEMO_TENANT_ID],
    );
    res.json(rows.map(parse));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/crm/attendance  — upsert (replace if batchId+date already exists)
router.post('/', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const { batchId, date, attendanceMap } = req.body;

    const { rows: existing } = await pool.query(
      'SELECT id FROM attendance WHERE "tenantId"=$1 AND "batchId"=$2 AND date=$3',
      [DEMO_TENANT_ID, batchId, date],
    );
    const id = existing[0]?.id ?? `att-${Date.now()}`;

    await pool.query(
      `INSERT INTO attendance (id,"tenantId","branchId",date,"batchId","attendanceMap","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT ("tenantId","batchId",date)
       DO UPDATE SET "attendanceMap"=EXCLUDED."attendanceMap","updatedAt"=EXCLUDED."updatedAt"`,
      [id, DEMO_TENANT_ID, DEMO_BRANCH_ID, date, batchId,
       JSON.stringify(attendanceMap ?? {}), now, now],
    );

    const { rows: batchRows } = await pool.query('SELECT name FROM batches WHERE id=$1', [batchId]);
    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'attendance',
      `Attendance marked for ${batchRows[0]?.name ?? 'Batch'} on ${date}`, 'Admin Owner');

    const { rows } = await pool.query(
      'SELECT * FROM attendance WHERE "tenantId"=$1 AND "batchId"=$2 AND date=$3',
      [DEMO_TENANT_ID, batchId, date],
    );
    res.json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
