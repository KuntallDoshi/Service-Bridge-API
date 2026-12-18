# AMC Service Backend

Express and Microsoft SQL Server API for AMC contracts, customers, assets,
service scheduling, field engineers, payments, renewals, notifications, and
reports.

## Setup

1. Copy `.env.example` to `.env` and set the SQL Server and JWT values.
2. Install dependencies with `npm install`.
3. Initialize and seed the database with `npm run db:init`.
4. Start the API with `npm run dev` or `npm start`.

## IIS / Plesk deployment

Deploy the contents of this backend directory so that `web.config`,
`server.js`, `package.json`, `src`, and `node_modules` are all in the domain's
application root. The included `web.config` routes requests through the root
`server.js` iisnode entry point. In Plesk, the domain's document root and
application root must point to this directory, not to another Node project.

After replacing files, recycle the IIS application pool (or restart the Node
application in Plesk) so iisnode does not continue running a cached process.

Database migrations run automatically when the API opens its first database
connection. You can also apply them explicitly after deployment with
`npm run db:migrate`. The migrations are idempotent and include the nullable
creator-attribution fields used by the admin engineer profile.

The same migration command enables AMC/non-AMC service charges, discounts,
payable totals, and payment tracking.

The default API prefix is `/api/v1`. Health status is available at
`GET /api/v1/health`, and Swagger is served at `/api/docs`.

Public Play Store legal pages are served as responsive HTML without login:

- Privacy Policy: `GET /privacy-policy`
- Terms & Conditions: `GET /terms-and-conditions`
- Account & Data Deletion: `GET /account-deletion`

For the production domain, submit these URLs in Play Console:

```text
https://ac-api.avantikainfotech.com/privacy-policy
https://ac-api.avantikainfotech.com/account-deletion
```

The Privacy Policy and Play Console Data safety answers must be updated
together whenever data collection, SDKs, permissions, hosting providers, or
notification/payment integrations change.

## Source structure

```text
src/
  config/       environment, database, uploads, Swagger
  constants/    roles, statuses, response codes
  database/     schema, seed, initializer
  middleware/   authentication, authorization, validation, error handling
  modules/      feature-owned routes, controllers, services, validators
  utils/        response, error, async, and logging helpers
```

The Flutter client should be started with an `API_BASE_URL` ending in
`/api/v1`. Login accepts `username` (email or mobile) and `password`.

Role access is enforced by the route layer. Administrators manage engineers,
jobs, plans, reports, and settings. Engineers can access their assigned jobs,
read/create customers, read AMC plans and contracts, and register a contract
for a customer while performing field work. Administrative plan edits,
payments, status overrides, and engineer management remain admin-only.

## Initial admin login

Running `npm run db:init` seeds this development admin:

```text
Email: admin@amcservice.com
Mobile: 9999999999
Password: Admin@123
```

Alternatively, when no admin exists, create the first admin once through the
API. The setup key comes from `ADMIN_BOOTSTRAP_KEY`:

```bash
curl -X POST http://localhost:5000/api/v1/auth/bootstrap-admin \
  -H "Content-Type: application/json" \
  -H "x-setup-key: ServiceGo@Setup2026" \
  -d '{"name":"System Admin","mobile":"9999999999","email":"admin@amcservice.com","password":"Admin@123"}'
```

After creation, set `ADMIN_BOOTSTRAP_ENABLED=false` and restart the API. The
endpoint also refuses to create another account whenever an admin already
exists.
