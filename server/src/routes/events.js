const crypto = require('crypto');
const { put } = require('@vercel/blob');
const router = require('express').Router();
const { z } = require('zod');
const rateLimit = require('express-rate-limit');
const { query, log } = require('../db');
const { requireAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const ah = require('../middleware/asyncHandler');

const submitLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });
const reportLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false });

const SELECT = `
  SELECT e.id, e.title, e.venue_name, e.address, e.lat, e.lng, e.start_date::text AS start_date,
         e.end_date::text AS end_date, e.description, e.cultural_significance, e.poster_url,
         e.status, e.event_state, e.verified, e.reject_reason, e.updated_at,
         c.id AS city_id, c.name AS city, c.state, c.slug AS city_slug,
         cat.id AS category_id, cat.name AS category
  FROM events e
  JOIN cities c ON c.id = e.city_id
  JOIN categories cat ON cat.id = e.category_id`;

// ---------- lookups ----------
router.get('/cities', ah(async (req, res) => {
  const { rows } = await query(`
    SELECT c.*, COUNT(e.id) FILTER (WHERE e.status='approved' AND e.end_date >= CURRENT_DATE)::int AS upcoming_count
    FROM cities c LEFT JOIN events e ON e.city_id = c.id
    GROUP BY c.id ORDER BY c.name`);
  res.json(rows);
}));

router.get('/categories', ah(async (req, res) => {
  const { rows } = await query('SELECT * FROM categories ORDER BY name');
  res.json(rows);
}));

// ---------- public list ----------
router.get('/events', ah(async (req, res) => {
  const { city, category, from, to, q, when, past } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 50, 100);
  const where = [`e.status = 'approved'`];
  const params = [];
  const add = (sql, val) => { params.push(val); where.push(sql.replace('?', `$${params.length}`)); };

  if (city) add('c.slug = ?', city);
  if (category) add('e.category_id = ?', category);
  if (from) add('e.end_date >= ?', from);
  if (to) add('e.start_date <= ?', to);
  if (q) {
    params.push(`%${q}%`);
    where.push(`(e.title ILIKE $${params.length} OR c.name ILIKE $${params.length})`);
  }
  if (when === 'ongoing') where.push('e.start_date <= CURRENT_DATE AND e.end_date >= CURRENT_DATE');
  else if (when === 'upcoming') where.push('e.start_date > CURRENT_DATE');
  else if (!from && !to && past !== '1') where.push('e.end_date >= CURRENT_DATE');

  params.push(limit, (page - 1) * limit);
  const { rows } = await query(
    `${SELECT} WHERE ${where.join(' AND ')} ORDER BY e.start_date, e.id LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  res.json(rows);
}));

// ---------- contributor ----------
router.get('/events/mine', requireAuth, ah(async (req, res) => {
  const { rows } = await query(`${SELECT} WHERE e.submitted_by = $1 ORDER BY e.created_at DESC`, [req.user.id]);
  res.json(rows);
}));

router.get('/events/saved', requireAuth, ah(async (req, res) => {
  const { rows } = await query(
    `${SELECT} JOIN saved_events s ON s.event_id = e.id WHERE s.user_id = $1 AND e.status='approved' ORDER BY e.start_date`,
    [req.user.id]
  );
  res.json(rows);
}));

const eventSchema = z.object({
  title: z.string().min(3).max(150),
  city_id: z.coerce.number().int().positive(),
  category_id: z.coerce.number().int().positive(),
  venue_name: z.string().max(150).optional().default(''),
  address: z.string().max(300).optional().default(''),
  lat: z.preprocess((v) => (v === '' || v == null ? null : Number(v)), z.number().min(-90).max(90).nullable()),
  lng: z.preprocess((v) => (v === '' || v == null ? null : Number(v)), z.number().min(-180).max(180).nullable()),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  description: z.string().min(10).max(4000),
  cultural_significance: z.string().max(3000).optional().default(''),
}).refine((d) => d.end_date >= d.start_date, { message: 'End date cannot be before the start date.', path: ['end_date'] });

function firstError(parsed) {
  return parsed.error.issues[0]?.message?.startsWith('End date')
    ? parsed.error.issues[0].message
    : `Please check the "${parsed.error.issues[0]?.path.join('.')}" field.`;
}

async function savePoster(file) {
  if (!file) return null;
  if (file.buffer && process.env.BLOB_READ_WRITE_TOKEN) {
    const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[file.mimetype] || '.jpg';
    const blob = await put(`posters/${crypto.randomBytes(12).toString('hex')}${ext}`, file.buffer, {
      access: 'public',
      contentType: file.mimetype,
    });
    return blob.url;
  }
  return `/uploads/${file.filename}`;
}

router.post('/events', requireAuth, submitLimiter, upload.single('poster'), ah(async (req, res) => {
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: firstError(parsed) });
  const d = parsed.data;
  const poster = await savePoster(req.file);
  const { rows } = await query(
    `INSERT INTO events (title,city_id,category_id,venue_name,address,lat,lng,start_date,end_date,description,cultural_significance,poster_url,submitted_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
    [d.title, d.city_id, d.category_id, d.venue_name, d.address, d.lat, d.lng, d.start_date, d.end_date, d.description, d.cultural_significance, poster, req.user.id]
  );
  await log(req.user.id, 'submit_event', 'event', rows[0].id);
  res.status(201).json({ id: rows[0].id, status: 'pending' });
}));

router.put('/events/:id', requireAuth, upload.single('poster'), ah(async (req, res) => {
  const { rows: found } = await query('SELECT * FROM events WHERE id=$1', [req.params.id]);
  const ev = found[0];
  if (!ev) return res.status(404).json({ error: 'Event not found.' });
  if (ev.submitted_by !== req.user.id) return res.status(403).json({ error: 'You can only edit your own submissions.' });
  if (ev.status === 'approved') return res.status(400).json({ error: 'Approved events can only be changed by an admin. Use "Report" to request a correction.' });
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: firstError(parsed) });
  const d = parsed.data;
  const poster = req.file ? await savePoster(req.file) : ev.poster_url;
  await query(
    `UPDATE events SET title=$1,city_id=$2,category_id=$3,venue_name=$4,address=$5,lat=$6,lng=$7,start_date=$8,end_date=$9,
     description=$10,cultural_significance=$11,poster_url=$12,status='pending',reject_reason=NULL,updated_at=now() WHERE id=$13`,
    [d.title, d.city_id, d.category_id, d.venue_name, d.address, d.lat, d.lng, d.start_date, d.end_date, d.description, d.cultural_significance, poster, ev.id]
  );
  await log(req.user.id, 'resubmit_event', 'event', ev.id);
  res.json({ id: ev.id, status: 'pending' });
}));

// ---------- single event ----------
router.get('/events/:id', ah(async (req, res) => {
  const { rows } = await query(`${SELECT} WHERE e.id = $1`, [req.params.id]);
  const ev = rows[0];
  if (!ev) return res.status(404).json({ error: 'Event not found.' });
  if (ev.status !== 'approved') {
    // only the owner or an admin may see unpublished events
    const { readUser } = require('../middleware/auth');
    const user = readUser(req);
    const { rows: own } = await query('SELECT submitted_by FROM events WHERE id=$1', [ev.id]);
    if (!user || (user.role !== 'admin' && own[0].submitted_by !== user.id)) {
      return res.status(404).json({ error: 'Event not found.' });
    }
  }
  res.json(ev);
}));

router.post('/events/:id/report', reportLimiter, ah(async (req, res) => {
  const note = String(req.body?.note || '').trim();
  if (note.length < 5) return res.status(400).json({ error: 'Please describe what is wrong (at least 5 characters).' });
  const { rowCount } = await query('SELECT 1 FROM events WHERE id=$1 AND status=$2', [req.params.id, 'approved']);
  if (!rowCount) return res.status(404).json({ error: 'Event not found.' });
  await query('INSERT INTO reports (event_id, note) VALUES ($1,$2)', [req.params.id, note.slice(0, 1000)]);
  res.status(201).json({ ok: true });
}));

router.post('/events/:id/save', requireAuth, ah(async (req, res) => {
  const del = await query('DELETE FROM saved_events WHERE user_id=$1 AND event_id=$2', [req.user.id, req.params.id]);
  if (del.rowCount) return res.json({ saved: false });
  await query('INSERT INTO saved_events (user_id, event_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [req.user.id, req.params.id]);
  res.json({ saved: true });
}));

module.exports = router;
