# Ministry mission planner

Field mission planner for the Ministry of Electricity & Water & Renewable Energy (Contracts and Maintenance · Civil Works), with an admin dashboard for reviewing submissions.

Built with Next.js 16 (App Router), Tailwind CSS v4, shadcn/ui, Motion and Lenis smooth scrolling.

## Features

**Mission form (`/`)**
- Monthly calendar with a 12-day target, scheduled-day highlighting and month transitions
- Mission registration: visit date, engineer, work type, area, GPS location, reason, documents and photos
- "Locate" asks for location permission, fills in the place name (e.g. "Salmiya - Block 5", via OpenStreetMap) and the area; the GPS position is kept for the admin's map link
- Mission list with live status from the admin (Pending / Approved / Rejected)

**Admin (`/admin`)**
- Sign-in page; credentials are checked on the server and the session is an 8-hour signed, httpOnly cookie
- Collapsible sidebar (icon rail on desktop, drawer on mobile, `Ctrl/⌘ + B`)
- KPI cards, monthly progress, searchable and filterable mission cards
- Mission detail panel with files, photos, map link, approve / reject / delete
- CSV export and live updates when new missions arrive

## Deploy to Vercel

1. **Import the repository** at [vercel.com/new](https://vercel.com/new). Framework preset: Next.js, with the default build settings.
2. **Add environment variables** (Project → Settings → Environment Variables, for Production and Preview):

   | Variable | Value |
   | --- | --- |
   | `ADMIN_ID` | Admin login ID |
   | `ADMIN_PASSWORD` | Admin password |
   | `ADMIN_SESSION_SECRET` | Random string of 32+ characters. Generate one with `openssl rand -hex 32` |

3. **Connect storage.** Go to Project → Storage → Create Database → **Blob**, choose **Private** access, and connect it to the project. This adds `BLOB_READ_WRITE_TOKEN` or `BLOB_STORE_ID` automatically (either works). With only `BLOB_STORE_ID`, uploads pass through the server and are limited to about 4 MB per file. Add a read-write token from the store's settings to allow up to 20 MB.
4. **Redeploy** so the new variables take effect: Deployments → ⋯ → Redeploy.

Missions and attachments are stored in the private Blob store. Files are only served through `/api/missions/:id/files/:n` to a signed-in admin. Uploads go straight from the browser to Blob storage, so files up to 20 MB are not limited by the 4.5 MB serverless request limit.

If the Blob store is missing, the form shows "Storage is not configured" instead of losing data.

## Getting started (local)

```bash
npm install
cp .env.example .env.local   # then fill in the admin values
npm run dev
```

Without `BLOB_READ_WRITE_TOKEN`, local development stores missions and files in `./.data` (git-ignored). To use the real Blob store locally, run `vercel env pull .env.local`.

## How data flows

- The public form loads mission **summaries** only (date, area, work type, reference, status), so the calendar can show booked days without exposing engineers' names, reasons or files.
- The admin dashboard loads full records. It refreshes every 15 seconds, and immediately when something changes in another tab.
- Approve, reject and delete are admin-only API calls, checked against the signed session cookie.

## Scripts

- `npm run dev` – development server
- `npm run build` – production build
- `npm run start` – serve the production build
- `npm run lint` – ESLint
