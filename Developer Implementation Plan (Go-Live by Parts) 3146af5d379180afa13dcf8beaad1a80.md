# Developer Implementation Plan (Go-Live by Parts)

---

## Stack

- **Backend:** NestJS (REST API)
- **Frontend:** NextJS (Admin + Storefront)
- **Database:** PostgreSQL
- **ORM:** Prisma
- **No Redis/Queue**
- **Background jobs:** in-process async + cron (NestJS Schedule)
- **Caching:** in-memory only (per API instance)

---

# Global Rules (Applies to all parts)

## Tenant Routing

- `admin.platform.com` → Super Admin UI (no tenant)
- `{tenant}.platform.com` → Storefront
- `{tenant}.platform.com/admin` → Tenant Admin

## API Versioning

All API endpoints must use `/v1/` prefix. NestJS: `app.setGlobalPrefix('v1')`.

## Tenant Isolation (Hard Requirement)

Every tenant-owned table must include `tenant_id`. Every tenant API must filter by `tenant_id` resolved from hostname.

**Backend requirement:** `TenantResolverMiddleware` extracts subdomain and attaches `req.tenant`.

## Roles

- `SUPER_ADMIN`
- `TENANT_ADMIN`
- `CUSTOMER` (storefront, scoped to tenant)

---

# PART 0 — Foundation (Must be done first)

✅ Go-live target: internal/dev environment ready

## Backend (NestJS)

### Deliverables

- Project setup + env config
- DB connection + migrations (Prisma)
- Base modules:
    - `AuthModule` (JWT, bcrypt) — supports Tenant Admin, Super Admin, and Customer roles
    - `TenantResolverMiddleware`
    - `RolesGuard`
- Global exception filter (consistent error response format):
    ```json
    { "statusCode": 400, "message": "...", "error": "Bad Request", "errors": [...], "timestamp": "...", "path": "..." }
    ```
- Global validation pipe (`class-validator` + `class-transformer`, whitelist + transform)
- CORS configuration for dynamic `*.platform.com` subdomains (pattern configurable via `CORS_ALLOWED_PATTERN` env)
- Rate limiting (`@nestjs/throttler`):
    - Auth endpoints: 5 req/60s
    - Public APIs: 60 req/60s
    - Tenant admin: 30 req/60s
    - Webhooks: 10 req/60s
- Structured logging with `pino` (JSON logs, `X-Request-Id` correlation ID)
- Health check endpoint: `GET /health`

### Monorepo Structure

- `apps/api` → NestJS
- `apps/admin` → NextJS (tenant admin + super admin UI)
- `apps/storefront` → NextJS (customer storefront)

### Definition of Done

- API runs on `api.platform.com`
- DB migrations run in CI
- `req.tenant` works for `{tenant}.platform.com` hosts
- Super Admin host bypass works for `admin.platform.com`
- CORS allows dynamic subdomains
- Rate limiting active on all routes
- Structured JSON logs with request ID
- Health check accessible

## Frontend (NextJS)

### Deliverables

- Monorepo:
    - `apps/admin`
    - `apps/storefront`
- Base routing by host (Next middleware)
- Shared UI + i18n skeleton (EN/BN files exist; translations can be partial initially)

### Definition of Done

- Admin app loads at `admin.platform.com`
- Storefront app loads at `{tenant}.platform.com`

---

# PART 1 — Super Admin: Plans + Tenant Control

✅ Go-live target: you can create plans and manage tenants (even before payments)

## Backend (NestJS)

### Data Models

- `plans`: price monthly/yearly, product_limit, is_active, deleted_at (soft delete)
- `tenants`: status ACTIVE/SUSPENDED, subdomain unique

### APIs

**Super Admin**

- `POST /v1/super/plans`
- `GET /v1/super/plans`
- `PATCH /v1/super/plans/:id`
- `DELETE /v1/super/plans/:id` (soft delete — sets `is_active=false`, `deleted_at` timestamp)

**Plan deletion rules:**
- Plans with active subscribers: soft delete only (hidden from public list, still linked to existing subscriptions)
- Plans with no subscribers: can be hard deleted

**Tenant management:**

- `GET /v1/super/tenants`
- `PATCH /v1/super/tenants/:id/suspend`
- `PATCH /v1/super/tenants/:id/activate`

### Rules

- Only SUPER_ADMIN can access `/super/*`
- If tenant is SUSPENDED:
    - tenant admin endpoints return 403
    - storefront endpoints return 403 (or "suspended" payload)
- Deleted plans remain in DB but are excluded from public listings

### Definition of Done

- Super Admin can CRUD plans (including soft delete)
- Can suspend/activate any tenant
- Suspended tenant can't use admin/storefront
- Deleted plans hidden from public but still functional for existing subscribers

## Frontend (NextJS Admin)

### Pages

- `/login` (super admin login)
- `/plans` (list + create/edit/delete with confirmation)
- `/tenants` (list + suspend/activate)

### Definition of Done

- All above pages functional
- Uses API tokens in httpOnly cookie (recommended)
- Soft delete shows confirmation dialog

---

# PART 2 — Tenant Onboarding Without Payment (Manual Provisioning)

✅ Go-live target: create tenants/stores manually for pilot customers

This lets you launch faster even if bKash takes time.

## Backend (NestJS)

### APIs (Super Admin)

- `POST /v1/super/tenants` (manual create tenant + tenant admin user)
    - input: store name, subdomain, plan_id, admin email/password
    - sets `setup_completed=false`
- `POST /v1/auth/login` for tenant admin
- `POST /v1/auth/logout` — invalidate token

### Rules

- Subdomain must be unique
- Tenant admin user must be linked to tenant

### Definition of Done

- Super admin can create a tenant manually
- Tenant can log in at `{tenant}.platform.com/admin`
- Tenant can log out

## Frontend (NextJS Admin)

### Tenant Admin UI base

- `{tenant}.platform.com/admin/login`
- `{tenant}.platform.com/admin` shell
- Logout button in header

### Definition of Done

- Tenant admin can log in and reach dashboard shell
- Tenant admin can log out
- Setup wizard still blocks real dashboard until completion (Part 3)

---

# PART 3 — Setup Wizard (Mandatory Gate) + Store Settings

✅ Go-live target: tenant can configure store and go "live" (even with no products yet)

## Backend (NestJS)

### Data Models

- `store_settings`:
    - store_name
    - logo_url (optional — uploaded via FileUploadModule)
    - theme (enum)
    - default_language (EN/BN)
    - shipping_config (district-based config pointer)
    - payment_config (bkash_enabled, cod_enabled)
- `tenants.setup_completed`

### File Upload Support

- `POST /v1/tenant/uploads` — upload logo image
- Files stored at `{UPLOAD_DIR}/{tenant_id}/logos/`
- `UPLOAD_DIR` configurable via `.env` (e.g., `UPLOAD_DIR=./uploads`)
- Max file size configurable via `MAX_FILE_SIZE_MB` env (default: 5MB)
- Allowed types: `image/jpeg`, `image/png`, `image/webp`

### APIs

- `GET /v1/tenant/settings`
- `PATCH /v1/tenant/settings`
- `POST /v1/tenant/setup/complete`
- `POST /v1/tenant/uploads`

### Enforcement

- Guard for tenant admin:
    - if `setup_completed=false` → only allow `/tenant/settings` + setup + upload endpoints

### Definition of Done

- Tenant cannot access main admin pages until setup complete
- Setup completion flips `setup_completed=true`
- Logo upload works with configurable storage directory

## Frontend (NextJS Admin)

### Pages

- `{tenant}.platform.com/admin/setup` multi-step form:
    1. Store name + logo upload
    2. Theme
    3. Default language
    4. Shipping
    5. Payment methods
- Middleware: redirect any `/admin/*` to `/admin/setup` if not completed

### Definition of Done

- Setup wizard works end-to-end and blocks dashboard until finished
- Logo upload with preview works

---

# PART 3.5 — Tenant Dashboard

✅ Go-live target: tenant admin sees a useful dashboard after setup completion

## Frontend (NextJS Admin)

### Dashboard Page (`/admin`)

A simple, informative dashboard showing:

- **Summary cards:**
    - Total products (count)
    - Total orders (count)
    - Pending orders (count)
    - Total revenue (sum of paid orders)
- **Recent orders list** (last 5-10 orders with status)
- **Low stock alerts** (products with stock < 5)
- **Plan usage** (products used / product limit with progress bar)

### Backend APIs

- `GET /v1/tenant/dashboard` — returns aggregated stats:
    - product_count, order_count, pending_orders, total_revenue, low_stock_products, recent_orders

### Definition of Done

- Dashboard loads with real data after setup is complete
- Stats update based on actual tenant data

---

# PART 4 — Product Management (Plan Limit Enforced)

✅ Go-live target: tenant can add products, manage catalog (storefront can show products)

## Backend (NestJS)

### Data Models

- `products` with bilingual name, stock, price, sku, images (array of file paths), tenant_id
- `categories`: tenant_id, name_en, name_bn, parent_id (optional), is_active

### APIs (Tenant Admin)

**Products:**

- `GET /v1/tenant/products` (with pagination, filtering, sorting)
- `POST /v1/tenant/products` (with image upload)
- `PATCH /v1/tenant/products/:id`
- `DELETE /v1/tenant/products/:id`

**Categories:**

- `GET /v1/tenant/categories`
- `POST /v1/tenant/categories`
- `PATCH /v1/tenant/categories/:id`
- `DELETE /v1/tenant/categories/:id`

### File Upload for Products

- `POST /v1/tenant/uploads` — upload product images
- Files stored at `{UPLOAD_DIR}/{tenant_id}/products/`
- Multiple images per product supported

### Pagination Standard

- Query: `?page=1&limit=20&sort=-created_at&search=shirt&filter[status]=ACTIVE`
- Response: `{ data: [...], meta: { page, limit, totalItems, totalPages } }`

### Rules

- Product must have name & price
- Enforce product_limit by plan on create
- Stock tracked and cannot go negative

### Definition of Done

- CRUD products works with image upload
- CRUD categories works
- Plan limit enforced server-side (returns 409 + upgrade message)
- Pagination, filtering, sorting work

## Frontend (NextJS Admin)

### Pages

- `/admin/products` list + pagination + filters
- `/admin/products/new` create (with image upload)
- `/admin/products/:id/edit` edit
- `/admin/categories` list
- `/admin/categories/new` create
- `/admin/categories/:id/edit` edit

### UI Rules

- If limit reached:
    - disable "Add Product"
    - show "Upgrade plan" banner/message

### Definition of Done

- Tenant can manage products and categories fully

---

# PART 5 — Storefront Browsing + Cart + Customer Auth (Client-Side Cart)

✅ Go-live target: customers can browse, register/login, and add to cart (no checkout yet)

## Backend (NestJS)

### APIs (Public Storefront)

- `GET /v1/public/products` (tenant scoped, with category filter)
- `GET /v1/public/products/:id`
- `GET /v1/public/categories` (tenant scoped)

### APIs (Customer Auth)

- `POST /v1/customer/register` (email, password, name — scoped to tenant)
- `POST /v1/customer/login`
- `POST /v1/customer/logout`

### Rules

- Must resolve tenant from host
- Only return ACTIVE tenant data (block suspended)
- Customer accounts scoped to tenant (email unique per tenant)

### Definition of Done

- Products list + details work from `{tenant}.platform.com`
- Customer can register and log in
- Customer email unique per tenant (not globally)

## Frontend (NextJS Storefront)

### Pages

- `/` home/products list (with category filter)
- `/products/:id`
- `/cart`
- `/register` (customer registration)
- `/login` (customer login)

### Cart Strategy (No Redis)

- Store cart in localStorage (or cookie)
- Validate stock when adding + at checkout later

### Localization

- Language toggle in header, stored in cookie/session

### Definition of Done

- Customer can browse bilingual storefront, register/login, and maintain cart

---

# PART 6 — Checkout (COD) + Order Creation + Tenant Order Management

✅ Go-live target: real orders can be placed via COD and processed by tenant

## Backend (NestJS)

### Data Models

- `orders`, `order_items`
- `customers` (optional model for guest info if not registered)
- District tables:
    - `divisions`, `districts`, `shipping_rates`

### Shipping Data Seeding

- Create a Prisma seed script (`prisma/seed.ts`) with all Bangladesh divisions and districts
- Seed data includes:
    - 8 divisions (name_en, name_bn)
    - 64 districts (division_id, name_en, name_bn)
    - Default shipping rates
- Run via `prisma db seed`

### Super Admin Shipping UI

- `GET /v1/super/divisions` — list all divisions
- `POST /v1/super/divisions` — add division
- `GET /v1/super/districts` — list all districts
- `POST /v1/super/districts` — add district
- Super Admin pages for managing divisions/districts

### APIs (Public)

- `POST /v1/public/orders`
    - payload: customer info + district + items + payment_method=COD
    - Supports both **guest checkout** (customer info in payload) and **authenticated checkout** (customer_id from JWT)
- `GET /v1/public/divisions` — list divisions for address form
- `GET /v1/public/districts` — list districts for address form

### APIs (Customer — authenticated)

- `GET /v1/customer/orders` (order history)
- `GET /v1/customer/orders/:id` (order detail)

### APIs (Tenant Admin)

- `GET /v1/tenant/orders`
- `GET /v1/tenant/orders/:id`
- `PATCH /v1/tenant/orders/:id/status`

### Email Notifications

- New order placed → email to tenant admin (fire-and-forget, logged to `notification_log`)
- Order status updated → email to customer (if email provided)
- Use `@nestjs-modules/mailer` with SMTP (configurable via env)

### Rules

- Validate BD phone and district
- Shipping calculated by district
- Stock validated + reduced in transaction (Prisma interactive transaction)
- COD:
    - order_status=PENDING
    - payment_status=COD_PENDING
- Guest orders: store customer info on order directly
- Authenticated orders: link to customer_id

### Definition of Done

- COD checkout creates orders reliably (guest + authenticated)
- Tenant can view orders and update status with timestamps
- Shipping data seeded with Bangladesh divisions/districts
- Email notification sent on new order
- Super Admin can manage divisions/districts

## Frontend (NextJS Storefront)

### Pages

- `/checkout` (COD option enabled, supports guest + logged-in)
- `/order-success`
- `/account/orders` (order history for logged-in customers)

### Definition of Done

- Customer can place COD order end-to-end (guest or logged-in)
- Logged-in customers can view order history

## Frontend (NextJS Admin)

### Pages

- `/admin/orders` list w/ filter + pagination
- `/admin/orders/:id` detail + status update

### Super Admin Pages

- `/divisions` (list + add)
- `/districts` (list + add)

### Definition of Done

- Tenant can manage orders and status updates
- Super Admin can manage divisions/districts

---

# PART 7 — bKash Payment for Orders (Customer Checkout)

✅ Go-live target: customers can pay with bKash and orders auto-confirm

## Backend (NestJS)

### APIs

- `POST /v1/payments/bkash/initiate` (for storefront checkout)
- `POST /v1/payments/bkash/webhook`

### Order Flow

1. Create order with:
    - payment_status=PENDING_PAYMENT
    - order_status=PENDING
2. Redirect customer to bKash
3. Webhook verifies → update:
    - payment_status=PAID
    - order_status=CONFIRMED

### Email Notifications

- Payment received → email to customer (confirmation)
- Payment received → email to tenant admin (new paid order)

### Security & Reliability

- Signature verification
- Amount validation
- Idempotency by `transaction_id` unique
- Webhook returns 200 fast; processing continues async in-process

### Definition of Done

- Real bKash payment confirms order automatically
- Email notifications sent on payment confirmation

## Frontend (NextJS Storefront)

### Checkout

- Add payment selection: bKash / COD
- On bKash choose → call initiate → redirect

### Definition of Done

- Customer can pay via bKash end-to-end

---

# PART 8 — Subscription Payment + Auto Tenant Provisioning (bKash)

✅ Go-live target: public signup → pay → store auto-created with subdomain

## Backend (NestJS)

### Data Models

- `subscriptions`:
    - tenant_id
    - plan_id
    - status: `PENDING`, `ACTIVE`, `EXPIRED`
    - starts_at, expires_at
    - payment_reference (unique)
    - created_at, updated_at

### APIs

- `GET /v1/plans` (public)
- `POST /v1/auth/register` (creates pending user)
- `POST /v1/subscriptions/bkash/initiate`
- `POST /v1/subscriptions/bkash/webhook` (provisions tenant)

### Provisioning Transaction (atomic — Prisma interactive transaction)

- Create tenant, subscription, tenant admin
- Generate subdomain
- setup_completed=false

### Subscription Lifecycle & Expiry

**State machine:** `PENDING → ACTIVE → EXPIRED`

- `PENDING`: created after registration, before payment
- `ACTIVE`: payment received (webhook), sets `starts_at` and `expires_at`
- `EXPIRED`: daily cron detects `expires_at < now()`

**Expiry handling (in-process, no queue):**

- `@nestjs/schedule` cron job: `@Cron('0 0 * * *')` (daily at midnight)
- Checks all subscriptions where `status=ACTIVE AND expires_at < now()`
- Updates subscription status: `ACTIVE → EXPIRED`
- Updates tenant status: `ACTIVE → SUSPENDED`

**Email notifications:**

- 7 days before expiry → warning email to tenant admin
- 1 day before expiry → urgent warning email to tenant admin
- On expiry → suspension notice to tenant admin

**Renewal:**

- Tenant admin initiates renewal payment (same bKash flow)
- On successful payment: extend `expires_at`, reset subscription to `ACTIVE`, tenant to `ACTIVE`
- Renewal API: `POST /v1/subscriptions/renew/initiate`

### Definition of Done

- Tenant can go: signup → pay → login → setup wizard → live store
- Subscriptions auto-expire via daily cron
- Expired tenants are suspended
- Renewal flow works
- Expiry warning emails sent

## Frontend (NextJS Admin / Marketing)

### Pages

- Landing page: "Get Started"
- Plan selection
- Registration form
- Payment initiation + success/failure pages

### Tenant Admin Subscription Page

- `/admin/subscription` — shows current plan, expiry date, renewal button

### Definition of Done

- End-to-end onboarding flow works without manual intervention
- Tenant admin can view subscription status and renew

---

# PART 9 — Full Localization (EN + BN) Completion

✅ Go-live target: "no mixed language strings" and full bilingual UX

## Backend

- Ensure all customer-facing & admin-facing entities support bilingual fields where needed
- Ensure tenant default language setting affects storefront default response

## Frontend

- Complete translation coverage for:
    - Storefront
    - Tenant admin
    - Super admin
- Language toggle:
    - storefront: header toggle, session/cookie stored
    - admin: setting-based default, optional toggle

### Definition of Done

- Full EN/BN coverage, no mixed strings

---

# Minimal "Go-Live Checklist" for Each Part (Use Every Time)

1. **DB migrations applied**
2. **Tenant isolation verified**
3. **Role/permission verified**
4. **Suspended tenant blocked**
5. **Happy path + 2 failure cases tested**
6. **Monitoring logs enabled** (structured JSON logs with request ID)
7. **Rate limiting verified**
8. **CORS verified** for cross-origin requests
9. **API versioning** (/v1/) confirmed

---

## Recommended Go-Live Order (Fastest Path)

If you want to launch quickly for pilot tenants:

1. Part 0 (Foundation)
2. Part 1 (Super Admin plans/tenants)
3. Part 2 (Manual tenant creation)
4. Part 3 (Setup wizard)
5. Part 3.5 (Tenant dashboard)
6. Part 4 (Products + Categories)
7. Part 5 (Storefront browsing + cart + customer auth)
8. Part 6 (COD checkout + orders + shipping seeding + notifications)
    
    → **You can go live here** (real stores can operate with COD)
    
9. Part 7 (bKash order payment)
10. Part 8 (bKash subscription + auto provisioning + subscription lifecycle)
11. Part 9 (Localization completion)

---