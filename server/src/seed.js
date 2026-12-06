const bcrypt = require('bcryptjs');
const { pool, query } = require('./db');

const cities = [
  ['Coimbatore', 'Tamil Nadu', 'coimbatore', 11.0168, 76.9558],
  ['Madurai', 'Tamil Nadu', 'madurai', 9.9252, 78.1198],
  ['Varanasi', 'Uttar Pradesh', 'varanasi', 25.3176, 82.9739],
  ['Pushkar', 'Rajasthan', 'pushkar', 26.4899, 74.5511],
];
const categories = ['Temple Festival', 'Mela / Fair', 'Yatra', 'Cultural Program', 'Harvest Festival', 'Music & Dance'];

// Sample listings - dates are relative to today so the calendar always has content.
// Replace with real, verified events before launch.
const d = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const events = [
  ['Marudhamalai Thaipoosam Festival', 'coimbatore', 'Temple Festival', 'Marudhamalai Murugan Temple', 11.0452, 76.8567, -1, 2, 'Devotees climb the hill with kavadi offerings to Lord Murugan, with special abhishekam and processions through the day.', 'A hill temple dedicated to Lord Murugan, central to devotional life in and around Coimbatore.'],
  ['Koniamman Temple Car Festival', 'coimbatore', 'Temple Festival', 'Koniamman Temple, Town Hall', 10.9946, 76.9632, 6, 12, 'The temple chariot is pulled through the streets of old Coimbatore over several days, with folk performances along the route.', 'Koniamman is regarded as the guardian goddess of the city.'],
  ['Kovai Folk Arts Week', 'coimbatore', 'Cultural Program', 'VOC Park Grounds', 11.0047, 76.9645, 15, 21, 'Villupattu, oyilattam, karagattam and thappattam groups perform each evening. Entry is free.', 'Keeps rural performing traditions alive for city audiences.'],
  ['Chithirai Thiruvizha', 'madurai', 'Temple Festival', 'Meenakshi Amman Temple', 9.9195, 78.1193, 3, 13, 'The celestial wedding of Meenakshi and Sundareswarar followed by Lord Kallazhagar entering the Vaigai river.', 'A Tamil New Year season festival that draws pilgrims from across South India.'],
  ['Dev Deepawali', 'varanasi', 'Cultural Program', 'Dashashwamedh Ghat', 25.3070, 83.0104, 8, 8, 'Lakhs of earthen lamps light up the ghats of the Ganga in the evening, with aarti at several ghats.', 'Celebrated as the festival of lights of the gods.'],
  ['Pushkar Camel Fair', 'pushkar', 'Mela / Fair', 'Pushkar Mela Ground', 26.4930, 74.5560, 20, 28, 'Camel and livestock trading, folk music, turban-tying contests and a holy dip in Pushkar Lake.', 'One of the largest livestock fairs in India and a key part of Rajasthani culture.'],
];

(async () => {
  for (const [name, state, slug, lat, lng] of cities)
    await query('INSERT INTO cities (name,state,slug,lat,lng) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (slug) DO NOTHING', [name, state, slug, lat, lng]);
  for (const name of categories)
    await query('INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING', [name]);

  const email = (process.env.ADMIN_EMAIL || 'admin@utsavdarshan.local').toLowerCase();
  const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@12345', 10);
  const { rows: admin } = await query(
    `INSERT INTO users (name,email,password_hash,role) VALUES ('Site Admin',$1,$2,'admin')
     ON CONFLICT (email) DO UPDATE SET role='admin' RETURNING id`, [email, hash]);

  const { rows: existing } = await query('SELECT COUNT(*)::int AS n FROM events');
  if (existing[0].n === 0) {
    for (const [title, slug, cat, venue, lat, lng, s, e, desc, sig] of events) {
      await query(
        `INSERT INTO events (title,city_id,category_id,venue_name,lat,lng,start_date,end_date,description,cultural_significance,status,verified,submitted_by,reviewed_by)
         VALUES ($1,(SELECT id FROM cities WHERE slug=$2),(SELECT id FROM categories WHERE name=$3),$4,$5,$6,$7,$8,$9,$10,'approved',false,$11,$11)`,
        [title, slug, cat, venue, lat, lng, d(s), d(e), desc, sig, admin[0].id]);
    }
  }
  console.log(`Seeded. Admin login: ${email}`);
  await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
