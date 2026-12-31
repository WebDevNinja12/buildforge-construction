# Hama Construction Platform (buildforge-construction)

Full-stack construction platform: asset reservations, tool hire, worker hire, installments, and project management.

**Stack:** Next.js 15 · Prisma · PostgreSQL (Neon) · Tailwind CSS · JWT auth

## Portal integration (company-admin-login-pages)

When this app is the live `CONSTRUCTION_API_URL` for the central admin portal:

| Portal env | This app env | Purpose |
|------------|--------------|---------|
| `CONSTRUCTION_API_URL` | `NEXT_PUBLIC_APP_URL` | Base URL (no trailing slash) |
| `ADMIN_SERVICE_KEY` | `ADMIN_SERVICE_KEY` | **Must match exactly** |
| — | `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Admin user for SSO session |
| — | `JWT_SECRET` | Session tokens |
| — | `DATABASE_URL` | Postgres |

### SSO flow

1. Portal: `GET /api/construction/sso` signs `exp.nonce` with HMAC-SHA256(`ADMIN_SERVICE_KEY`).
2. Redirects to: `{CONSTRUCTION_API_URL}/api/admin/central-sso?exp=&nonce=&sig=`
3. Construction verifies signature, sets `hama_session` cookie, redirects to `/admin`.

### Service-key API

Portal proxies call Construction with header:

```http
x-admin-service-key: <ADMIN_SERVICE_KEY>
```

Accepted on all routes using `requireAdminApi()` / `requireAdminSession()`, including:

- `GET/PATCH /api/admin/users` — enterprise clients list & actions
- `GET/PATCH /api/admin/payments`
- `GET /api/admin/overview`
- `GET /api/admin/reservations`, tools, workers, activity, reports

### Critical paths (not stubs)

- `/api/admin/central-sso` — live SSO
- `/api/admin/users` — full client CRUD for portal
- `/admin/*` — full admin UI (middleware must not 404 these)

## Production setup

### 1. Environment variables (Vercel)

```env
DATABASE_URL="postgresql://..."
JWT_SECRET="long-random-secret-at-least-32-characters"
NEXT_PUBLIC_APP_URL="https://buildforge-construction.vercel.app"
ADMIN_EMAIL="you@yourcompany.com"
ADMIN_PASSWORD="strong-password-min-8-chars"
ADMIN_SERVICE_KEY="same-value-as-portal"
SETUP_SECRET="another-long-secret"
BLOB_READ_WRITE_TOKEN=""
```

### 2. Database

```bash
npx prisma generate
npx prisma db push
npm run db:seed   # category rules only (+ admin if ADMIN_* set)
```

### 3. Portal checklist

On **company-admin-login-pages** Vercel project:

```env
CONSTRUCTION_API_URL=https://buildforge-construction.vercel.app
ADMIN_SERVICE_KEY=<identical to Construction>
```

Then open **Dashboard → Construction** (SSO) or use embedded clients/payments pages.

## Local development

```bash
npm install
# set .env — include ADMIN_SERVICE_KEY for portal testing
npx prisma db push
npm run db:seed
npm run dev
```

## Security notes

- Demo seed API is disabled (`/api/seed` returns 410).
- Passwords are bcrypt-hashed (cost 12).
- Keep `ADMIN_SERVICE_KEY` long and private; rotate on both apps together.

## License

Private — Hama Construction.
