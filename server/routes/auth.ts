import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getPool } from '../db.js';
import { requireAuth, signToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

    const { rows } = await getPool().query(
      'SELECT * FROM users WHERE email = $1 AND "isActive" = true',
      [email.toLowerCase().trim()],
    );
    const user = rows[0];
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' });

    const token = signToken({ id: user.id, email: user.email, name: user.name, role: user.role });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (err: any) {
    console.error(err); res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/auth/me  — validate token and return current user
router.get('/me', requireAuth, (req: AuthRequest, res) => {
  res.json(req.user);
});

export default router;
