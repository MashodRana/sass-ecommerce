# Part 02 - Tenant Onboarding Without Payment

This document explains what was implemented for Part 2 and how to manually verify it using seeded data.

## What Was Implemented

### Backend
- Added Prisma fields:
  - `tenants.setup_completed`
  - `users.auth_version`
- Added manual tenant provisioning API for super admin:
  - `POST /v1/super/tenants`
- Added logout API:
  - `POST /v1/auth/logout`
- Extended login response:
  - tenant setup state is now returned in `user.setupCompleted`
  - token payload includes `authVersion`
- Added DB-backed logout invalidation:
  - logout increments `users.auth_version`
  - old tokens are rejected by JWT validation after logout
- Extended tenant resolution:
  - API requests can now resolve tenant by `x-tenant-id`
  - this supports local and central-API tenant admin requests cleanly
- Manual tenant creation now:
  - validates unique subdomain
  - validates plan exists and is active
  - creates tenant + linked tenant admin + active subscription in one transaction
  - forces `setup_completed=false`

### Frontend (Admin App)
- Added host-aware login behavior:
  - super admin login on super host
  - tenant admin login on tenant host
- Added tenant admin shell:
  - `/`
  - `/admin`
- Added tenant admin login route:
  - `/admin/login`
- Added tenant admin logout button
- Added setup gate placeholder:
  - tenant can log in
  - tenant reaches admin shell
  - incomplete setup still blocks the real dashboard for Part 3
- Extended super admin tenants page:
  - create tenant modal/form
  - view tenant admin email
  - view setup status

## New or Changed APIs

### Super Admin
- `POST /v1/super/tenants`
  - body:
    ```json
    {
      "name": "Pilot Store",
      "subdomain": "pilot-store",
      "plan_id": "plan-basic",
      "admin_email": "pilot-admin@platform.com",
      "admin_password": "Pilot@123"
    }
    ```

### Auth
- `POST /v1/auth/login`
  - tenant-aware login is now supported
  - response now includes:
    - `user.authVersion`
    - `user.setupCompleted`
- `POST /v1/auth/logout`
  - requires bearer token
  - invalidates previously issued tokens for that user

## Schema Changes

### `tenants`
- `setup_completed BOOLEAN NOT NULL DEFAULT false`

### `users`
- `auth_version INTEGER NOT NULL DEFAULT 0`

## Seeded Demo Data

Run the seed after migration and Prisma generate:

```bash
npm run prisma:migrate --workspace=@sass-ecommerce/api
npm run prisma:generate --workspace=@sass-ecommerce/api
npm run prisma:seed --workspace=@sass-ecommerce/api
```

### Seeded Credentials
- Super Admin:
  - `superadmin@platform.com / Admin@123`
- Tenant Admins:
  - `alpha-admin@platform.com / Tenant@123`
  - `zeta-admin@platform.com / Tenant@123`
  - `beta-admin@platform.com / Tenant@123`

### Seeded Tenants
- `alpha`
  - status: `ACTIVE`
  - setup completed: `false`
- `zeta`
  - status: `SUSPENDED`
  - setup completed: `false`
- `beta`
  - status: `ACTIVE`
  - setup completed: `true`

### Seeded Plans
- `plan-basic`
- `plan-growth`
- `plan-legacy-inactive`
- `plan-retired-deleted`

## Local Host Setup

Add these to your hosts file:

```text
127.0.0.1 admin.platform.test
127.0.0.1 alpha.platform.test
127.0.0.1 beta.platform.test
127.0.0.1 zeta.platform.test
```

Then run:

```bash
npm run dev:api
npm run dev:admin
```

Use these local URLs:
- Super admin login:
  - `http://admin.platform.test:3002/login`
- Tenant admin login:
  - `http://alpha.platform.test:3002/admin/login`
  - `http://beta.platform.test:3002/admin/login`
  - `http://zeta.platform.test:3002/admin/login`

## Manual Browser Test Checklist

## 1. Super Admin Login
1. Open `http://admin.platform.test:3002/login`
2. Sign in with `superadmin@platform.com / Admin@123`
3. Expected:
   - login succeeds
   - redirect goes to `/plans`

## 2. Manual Tenant Creation From UI
1. Open `http://admin.platform.test:3002/tenants`
2. Click `Create tenant`
3. Use an active plan such as `plan-basic`
4. Example values:
   - store name: `Pilot Store`
   - subdomain: `pilot-store`
   - admin email: `pilot-admin@platform.com`
   - admin password: `Pilot@123`
5. Expected:
   - success message is shown
   - new tenant row appears
   - tenant status is `Active`
   - setup status is `Pending`

## 3. Tenant Admin Login
1. Open `http://alpha.platform.test:3002/admin/login`
2. Sign in with `alpha-admin@platform.com / Tenant@123`
3. Expected:
   - login succeeds
   - redirect goes to `/admin`
   - tenant admin shell is visible
   - setup gate placeholder is shown because `alpha.setup_completed=false`

## 4. Tenant With Completed Setup
1. Open `http://beta.platform.test:3002/admin/login`
2. Sign in with `beta-admin@platform.com / Tenant@123`
3. Expected:
   - login succeeds
   - tenant admin shell loads
   - setup status shows as completed
   - placeholder gate is not shown

## 5. Suspended Tenant Login
1. Open `http://zeta.platform.test:3002/admin/login`
2. Sign in with `zeta-admin@platform.com / Tenant@123`
3. Expected:
   - login fails
   - error indicates tenant is suspended

## 6. Tenant Logout
1. Sign in as `alpha-admin`
2. Click `Logout`
3. Expected:
   - redirect goes back to `/admin/login`
   - revisiting `/admin` no longer works without logging in again

## Manual API Test Checklist

## 1. Create Tenant API
1. Login as super admin and capture bearer token.
2. Call:

```bash
curl -X POST http://localhost:3001/v1/super/tenants \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SUPER_ADMIN_TOKEN" \
  -d '{
    "name": "Manual API Store",
    "subdomain": "manual-api-store",
    "plan_id": "plan-basic",
    "admin_email": "manual-api-admin@platform.com",
    "admin_password": "Manual@123"
  }'
```

3. Expected:
   - tenant is created
   - response contains tenant details and linked tenant admin
   - tenant starts with `setup_completed=false`

## 2. Tenant Login API
1. Call:

```bash
curl -X POST http://localhost:3001/v1/auth/login \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: alpha" \
  -d '{
    "email": "alpha-admin@platform.com",
    "password": "Tenant@123"
  }'
```

2. Expected:
   - response includes `access_token`
   - response includes `user.setupCompleted`

## 3. Logout API
1. Call:

```bash
curl -X POST http://localhost:3001/v1/auth/logout \
  -H "Authorization: Bearer TENANT_ACCESS_TOKEN" \
  -H "x-tenant-id: alpha"
```

2. Expected:
   - response message says logout succeeded
   - using the same token again on a protected route should fail because `auth_version` changed

## Troubleshooting
- If tenant login fails on localhost API, confirm `x-tenant-id` is present for tenant-scoped API calls.
- If browser hostnames do not resolve, re-check your hosts-file entries.
- If new schema fields are missing, rerun Prisma generate after migration.
- If a newly created tenant does not show in UI, refresh `/tenants` and confirm the selected plan is active and not deleted.
- If logout appears to succeed but a token still works, confirm the API is running the latest schema and generated Prisma client with `auth_version`.
