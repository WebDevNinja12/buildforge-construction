# Construction reliability notes

## Observed before this pass
- Prisma already singleton + connection_limit=1 (good).
- Upload path has size limits and Blob (good).
- **JWT_SECRET** fell back to a known string if unset.
- **DEFAULT_ADMIN_PASSWORD** hardcoded and used when env missing.
- **GET /api/health** ran schema heal on every probe (expensive for monitors).

## Changes
1. Production requires `JWT_SECRET` (16+); no default secret in production.
2. Admin create requires `ADMIN_PASSWORD`; no hardcoded production password.
3. Health is a light `SELECT 1` (503 if DB down). Use `?deep=1` for URL/blob metadata. Schema heal is not part of health.
4. Shared `apiError` + `fetchWithTimeout` helpers.
5. `error.tsx` / `not-found.tsx` for cleaner UX.

## Env operators must set
- `JWT_SECRET`, `DATABASE_URL` (pooled), `ADMIN_SERVICE_KEY`, `BLOB_READ_WRITE_TOKEN`
- `ADMIN_PASSWORD` if admin user must be bootstrapped

## Verify
```bash
curl -sS "$APP/api/health"
curl -sS "$APP/api/health?deep=1"
```

## Remaining risks
- PDF generation (`pdf-lib`) on request path can still spike CPU under load — move heavy reports off critical path later.
- Contact form still lacks Redis rate limit (add if spam appears).
- Vercel Hobby is non-commercial; upgrade before live payments.
