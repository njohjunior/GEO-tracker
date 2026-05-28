# GEO Team Tracker (Local Ready)

Simple GEO tracker for team usage:
- Login with `admin/admin` (or env overrides)
- Shared tracker state for local testing in `data/tracker-state.json`
- Static frontend + local Node/Express API

## Run locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the local app:
   ```bash
   npm start
   ```
3. Open `http://localhost:3000`

## Login

- default username: `admin`
- default password: `admin`
- optional overrides:
  - `GEO_ADMIN_USER`
  - `GEO_ADMIN_PASS`

## API routes

- `POST /api/login` - create session cookie
- `POST /api/logout` - destroy session
- `GET /api/session` - check auth status
- `GET /api/tracker-data` - read shared state
- `PUT /api/tracker-data` - update shared state

## Notes

- Local persistence is file-based (`data/tracker-state.json`), so multiple team members on one machine/network can test shared state through this running instance.
- You can still deploy later to Vercel and switch storage strategy when you are ready.
