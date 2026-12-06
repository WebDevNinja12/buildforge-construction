# Deploy note

Production must run schema migrate on boot.
NIN is installment-document only (InstallmentDocument.textValue), not used for login.

After deploy open: /api/setup/migrate then /admin/login
Admin: admin@hamaconstruction.com

## Central admin portal access

Admin API routes (`/api/admin/*` and admin writes on `/api/assets`) accept either an admin session cookie or the `x-admin-service-key` header from the central portal. Set the same `ADMIN_SERVICE_KEY` here and in the portal, and set `ADMIN_EMAIL` to the real admin account that portal actions are logged under. Password change and data purge stay session-only.
