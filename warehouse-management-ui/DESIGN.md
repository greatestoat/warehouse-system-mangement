# Design

## Architecture

The UI is a Vite single page application. `App.tsx` owns route composition and the current page-level screens; reusable navigation, access guards, the warehouse grid, pallet form, confirmation dialog, and toast provider live in `src/components` and `src/context`. `src/services/api.ts` is the single HTTP client and reads `VITE_API_BASE_URL` at build time.

## Data relationships

The API owns the source of truth. A `WarehouseLocation` has a unique code and is either the A1 transfer bay or one of 24 storage bays. A `Pallet` references a location while active; unloading clears that reference and marks the row inactive, preserving pallet history. A conditional database uniqueness constraint allows at most one active pallet at a location. `OccupancyHistory` stores daily sampled counts independently of current live occupancy. `Shuttle` stores one or more named status records.

## API and authentication

The browser authenticates with JWT access and refresh tokens from Django REST Framework SimpleJWT. The access token is sent as a Bearer header. A 401 response triggers one shared refresh request and retries the original API request once; failed refresh clears local session state and returns the browser to login. The UI guards routes for usability, while Django permissions remain authoritative.

The warehouse map endpoint returns the entire grid and active pallet summaries. It is polled every five seconds. Dashboard summary and seven-day history endpoints are separate so live occupancy can change immediately without rewriting prior snapshots. The shuttle endpoint returns the current stored shuttle record.

## Role permissions

| Role | Read warehouse and shuttle | Load / unload | Dashboard | User administration |
| --- | --- | --- | --- | --- |
| Admin | Yes | Yes | Yes | Yes |
| Auditor | Yes | No | Yes | No |
| Technician | Yes | Yes | No | No |

Only admins can create, update, or deactivate users. API-created users may be auditors or technicians; the API does not allow assigning admin. Password updates are write-only and pass Django's configured password validators.

## Load and unload workflow

Loading validates the required pallet fields and positive integer quantity in the UI and API. The API rejects duplicate pallet numbers/barcodes, A1, unknown/non-storage destinations, and occupied locations. A database transaction locks the target row where supported; a conditional unique constraint is the final concurrent-load safeguard. A successful load creates a historical pallet row and marks the location occupied.

Unloading requires a selected occupied storage location and a user confirmation. The API rejects transfer, missing, and empty locations. A successful unload marks the pallet inactive, clears its location, sets `unloaded_at`, and frees the bay. The pallet row remains available through the pallet list endpoint.

## Validation and failure handling

API validation errors are normalized to a readable detail and field errors. The UI displays loading, retryable error, and mutation feedback states. The map poll does not reset an open pallet form. The health route performs a database query so it reports unavailable when the configured database cannot be reached.

## Seven-day history definition

The dashboard requests the current day and six preceding daily samples. `seed_demo` creates reproducible sample counts for the prior six dates and records today's live count. These older seed values are illustrative, not reconstructed operational measurements. Load/unload changes live counts immediately; prior samples remain fixed.

## Trade-offs and deferred work

The 5x5 layout is fixed to the assignment dimensions. Shuttle telemetry is database-backed static status rather than a hardware integration. Polling is simple and suitable for this evaluation scale; it does not use WebSockets. The API does not currently paginate pallet history. The free Render database blueprint is intended only for evaluation and has provider-imposed lifetime and backup limitations; use a paid or otherwise durable PostgreSQL service for long-lived production data.
