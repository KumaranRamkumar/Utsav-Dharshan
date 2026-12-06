# Utsav Darshan - City Festival & Cultural Calendar

A crowdsourced calendar of city-level festivals, melas, yatras and temple events.
Next.js (App Router) + Tailwind frontend, Node/Express API, PostgreSQL.

## Run it locally

You need Node 18+ and either Docker or a local PostgreSQL.

```bash
# 1. Database (skip if you have your own Postgres; then edit server/.env)
docker compose up -d

# 2. API
cd server
cp .env.example .env   # then set JWT_SECRET
npm install
npm run db:init     # creates tables
npm run seed        # cities, categories, sample events, admin user
npm run dev         # http://localhost:4000

# 3. Web app (new terminal)
cd client
cp .env.local.example .env.local
npm install
npm run dev         # http://localhost:3000
```

Admin login (from `server/.env`): `admin@utsavdarshan.local` / `Admin@12345`. **Change this before deploying.**

## What is built (maps to your PRD)

| PRD item | Where |
|---|---|
| City-wise listings, city navigation | `client/app/page.js`, `client/app/city/[slug]` |
| Calendar (month + week) and list views | `client/components/CalendarView.js` |
| Ongoing / upcoming highlights | `Badges` in `EventCard.js`, `when=` filter in API |
| Search by event name or city | home page + city page, `GET /api/events?q=` |
| Venue mapping | `EventMap.js` (Leaflet + OpenStreetMap, free) |
| Crowdsourced submission with poster | `client/app/submit`, `POST /api/events` |
| Contributor dashboard (status, edit, resubmit) | `client/app/dashboard` |
| Admin login, approve / reject / edit / delete | `client/app/admin`, `server/src/routes/admin.js` |
| Manage categories and cities | Admin > Cities and types |
| Abuse / misinformation reports | "Report wrong information" on event page, Admin > Reports |
| Verified badge, cancelled / rescheduled flags | Admin event actions |
| Usage monitoring | Admin > Overview (counts, per-city, activity log) |
| Share and save (engagement KPIs) | WhatsApp share, `saved_events` table |

## API summary

Public: `GET /api/cities`, `/api/categories`, `/api/events?city=&category=&q=&when=ongoing|upcoming&from=&to=`, `/api/events/:id`, `POST /api/events/:id/report`
Auth: `POST /api/auth/register | login | logout`, `GET /api/auth/me`
Contributor: `POST /api/events` (multipart), `GET /api/events/mine`, `PUT /api/events/:id`, `POST /api/events/:id/save`, `GET /api/events/saved`
Admin (`/api/admin/...`): `events`, `events/:id/approve | reject | flags`, `categories`, `cities`, `reports`, `stats`

## Before you go live

- Replace sample events in `server/src/seed.js` with real, verified listings for a pilot city.
- Set a strong `JWT_SECRET`, change the admin password, serve over HTTPS.
- Poster uploads are stored on local disk (`server/uploads`). On Render/Vercel-style hosts the disk is wiped on deploy, so switch to Cloudinary or S3.
- Set `API_ORIGIN` in the client's environment to your deployed API URL.
- Not in this version (matches your Phase 1 scope): ticketing, live streaming, AI recommendations, native apps. Analytics (Plausible/Umami) is a one-line script tag in `client/app/layout.js` when you want it.

## Deploy sketch

Client: Vercel or Netlify. API: Render / Railway / EC2. Database: Neon, Supabase or RDS.
Run `npm run db:init` once against the production database.
