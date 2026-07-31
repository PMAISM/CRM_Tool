import { Router } from 'express';
import { getPool, insertActivity } from '../db.js';
import { DEMO_TENANT_ID, DEMO_USER_ID } from '../../src/config/demoTenant.js';

const router = Router();

const parse = (row: any) => row ? {
  ...row,
  syllabus: row.syllabus
    ? (typeof row.syllabus === 'string' ? JSON.parse(row.syllabus) : row.syllabus)
    : undefined,
} : null;

// GET /api/crm/courses
router.get('/', async (req, res) => {
  try {
    const { rows } = await getPool().query(
      'SELECT * FROM courses WHERE "tenantId" = $1 ORDER BY "createdAt" DESC',
      [DEMO_TENANT_ID],
    );
    res.json(rows.map(parse));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/crm/courses
router.post('/', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const c = {
      ...req.body,
      id:        `course-${Date.now()}`,
      tenantId:  DEMO_TENANT_ID,
      createdAt: now,
      updatedAt: now,
    };
    await pool.query(
      `INSERT INTO courses (id,"tenantId",name,code,duration,fees,description,syllabus,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        c.id, c.tenantId, c.name, c.code, c.duration, c.fees, c.description,
        c.syllabus ? JSON.stringify(c.syllabus) : null, c.createdAt, c.updatedAt,
      ],
    );

    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'batch',
      `Course added: ${c.name} (${c.code})`, 'Admin Owner');

    const { rows } = await pool.query('SELECT * FROM courses WHERE id = $1', [c.id]);
    res.status(201).json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/crm/courses/:id
router.put('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const c = req.body;
    await pool.query(
      `UPDATE courses SET name=$1,code=$2,duration=$3,fees=$4,description=$5,syllabus=$6,"updatedAt"=$7
       WHERE id=$8 AND "tenantId"=$9`,
      [
        c.name, c.code, c.duration, c.fees, c.description,
        c.syllabus ? JSON.stringify(c.syllabus) : null, now,
        req.params.id, DEMO_TENANT_ID,
      ],
    );

    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'batch',
      `Course updated: ${c.name}`, 'Admin Owner');

    const { rows } = await pool.query('SELECT * FROM courses WHERE id = $1', [req.params.id]);
    res.json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/crm/courses/:id  — also unlinks batches
router.delete('/:id', async (req, res) => {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: found } = await client.query(
      'SELECT name FROM courses WHERE id = $1 AND "tenantId" = $2',
      [req.params.id, DEMO_TENANT_ID],
    );
    if (!found[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Not found' });
    }

    const now = new Date().toISOString();
    await client.query(
      'UPDATE batches SET "courseId" = NULL, "updatedAt" = $1 WHERE "courseId" = $2 AND "tenantId" = $3',
      [now, req.params.id, DEMO_TENANT_ID],
    );
    await client.query(
      'DELETE FROM courses WHERE id = $1 AND "tenantId" = $2',
      [req.params.id, DEMO_TENANT_ID],
    );

    await client.query('COMMIT');

    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'batch',
      'Course removed from catalog. Linked batches unlinked.', 'Admin Owner');

    res.json({ id: req.params.id });
  } catch (err: any) {
    await client.query('ROLLBACK');
    console.error(err); res.status(500).json({ error: "Internal server error" });
  } finally {
    client.release();
  }
});

export default router;
