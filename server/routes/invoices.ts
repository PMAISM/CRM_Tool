import { Router } from 'express';
import { getPool, insertActivity } from '../db.js';
import { DEMO_TENANT_ID, DEMO_BRANCH_ID, DEMO_USER_ID } from '../../src/config/demoTenant.js';

const router = Router();

const parse = (row: any) => row ? {
  ...row,
  items: typeof row.items === 'string' ? JSON.parse(row.items) : (row.items ?? []),
} : null;

// GET /api/crm/invoices
router.get('/', async (req, res) => {
  try {
    const { rows } = await getPool().query(
      'SELECT * FROM invoices WHERE "tenantId" = $1 ORDER BY "createdAt" DESC',
      [DEMO_TENANT_ID],
    );
    res.json(rows.map(parse));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/crm/invoices
router.post('/', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const inv = {
      ...req.body,
      id:        `inv-${Date.now()}`,
      tenantId:  DEMO_TENANT_ID,
      branchId:  DEMO_BRANCH_ID,
      createdAt: now,
      updatedAt: now,
    };
    await pool.query(
      `INSERT INTO invoices
        (id,"tenantId","branchId","studentId","studentName",amount,"dueDate",status,"paidAmount",
         "paymentDate","billingPeriod",items,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        inv.id, inv.tenantId, inv.branchId, inv.studentId, inv.studentName,
        inv.amount, inv.dueDate, inv.status ?? 'Unpaid', inv.paidAmount ?? 0,
        inv.paymentDate ?? null, inv.billingPeriod,
        JSON.stringify(inv.items ?? []), inv.createdAt, inv.updatedAt,
      ],
    );

    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'fee',
      `Invoice issued: ${inv.id} for ${inv.studentName}`, 'Admin Owner');

    const { rows } = await pool.query('SELECT * FROM invoices WHERE id = $1', [inv.id]);
    res.status(201).json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/crm/invoices/:id/payment  — record a payment
router.patch('/:id/payment', async (req, res) => {
  try {
    const pool = getPool();
    const now = new Date().toISOString();
    const { amount } = req.body as { amount: number };

    const { rows: found } = await pool.query(
      'SELECT * FROM invoices WHERE id = $1 AND "tenantId" = $2',
      [req.params.id, DEMO_TENANT_ID],
    );
    if (!found[0]) return res.status(404).json({ error: 'Not found' });

    const existing = parse(found[0]);
    const newPaid   = existing.paidAmount + amount;
    const newStatus = newPaid >= existing.amount ? 'Paid' : 'Partial';
    const today     = now.split('T')[0];

    await pool.query(
      `UPDATE invoices SET "paidAmount"=$1,status=$2,"paymentDate"=$3,"updatedAt"=$4
       WHERE id=$5 AND "tenantId"=$6`,
      [newPaid, newStatus, today, now, req.params.id, DEMO_TENANT_ID],
    );

    await insertActivity(pool, DEMO_TENANT_ID, DEMO_USER_ID, 'fee',
      `₹${amount.toLocaleString('en-IN')} collected from ${existing.studentName} (${req.params.id})`,
      'Admin Owner');

    const { rows } = await pool.query('SELECT * FROM invoices WHERE id = $1', [req.params.id]);
    res.json(parse(rows[0]));
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
