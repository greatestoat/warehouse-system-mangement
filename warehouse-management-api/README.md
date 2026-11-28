# Warehouse Management API

Django REST Framework backend for the Warehouse Management System. The API owns warehouse state, authorization, validation, and database persistence. SQLite is used locally; PostgreSQL is supported through `DATABASE_URL` or `POSTGRES_*` variables.

## Project links and deployment

- UI repository: Not configured in this workspace.
- API repository: Not configured in this workspace.
- Hosted UI: Not deployed.
- Hosted API: Not deployed.
- Health URL locally: `http://127.0.0.1:8000/health/`.

No public repository or hosted URL is configured. This project has its own local Git repository and commit, but it is not publicly accessible until a GitHub remote is added and pushed.

## Requirements and installation

Python 3.11 or newer is required. From this directory:

```sh
python -m venv .venv
# Activate the environment for your shell.
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Copy `.env.example` to `.env`, set local demo credentials, then initialize and run:

```sh
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

The health endpoint is public and checks database connectivity. Protected API endpoints use JWT bearer tokens.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DJANGO_SECRET_KEY` | Secret signing key; use a generated private value outside local development. |
| `DJANGO_DEBUG` | `true` for local development; `false` for deployment. |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated allowed hostnames. |
| `DJANGO_TIME_ZONE` | Time zone used for daily sample dates (default UTC). |
| `DJANGO_SECURE_SSL_REDIRECT` | Redirect HTTP to HTTPS when enabled behind a trusted TLS proxy. |
| `DJANGO_HSTS_SECONDS` | HSTS lifetime; enable only when HTTPS is correctly configured. |
| `DJANGO_HSTS_INCLUDE_SUBDOMAINS` / `DJANGO_HSTS_PRELOAD` | Opt in to broader browser HSTS policy only when every affected hostname is HTTPS-ready. |
| `SQLITE_PATH` | SQLite database file path when no PostgreSQL setting is present. |
| `DATABASE_URL` | PostgreSQL connection URL; takes precedence over `POSTGRES_*`. |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT` | Alternative PostgreSQL configuration. |
| `CORS_ALLOWED_ORIGINS` | Comma-separated exact frontend origins. |
| `CORS_ALLOW_ALL_ORIGINS` | Defaults to false; enable only in isolated evaluation when required. |
| `JWT_ACCESS_MINUTES`, `JWT_REFRESH_DAYS` | Token lifetimes. |
| `EVAL_ADMIN_USERNAME` / `EVAL_ADMIN_PASSWORD` | Seeded admin credentials. |
| `EVAL_AUDITOR_USERNAME` / `EVAL_AUDITOR_PASSWORD` | Seeded auditor credentials. |
| `EVAL_TECHNICIAN_USERNAME` / `EVAL_TECHNICIAN_PASSWORD` | Seeded technician credentials. |

Database selection order is `DATABASE_URL`, then `POSTGRES_*`, then SQLite at `SQLITE_PATH` (default `db.sqlite3` in this project directory).

## Warehouse and role behavior

The seeded warehouse has locations A1 through E5. A1 is a transfer point; the other 24 bays are storage. A partial unique database constraint prevents more than one active pallet per storage location. Loads and unloads run transactionally. Unload preserves an inactive pallet row with `unloaded_at` set.

| Role | Read map, pallet and shuttle | Load / unload | Dashboard | User administration |
| --- | --- | --- | --- | --- |
| Admin | Yes | Yes | Yes | Yes |
| Auditor | Yes | No | Yes | No |
| Technician | Yes | Yes | No | No |

Admins can create auditors or technicians, reset their passwords, change allowed roles/status, and deactivate accounts. The API does not permit creating an admin through user-management endpoints.

## API endpoints

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/health/` | Public | Checks API and database readiness. |
| POST | `/api/auth/login/` | Public | Returns access/refresh tokens and user role. |
| POST | `/api/auth/refresh/` | Public | Exchanges a refresh token for an access token. |
| GET | `/api/warehouse/map/` | Authenticated | Full 5x5 map and active pallet data. |
| GET | `/api/warehouse/locations/<code>/` | Authenticated | One location and active pallet. |
| GET | `/api/pallets/` | Authenticated | Active and historical pallet rows. |
| POST | `/api/pallets/load/` | Admin, technician | Loads a pallet into empty storage. |
| POST | `/api/pallets/unload/` | Admin, technician | Unloads an active pallet and preserves its record. |
| GET | `/api/shuttle/` | Authenticated | First configured shuttle status. |
| GET | `/api/dashboard/summary/` | Admin, auditor | Live occupancy and active pallets. |
| GET | `/api/dashboard/history/` | Admin, auditor | Current day plus six prior occupancy samples. |
| GET / POST | `/api/users/` | Admin | List or create an auditor/technician. |
| PATCH / DELETE | `/api/users/<id>/` | Admin | Update, reset password, or deactivate a user. |

Load requires `pallet_number`, `barcode`, `product_name`, positive integer `quantity`, and a `destination` code. Pallet number and barcode are unique. A1, unknown, non-storage, and occupied destinations are rejected. Unload requires an occupied storage `location_code`.

The UI calls `GET /api/warehouse/map/` every five seconds. Dashboard history is a daily sample series. `seed_demo` writes reproducible synthetic values for the six preceding dates and a live snapshot for today; historical dates are not actual reconstructed operations.

## Repeatable seed command

```sh
python manage.py seed_demo
```

It initializes/repairs the 25 expected locations, creates sample pallets and shuttle data only when their identifiers/destinations are available, writes the seven sample dates, and creates or updates demo users from `EVAL_*`. Each run refreshes demo passwords from the environment and reactivates those accounts. Use disposable hosted passwords. It does not delete other users or pallet history.

## Tests

Run backend checks and tests from this directory:

```sh
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test
```

These tests exercise the API with Django's isolated test database. Latest local results: `manage.py check` passed; `makemigrations --check --dry-run` reported no changes; `manage.py test` passed **5 tests**; production `check --deploy` passed with the Render HTTPS/HSTS settings. A separate disposable SQLite database using `SQLITE_PATH` migrated and seeded successfully with 25 locations, 5 sample pallets, and 7 history rows. PostgreSQL URL parsing and the psycopg driver import successfully; no live PostgreSQL server was configured for connection testing.

## Evaluation compatibility

`evaluation.json` declares the Django settings module, debug/CORS flags, migrations and repeatable seed setup, and `/health/` as the ready path. The requested evaluator command works as written:

```sh
python manage.py migrate --noinput
python manage.py runserver 127.0.0.1:<port> --noreload
```

The app does not rewrite evaluator-provided `PORT`, `HOST`, `SQLITE_PATH`, database URLs, API/UI URLs, or Playwright output paths. The frontend reads `HOST`, `PORT`, `VITE_API_BASE_URL`, `API_BASE_URL`, and `REACT_APP_API_BASE_URL`; Playwright reads `UI_BASE_URL`, then `BASE_URL`, and `PLAYWRIGHT_JSON_OUTPUT_FILE`.

## Deployment preparation

`render.yaml` describes a free Render web service and PostgreSQL database. Supply the exact frontend origin and distinct disposable passwords for each `EVAL_*` demo account in the Render dashboard; no hosted credentials are stored in source. The service collects Django admin static assets during build, runs migrations and seed setup before Gunicorn, redirects to HTTPS, and exposes `/health/`. No deployment has been provisioned or tested from this workspace.

Render's current free Postgres expires 30 days after creation, has no backups, and free web services can sleep. It is therefore suitable only for short evaluation, not durable production data. Confirm the provider's current signup/payment requirements before relying on a no-card constraint. See [Render's free plan limits](https://render.com/docs/free) and [Django deployment guide](https://render.com/docs/deploy-django).

## Known limitations

- No public Git remotes, hosted URLs, or commit SHAs are configured here.
- Demo historical samples before today are synthetic.
- Shuttle status is not connected to physical equipment.
- The API currently returns pallet records without pagination.
