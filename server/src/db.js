require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const query = (text, params) => pool.query(text, params);

async function log(userId, action, entity, entityId) {
  try {
    await query('INSERT INTO activity_logs (user_id, action, entity, entity_id) VALUES ($1,$2,$3,$4)', [userId, action, entity, entityId]);
  } catch (e) { console.error('log failed', e.message); }
}

module.exports = { pool, query, log };
