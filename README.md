# Ministry mission planner

Field mission planner for the Ministry of Electricity & Water & Renewable Energy (Contracts and Maintenance · Civil Works), with an admin dashboard for reviewing submissions.

Built with Next.js 16 (App Router), Tailwind CSS v4, shadcn/ui, Motion and Lenis smooth scrolling.

## Features

**Mission form (`/`)**
- Monthly calendar with a 12-day target, scheduled-day highlighting and month transitions
- Mission registration: visit date, engineer, work type, area, GPS location, reason, documents and photos
- "Locate" asks for location permission, fills coordinates and suggests the nearest area (computed on-device)
- Mission list with live status from the admin (Pending / Approved / Rejected)

**Admin (`/admin`)**
- Sign-in page; credentials are checked on the server and the session is an 8-hour signed, httpOnly cookie
- Collapsible sidebar (icon rail on desktop, drawer on mobile, `Ctrl/⌘ + B`)
- KPI cards, monthly progress, searchable and filterable mission cards
- Mission detail panel with files, photos, map link, approve / reject / delete
- CSV export and live updates when new missions arrive

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

`.env.local`:

| Variable | Purpose |
| --- | --- |
| `ADMIN_ID` | Admin login ID |
| `ADMIN_PASSWORD` | Admin password |
| `ADMIN_SESSION_SECRET` | Signs the session cookie. Generate with `openssl rand -hex 32` |

## Data storage

Missions are currently stored in the browser (IndexedDB), so the admin dashboard shows missions submitted from the same browser on the same device. A shared backend (database + file storage) is needed for multi-device use.

## Scripts

- `npm run dev` – development server
- `npm run build` – production build
- `npm run start` – serve the production build
- `npm run lint` – ESLint
