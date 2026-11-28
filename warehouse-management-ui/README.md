# Warehouse Management UI

Responsive React and TypeScript single page application for a warehouse management system. It uses Vite, React Router, Tailwind CSS, Lucide icons, and a Django REST API.

## Project links and deployment

- UI repository: Not configured in this workspace.
- API repository: Not configured in this workspace.
- Hosted UI: Not deployed.
- Hosted API: Not deployed.
- Browser login: `http://127.0.0.1:5173/login` for local development.

Do not substitute guessed repository or hosting URLs. This project now has its own local Git repository and commit, but no GitHub remote is configured or pushed.

## Requirements

- Node.js compatible with the installed Vite version (Node 20.19+ or 22.12+).
- npm.
- The Warehouse Management API running locally or at a configured HTTPS URL.

## Install and run

From this directory:

```sh
npm install
npm start
```

Vite reads `HOST` and `PORT`; defaults are `127.0.0.1` and `5173`. Open `http://127.0.0.1:5173/login`.

Configure the API URL before starting/building:

```sh
cp .env.example .env
```

Set `VITE_API_BASE_URL` to the API origin (for example `http://127.0.0.1:8000`). Vite also accepts `API_BASE_URL` and `REACT_APP_API_BASE_URL` as compatibility inputs. `VITE_API_BASE_URL` is embedded into the build, so set the hosted HTTPS API origin in the Vercel environment before building.

## Roles and functionality

- Admin: dashboard, warehouse inspection and stock operations, shuttle status, and user administration.
- Auditor: read-only warehouse inspection and dashboard.
- Technician: warehouse inspection and stock operations, plus shuttle status.
- Warehouse grid: five by five, A1 transfer point, 24 storage bays, live map refresh every five seconds.
- Pallet loading: validates fields and available storage, then submits to the API.
- Pallet unloading: requires confirmation before the API mutation.
- Dashboard: live summary, API-backed seven-day occupancy chart, and active pallet list.

All operational data comes from the API; the UI does not fall back to hardcoded sample occupancy.

## Backend setup

See the API [README](../warehouse-management-api/README.md). From the API directory, configure `.env`, then run:

```sh
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

The UI's default API URL points to `127.0.0.1:8000`.

## End-to-end tests

Playwright tests use Chromium and connect to the already-running UI and API. They never start their own servers. Configure all six demo credentials in the shell running the tests:

- `EVAL_ADMIN_USERNAME` and `EVAL_ADMIN_PASSWORD`
- `EVAL_AUDITOR_USERNAME` and `EVAL_AUDITOR_PASSWORD`
- `EVAL_TECHNICIAN_USERNAME` and `EVAL_TECHNICIAN_PASSWORD`

Then run:

```sh
npx playwright install chromium
npm test
```

Set `UI_BASE_URL` (or `BASE_URL`) to change the browser target. Set `VITE_API_BASE_URL` for direct API assertions. Set `PLAYWRIGHT_JSON_OUTPUT_FILE` to change the JSON report path. Playwright writes a list report to the console and a full JSON report to `test-results/results.json` by default.

The suite covers unauthenticated route protection, admin login and API-backed grid data, a load/unload workflow (including the five-second form-persistence regression), auditor stock-operation denial, and technician user-admin denial.

### Verification results

Latest local verification: production build passed; Playwright Chromium suite passed **6, failed 0, skipped 0** against the already-running local UI and API. The API suite passed **5 tests**. `npm run lint` exited successfully with 8 hook/fast-refresh warnings. The suite run loaded local `EVAL_*` credentials from the ignored API `.env`; credentials were not printed or added to source.

## Demo usernames

Defaults shown in the API `.env.example` are `admin`, `auditor`, and `technician`. Actual usernames can be supplied through the `EVAL_*_USERNAME` variables. Passwords are never documented here; use separate disposable values for hosted evaluation accounts.

## Deployment

`vercel.json` configures the Vite build output and SPA route fallback. Set `VITE_API_BASE_URL` to the deployed API URL and configure the API's `CORS_ALLOWED_ORIGINS` to the exact frontend origin. No deployment has been created or tested from this workspace.

## Known limitations

- There are no public Git remotes or hosted URLs configured in this workspace.
- A free Render Postgres database currently has a 30-day lifetime and no backups; it is not durable long-term storage. Free web services may sleep and have cold starts. See [Render's current free plan limits](https://render.com/docs/free).
- Shuttle status is stored application data, not live equipment telemetry.
- The six preceding occupancy samples seeded for demonstration are synthetic; only today's snapshot is based on live occupancy.
