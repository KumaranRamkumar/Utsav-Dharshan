const router = require('express').Router();
const { query, log } = require('../db');
const { requireAdmin } = require('../middleware/auth');
const ah = require('../middleware/asyncHandler');

router.use(requireAdmin);

const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

router.get('/events', ah(async (req, res) => {
  const { status, q } = req.query;
  const params = [];
  const where = [];
  if (status) { params.push(status); where.push(`e.status = $${params.length}`); }
  if (q) { params.push(`%${q}%`); where.push(`e.title ILIKE $${params.length}`); }
  const { rows } = await query(
    `SELECT e.id, e.title, e.venue_name, e.start_date::text AS start_date, e.end_date::text AS end_date,
            e.description, e.cultural_significance, e.poster_url, e.status, e.event_state, e.verified, e.reject_reason,
            c.name AS city, cat.name AS category, u.name AS submitted_by_name, u.contact AS submitter_contact
     FROM events e JOIN cities c ON c.id=e.city_id JOIN categories cat ON cat.id=e.category_id
     LEFT JOIN users u ON u.id=e.submitted_by
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY e.created_at DESC LIMIT 200`, params);
  res.json(rows);
}));

router.patch('/events/:id/approve', ah(async (req, res) => {
  const { rowCount } = await query(
    `UPDATE events SET status='approved', reject_reason=NULL, reviewed_by=$1, updated_at=now() WHERE id=$2`,
    [req.user.id, req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Event not found.' });
  await log(req.user.id, 'approve_event', 'event', +req.params.id);
  res.json({ ok: true });
}));

router.patch('/events/:id/reject', ah(async (req, res) => {
  const reason = String(req.body?.reason || '').trim();
  if (!reason) return res.status(400).json({ error: 'Give a reason so the contributor can fix the listing.' });
  await query(`UPDATE events SET status='rejected', reject_reason=$1, reviewed_by=$2, updated_at=now() WHERE id=$3`,
    [reason, req.user.id, req.params.id]);
  await log(req.user.id, 'reject_event', 'event', +req.params.id);
  res.json({ ok: true });
}));

// verified badge and event state (scheduled / rescheduled / cancelled)
router.patch('/events/:id/flags', ah(async (req, res) => {
  const { verified, event_state } = req.body || {};
  if (event_state && !['scheduled', 'rescheduled', 'cancelled'].includes(event_state)) {
    return res.status(400).json({ error: 'Invalid event state.' });
  }
  await query(
    `UPDATE events SET verified = COALESCE($1, verified), event_state = COALESCE($2, event_state), updated_at=now() WHERE id=$3`,
    [typeof verified === 'boolean' ? verified : null, event_state || null, req.params.id]);
  await log(req.user.id, 'update_flags', 'event', +req.params.id);
  res.json({ ok: true });
}));

router.delete('/events/:id', ah(async (req, res) => {
  await query('DELETE FROM events WHERE id=$1', [req.params.id]);
  await log(req.user.id, 'delete_event', 'event', +req.params.id);
  res.json({ ok: true });
}));

// categories & cities
router.post('/categories', ah(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Name is required.' });
  const { rows } = await query('INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING RETURNING *', [name]);
  res.status(201).json(rows[0] || { name });
}));

router.delete('/categories/:id', ah(async (req, res) => {
  const used = await query('SELECT 1 FROM events WHERE category_id=$1 LIMIT 1', [req.params.id]);
  if (used.rowCount) return res.status(400).json({ error: 'This category is used by events and cannot be deleted.' });
  await query('DELETE FROM categories WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

router.post('/cities', ah(async (req, res) => {
  const { name, state, lat, lng } = req.body || {};
  if (!name || !state) return res.status(400).json({ error: 'City name and state are required.' });
  const { rows } = await query(
    'INSERT INTO cities (name,state,slug,lat,lng) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (slug) DO NOTHING RETURNING *',
    [name, state, slugify(name), lat ?? null, lng ?? null]);
  res.status(201).json(rows[0] || { name });
}));

// reports
router.get('/reports', ah(async (req, res) => {
  const { rows } = await query(
    `SELECT r.id, r.note, r.status, r.created_at, e.id AS event_id, e.title
     FROM reports r JOIN events e ON e.id = r.event_id ORDER BY (r.status='open') DESC, r.created_at DESC LIMIT 200`);
  res.json(rows);
}));

router.patch('/reports/:id', ah(async (req, res) => {
  await query(`UPDATE reports SET status='resolved' WHERE id=$1`, [req.params.id]);
  res.json({ ok: true });
}));

// stats & activity
router.get('/stats', ah(async (req, res) => {
  const [counts, perCity, activity] = await Promise.all([
    query(`SELECT
      (SELECT COUNT(*) FROM events WHERE status='pending')::int AS pending,
      (SELECT COUNT(*) FROM events WHERE status='approved')::int AS approved,
      (SELECT COUNT(*) FROM users)::int AS users,
      (SELECT COUNT(*) FROM reports WHERE status='open')::int AS open_reports,
      (SELECT COUNT(*) FROM saved_events)::int AS saves`),
    query(`SELECT c.name, COUNT(e.id)::int AS events FROM cities c
           LEFT JOIN events e ON e.city_id=c.id AND e.status='approved' GROUP BY c.id ORDER BY events DESC`),
    query(`SELECT l.action, l.entity, l.entity_id, l.created_at, u.name FROM activity_logs l
           LEFT JOIN users u ON u.id=l.user_id ORDER BY l.created_at DESC LIMIT 20`),
  ]);
  res.json({ ...counts.rows[0], per_city: perCity.rows, activity: activity.rows });
}));

module.exports = router;
