const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const rateLimit = require('express-rate-limit');
const { query } = require('../db');
const { requireAuth, signToken, setAuthCookie } = require('../middleware/auth');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false });

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  contact: z.string().max(40).optional().or(z.literal('')),
});

router.post('/register', limiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Check your details. Password needs at least 8 characters.' });
  const { name, email, password, contact } = parsed.data;
  const exists = await query('SELECT 1 FROM users WHERE email=$1', [email.toLowerCase()]);
  if (exists.rowCount) return res.status(409).json({ error: 'An account with this email already exists.' });
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await query(
    'INSERT INTO users (name,email,password_hash,contact) VALUES ($1,$2,$3,$4) RETURNING id,name,email,role',
    [name, email.toLowerCase(), hash, contact || null]
  );
  setAuthCookie(res, signToken(rows[0]));
  res.status(201).json(rows[0]);
});

router.post('/login', limiter, async (req, res) => {
  const { email = '', password = '' } = req.body || {};
  const { rows } = await query('SELECT * FROM users WHERE email=$1', [String(email).toLowerCase()]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  setAuthCookie(res, signToken(user));
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

router.post('/logout', (req, res) => { res.clearCookie('token'); res.json({ ok: true }); });

router.get('/me', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT id,name,email,role FROM users WHERE id=$1', [req.user.id]);
  if (!rows[0]) return res.status(401).json({ error: 'Account not found.' });
  res.json(rows[0]);
});

module.exports = router;
