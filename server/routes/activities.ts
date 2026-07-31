import { Router } from 'express';
import { getPool } from '../db.js';
import { DEMO_TENANT_ID, DEMO_USER_ID } from '../../src/config/demoTenant.js';

const router = Router();

// GET /api/crm/activities
router.get('/', async (req, res) => {
  try {
    const { rows } = await getPool().query(
      'SELECT * FROM activities WHERE "tenantId" = $1 ORDER BY timestamp DESC LIMIT 50',
      [DEMO_TENANT_ID],
    );
    res.json(rows);
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/crm/activities
router.post('/', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const act = {
      ...req.body,
      id:          req.body.id ?? `act-${Date.now()}`,
      tenantId:    DEMO_TENANT_ID,
      actorUserId: req.body.actorUserId ?? DEMO_USER_ID,
      timestamp:   req.body.timestamp ?? now,
      actor:       req.body.actor ?? 'Admin Owner',
      createdAt:   now,
      updatedAt:   now,
    };
    await pool.query(
      `INSERT INTO activities (id,"tenantId","actorUserId",type,message,timestamp,actor,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (id) DO NOTHING`,
      [act.id, act.tenantId, act.actorUserId, act.type, act.message,
       act.timestamp, act.actor, act.createdAt, act.updatedAt],
    );

    const { rows } = await pool.query('SELECT * FROM activities WHERE id = $1', [act.id]);
    res.status(201).json(rows[0]);
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
