# Part 01 - Super Admin Plans + Tenant Control

This document explains what was implemented for Part 1 and how to manually verify from browser using seeded data.

## What Was Implemented

### Backend
- Added new Prisma models:
  - `plans`
  - `subscriptions` (minimal model for active-subscriber delete rule)
- Added tenant status enum and migration from legacy boolean:
  - `TenantStatus`: `ACTIVE`, `SUSPENDED`
- Added super admin APIs (JWT + SUPER_ADMIN role required):
  - `POST /v1/super/plans`
  - `GET /v1/super/plans`
  - `PATCH /v1/super/plans/:id`
  - `DELETE /v1/super/plans/:id`
  - `GET /v1/super/tenants`
  - `PATCH /v1/super/tenants/:id/suspend`
  - `PATCH /v1/super/tenants/:id/activate`
- Added public plans API:
  - `GET /v1/plans` (only `is_active=true` and `deleted_at IS NULL`)
- Plan status semantics are normalized as:
  - `active` -> `is_active=true` and not deleted
  - `inactive` -> `is_active=false` and not deleted
  - `deleted` -> `deleted_at` is set
- Implemented delete rule:
  - If plan has active subscriptions -> soft delete (`is_active=false`, set `deleted_at`)
  - If no active subscriptions -> hard delete
- Added suspension enforcement in tenant resolver middleware:
  - suspended tenant requests return `403 Forbidden`
  - super admin host path remains unaffected

### Frontend (Admin App)
- Added `/login` page for super admin login (bearer token mode)
- Added `/plans` page:
  - list plans
  - create/update plan
  - delete with confirmation
- Added `/tenants` page:
  - list tenants
  - suspend/activate actions
- Added client-side auth gate for protected pages (`/plans`, `/tenants`)
- Added `shadcn/ui` foundation in both `apps/admin` and `apps/storefront`:
  - `components.json`
  - `@/lib/utils` (`cn` helper)
  - base `ui` components (button/input/card/table/badge/dialog/label in admin, and starter set in storefront)

## Seeded Demo Data

Run seed after applying migration:

```bash
npm run prisma:migrate --workspace=@sass-ecommerce/api
npm run prisma:generate --workspace=@sass-ecommerce/api
npm run prisma:seed --workspace=@sass-ecommerce/api
```

If your workspace does not define those scripts, use:

```bash
npx prisma migrate dev --schema apps/api/prisma/schema.prisma
npx prisma generate --schema apps/api/prisma/schema.prisma
npx ts-node apps/api/prisma/seed.ts
```

### Credentials
- Super Admin:
  - Email: `superadmin@platform.com`
  - Password: `Admin@123`
- Tenant Admin (for behavior checks):
  - `alpha-admin@platform.com` / `Tenant@123`
  - `zeta-admin@platform.com` / `Tenant@123`
  - `beta-admin@platform.com` / `Tenant@123`

### Seeded Plans
- `plan-basic` (active, has active subscriber -> should soft delete)
- `plan-growth` (active, no active subscriber -> should hard delete)
- `plan-legacy-inactive` (inactive, not deleted)
- `plan-retired-deleted` (deleted style data with `deleted_at`)

### Seeded Tenants
- `alpha` -> `ACTIVE`
- `zeta` -> `SUSPENDED`
- `beta` -> `ACTIVE`

## Manual Browser Test Checklist

## 1. Super Admin Login
1. Open admin app `/login`.
2. Login with `superadmin@platform.com` / `Admin@123`.
3. Expected: redirect to `/plans`.

## 2. Plans List + Create + Edit
1. Open `/plans`.
2. Expected: seeded plans are visible with clear statuses:
   - `active`
   - `inactive`
   - `deleted`
3. Create a new plan.
4. Expected: new row appears in table.
5. Edit that plan and save.
6. Expected: row values update.

## 3. Soft Delete Behavior
1. In `/plans`, delete `plan-basic`.
2. Expected result:
   - API returns soft delete mode.
   - Plan becomes inactive/deleted in super list.
   - Public `GET /v1/plans` no longer returns it.

## 4. Hard Delete Behavior
1. In `/plans`, delete `plan-growth`.
2. Expected result:
   - API returns hard delete mode.
   - Plan row disappears from super list.

## 5. Tenant Suspend/Activate
1. Open `/tenants`.
2. Suspend an active tenant (for example `alpha`).
3. Expected: status becomes `SUSPENDED`.
4. Activate again.
5. Expected: status returns to `ACTIVE`.

## 6. Suspended Tenant Access Denial
1. Keep tenant `zeta` as `SUSPENDED`.
2. Call tenant-host based API from browser/dev tools or API client with host mapped to `zeta`.
3. Expected: `403 Forbidden` with suspended message.
4. Super admin host/api remains accessible.

## Quick Troubleshooting
- If login fails, reseed and confirm user exists with `SUPER_ADMIN` role and `tenant_id = null`.
- If schema errors appear, regenerate Prisma client after migration.
- If admin app cannot reach API, set `NEXT_PUBLIC_API_BASE_URL` to correct API URL (default in UI is `http://localhost:3001/v1`).
