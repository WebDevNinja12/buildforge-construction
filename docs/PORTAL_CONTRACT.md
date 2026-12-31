# Portal ↔ Construction contract

## Shared secret

`ADMIN_SERVICE_KEY` must be identical on:

- `company-admin-login-pages`
- `buildforge-construction`

## SSO

| Step | Endpoint |
|------|----------|
| Portal | `GET /api/construction/sso` |
| Construction | `GET /api/admin/central-sso?exp=&nonce=&sig=` |
| Success | Set cookie `hama_session`, redirect `/admin` |

Signature: `HMAC-SHA256("{exp}.{nonce}", ADMIN_SERVICE_KEY)` hex.

## API (service key)

Header: `x-admin-service-key: <key>`

| Method | Path | Notes |
|--------|------|--------|
| GET | `/api/admin/users` | Client list (JSON array) |
| POST | `/api/admin/users` | Create client |
| PATCH | `/api/admin/users` | `{ id, action }` VERIFY/SUSPEND/… |
| DELETE | `/api/admin/users?id=` | Wipe client |
| GET/PATCH | `/api/admin/payments` | Approve/reject |
| GET | `/api/admin/overview` | Dashboard stats |

## UX

Portal **Construction** menu item opens full native admin via SSO (unified admin UX).
Embedded portal pages (clients, payments) use the same APIs with service key.
