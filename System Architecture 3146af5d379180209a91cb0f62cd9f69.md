# System Architecture

- **Backend:** NestJS
- **Frontend (Admin + Storefront):** NextJS (single monorepo)
- **DB:** PostgreSQL
- **ORM:** Prisma
- **No external cache, no Redis, no queue system**
- **Background work:** "Async inside app process" (non-blocking handlers + scheduled jobs in-process)
- **Caching:** simple **in-memory cache** only (per instance)

### 1.1 Deployment Topology (MVP)

**Monorepo structure:**

- `apps/api` → NestJS
- `apps/storefront` → NextJS (storefront)
- `apps/admin` → NextJS (tenant admin + super admin UI)

**Domain routing**

- `admin.platform.com` → Super Admin UI (NextJS)
- `{tenant}.platform.com/admin` → Tenant Admin UI (NextJS)
- `{tenant}.platform.com` → Storefront UI (NextJS)
- `api.platform.com` → NestJS API (or `/api` behind same gateway)

### 1.2 API Versioning

All API endpoints must be prefixed with `/v1/`. Example: `/v1/public/products`, `/v1/auth/login`.

NestJS implementation: use `app.setGlobalPrefix('v1')` or versioning via `@nestjs/common` `VersioningType.URI`.

### 1.3 Tenant Resolution

Tenant is resolved **from hostname** for every request.

**Rule**

- `admin.platform.com` → `tenant = null` (Super Admin)
- `{tenant}.platform.com` → load tenant by `subdomain`

**NestJS Implementation**

- `TenantResolverMiddleware` reads `req.hostname`, extracts subdomain, loads tenant from DB, sets `req.tenant`.

---

## 2) Backend (NestJS) — Required Modules

> Each module below maps directly to PRD modules/flows.

### 2.1 AuthModule

**Auth types**

- **Tenant Admin:** email/password (role = TENANT_ADMIN)
- **Super Admin:** email/password (role = SUPER_ADMIN)
- **Customer:** email/password registration + login (role = CUSTOMER, scoped to tenant)
- **Guest Checkout:** allowed without account; customer info collected at checkout

**Implementation**

- Password hashing: bcrypt
- Tokens: JWT access token (+ optional refresh token)
- Guards:
    - `JwtAuthGuard`
    - `RolesGuard` (SUPER_ADMIN vs TENANT_ADMIN vs CUSTOMER)
- Logout: invalidate token (blacklist or short-lived token + refresh rotation)

---

### 2.2 TenantModule (Provisioning Engine)

Triggered **only after successful subscription payment** (bKash flow).

**Provisioning Transaction (mandatory atomic)**

1. Create tenant record
2. Create tenant admin user
3. Attach plan + create subscription
4. Create default store settings (language/theme/shipping/payment flags)

**NestJS requirement**

- Use Prisma interactive transactions (`prisma.$transaction()`).

**Idempotency**

- Store `payment_reference` (unique)
- If webhook repeats: return success without duplicating tenant/subscription.

---

### 2.3 PlanModule + SubscriptionModule

Supports:

- Plan CRUD (Super Admin) — **soft delete** for plans with active subscribers
- Plan list for signup
- Subscription state machine: `PENDING -> ACTIVE -> EXPIRED`

**Plan soft delete**

- Plans with active subscribers cannot be hard deleted
- `DELETE /super/plans/:id` sets `is_active=false` and `deleted_at` timestamp
- Inactive/deleted plans are hidden from public plan list but remain linked to existing subscriptions

**Expiry handling (no queue)**

- Use **in-process scheduler**:
    - `@nestjs/schedule` with `@Cron('0 0 * * *')` daily check
- Update tenant status if expired: `ACTIVE -> SUSPENDED`

**Subscription lifecycle**

- `PENDING` → payment received → `ACTIVE` (with `starts_at`, `expires_at`)
- Daily cron checks `expires_at < now()` → `EXPIRED`
- `EXPIRED` → tenant `ACTIVE -> SUSPENDED`
- Renewal: new payment extends `expires_at`, resets status to `ACTIVE`

---

### 2.4 SetupWizardModule

Implements "Setup Wizard mandatory" gating

**Data model**

- `tenant.setup_completed` boolean
- `store_settings` table: name, logo_url, theme, language_default, shipping config, payment config

**Access enforcement**

- For tenant admin routes: guard/middleware checks `setup_completed`, blocks dashboard until done.

---

### 2.5 ProductModule

Implements product creation and plan-limit enforcement

**Hard requirements**

- Every product row must have `tenant_id`
- Product fields: bilingual name, price, sku, stock, category_id, images (stored as array of file paths)

**Plan limit enforcement (must be server-side)**

- On create:
    - `SELECT COUNT(*) WHERE tenant_id = ?`
    - Compare with `plan.product_limit`
- If limit reached:
    - Return 409 + message "Upgrade plan" and UI should disable Add button

---

### 2.6 CategoryModule

Tenant-scoped product categories.

- `categories` table: `tenant_id`, `name_en`, `name_bn`, `parent_id` (optional for nested), `is_active`
- CRUD endpoints for tenant admin
- Categories returned with public product listings

---

### 2.7 StorefrontModule

Customer browsing:

- list products by tenant (with category filter)
- product details
- cart support (see below)

---

### 2.8 CartModule (No Redis)

Since you don't want external cache now:

**MVP approach**

- Store cart in **localStorage** on client side (NextJS).
- On checkout submit: send cart items payload to API.
- Server re-validates stock + price.

This avoids needing Redis/DB cart storage.

---

### 2.9 OrderModule

Implements order placement + order management

**Order placement**

- Validate phone (+880/01)
- Validate district selection
- Calculate shipping cost district-based
- Validate stock for each item
- Create `order` + `order_items` in one DB transaction (Prisma interactive transaction)
- Reduce stock (inside same transaction)
- Support both guest and authenticated checkout
- For authenticated customers: link order to `customer_id`
- For guest checkout: store customer info directly on order

**Statuses**

- `order_status`: PENDING, CONFIRMED, SHIPPED, DELIVERED, CANCELLED
- `payment_status`: COD_PENDING, PENDING_PAYMENT, PAID, FAILED

---

### 2.10 PaymentModule (bKash + COD)

Implements checkout with bKash + COD

**COD**

- Create order immediately
- payment_status = COD_PENDING
- order_status = PENDING

**bKash**

- Create order with:
    - payment_status = PENDING_PAYMENT
    - order_status = PENDING
- Redirect to bKash checkout
- Webhook verifies and updates:
    - payment_status = PAID
    - order_status = CONFIRMED

**Webhook security**

- Verify signature / token (per bKash docs)
- Check amount/currency match
- Idempotency by `transaction_id` unique constraint

---

### 2.11 ShippingModule

District-based shipping

**Tables**

- `divisions`
- `districts` (division_id, name_en, name_bn)
- `district_shipping_rates` (tenant_id optional; for MVP can be global default)

**Data seeding**

- Bangladesh division/district data seeded via `prisma db seed` script
- Super Admin UI also available for managing divisions/districts

**Checkout**

- shipping_cost derived from district id

---

### 2.12 FileUploadModule

**Strategy:** Local file uploads with configurable upload directory.

**Configuration**

- Upload directory path set via `UPLOAD_DIR` environment variable (e.g., `UPLOAD_DIR=./uploads`)
- Serves uploaded files via a static file route (e.g., `/uploads/*`)

**Endpoints**

- `POST /v1/tenant/uploads` — upload file(s), returns file path(s)
- Files stored in `{UPLOAD_DIR}/{tenant_id}/{category}/` (e.g., `uploads/tenant-abc/products/img.jpg`)

**Constraints**

- Max file size limit (configurable via env, e.g., `MAX_FILE_SIZE_MB=5`)
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`
- Image processing: generate thumbnails on upload (optional for MVP)

**Usage**

- Logo upload (Setup Wizard)
- Product image upload (Product Management)

---

### 2.13 LocalizationModule

Bangla & English across admin + storefront

**NextJS**

- Use `next-intl` or `next-i18next`
- Locale files: `en.json`, `bn.json`

**Database**

- bilingual columns: `name_en`, `name_bn`

**Rules**

- No mixed language strings in UI
- Storefront has language toggle; stored in cookie/session

---

### 2.14 NotificationModule

**Current scope:** Email notifications only. Web-based notifications planned for future.

**Implementation**

- Use `@nestjs-modules/mailer` with SMTP or transactional email provider (configurable via env)
- Fire-and-forget promise (in-process, non-blocking)
- If send fails: log error; add to `notification_log` table for manual retry

**Triggers**

- New order placed → email to tenant admin
- Order status updated → email to customer (if email provided)
- Subscription expiry warning → email to tenant admin (7 days before, 1 day before)

---

## 3) Database & ORM

**Stack:** Prisma + PostgreSQL

Reason: strong schema, migrations, transaction support, good DX in NestJS.

**Tenant isolation**

- Every tenant-owned table has `tenant_id`
- API layer must always filter by `tenant_id` from request context

**Hard safety**

- Add composite indexes: `(tenant_id, created_at)` for products/orders
- Add unique constraints:
    - tenants.subdomain UNIQUE
    - users.email UNIQUE (scoped per role — tenant admin globally unique, customers unique per tenant)
    - payments.transaction_id UNIQUE
- Soft delete: use `deleted_at` timestamp column on plans (and optionally other entities later)

---

## 4) In-Memory Cache Requirement

Since you want **in-memory only**:

### What we *can* safely cache

- Plan list (read-heavy)
- District list (rarely changes)
- Tenant settings (read-heavy)

### Implementation

- NestJS `CacheModule.register({ store: 'memory', ttl: X })`
- Or a simple `Map` cache wrapper with TTL

### Important constraint (must be accepted)

In-memory cache is **per instance**. If you run multiple API instances, cache won't be shared and may be inconsistent. This is acceptable for MVP, but document it.

---

## 5) "Async Background Process" Without Queue

### 5.1 Non-blocking webhook handling

- Immediately validate + persist raw payload
- Respond `200 OK` quickly
- Continue processing using `void processPayment(...)` (still same process)

### 5.2 In-process scheduled jobs

- Subscription expiry check: `@nestjs/schedule` daily cron
- Optional: cleanup jobs (logs, temp uploads)

### 5.3 Email notifications

- Fire-and-forget promise (still in-process)
- If it fails, log to `notification_log` table for manual retry or next scheduled run

**Limitation**

If the process crashes mid-job, that async task can be lost. For MVP that's acceptable *if* we design critical flows (like payment confirmation) to be idempotent and retryable via webhook repeats.

---

## 6) Error Handling & Validation

### 6.1 Standard Error Response Format

All API errors must follow this shape:

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request",
  "errors": [
    { "field": "email", "message": "must be a valid email" }
  ],
  "timestamp": "2026-03-05T00:00:00.000Z",
  "path": "/v1/auth/login"
}
```

### 6.2 Validation

- **Backend:** `class-validator` + `class-transformer` (NestJS standard)
- **Global validation pipe:** `app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))`
- **Frontend:** Form validation using the framework's built-in or `zod`

### 6.3 Global Exception Filter

- Custom `AllExceptionsFilter` catches all unhandled exceptions
- Formats output using the standard error shape above
- Logs errors with request context (tenant, user, path)

---

## 7) Logging & Monitoring

### 7.1 Logging

- Use NestJS built-in `Logger` service with `pino` as the transport for structured JSON logs
- Log levels: `error`, `warn`, `log`, `debug`
- Every log entry includes: `timestamp`, `level`, `message`, `requestId`, `tenantId` (if applicable)

### 7.2 Request Logging

- Global middleware logs every request: method, path, status, duration, tenantId
- Correlation ID (`X-Request-Id` header) propagated through the request lifecycle

### 7.3 Health Check

- `GET /health` — returns `{ status: 'ok', timestamp, uptime }` (excluded from auth)

---

## 8) CORS Configuration

**Challenge:** Dynamic tenant subdomains mean we can't hardcode allowed origins.

**Implementation**

- Use NestJS `app.enableCors()` with a dynamic origin function
- The function checks if the request origin matches `*.platform.com` pattern
- Also allow `admin.platform.com` and localhost origins for dev
- Configurable via `CORS_ALLOWED_PATTERN` env variable

---

## 9) Rate Limiting

**Implementation:** Use `@nestjs/throttler` package

**Defaults**

| Endpoint Group | Limit | Window |
|---|---|---|
| Auth endpoints (`/auth/*`) | 5 requests | 60 seconds |
| Public storefront APIs | 60 requests | 60 seconds |
| Tenant admin APIs | 30 requests | 60 seconds |
| Webhook endpoints | 10 requests | 60 seconds |

- Apply globally via `ThrottlerGuard`
- Override per-route with `@Throttle()` decorator
- Returns `429 Too Many Requests` when exceeded

---

## 10) NextJS (Admin + Storefront) Requirements

### 10.1 Route Structure

- Storefront: `{tenant}.platform.com/*`
- Tenant admin: `{tenant}.platform.com/admin/*`
- Super admin: `admin.platform.com/*`

### 10.2 Auth

- Admin UI uses JWT stored in httpOnly cookie (recommended)
- Storefront: optional customer login (JWT in httpOnly cookie)
- Middleware protects `/admin` routes
- Setup wizard guard: if `setup_completed=false`, force `/admin/setup`

### 10.3 i18n

- Admin + storefront both must support EN/BN

---

## 11) MVP API Endpoints (Minimum Set)

**Public Storefront**

- `GET /v1/public/products`
- `GET /v1/public/products/:id`
- `GET /v1/public/categories`
- `POST /v1/public/orders` (checkout — guest or authenticated)

**Auth**

- `POST /v1/auth/register` (plan selected — for tenant signup)
- `POST /v1/auth/login`
- `POST /v1/auth/logout`

**Customer Auth (Storefront)**

- `POST /v1/customer/register`
- `POST /v1/customer/login`
- `POST /v1/customer/logout`
- `GET /v1/customer/orders` (order history)
- `GET /v1/customer/orders/:id`

**Plans**

- `GET /v1/plans` (public)
- `POST /v1/super/plans` (super admin)
- `PATCH /v1/super/plans/:id`
- `DELETE /v1/super/plans/:id` (soft delete)

**Provisioning**

- `POST /v1/payments/bkash/initiate`
- `POST /v1/payments/bkash/webhook`

**Setup**

- `GET /v1/tenant/settings`
- `PATCH /v1/tenant/settings`
- `POST /v1/tenant/setup/complete`

**File Uploads**

- `POST /v1/tenant/uploads`

**Products**

- `GET /v1/tenant/products`
- `POST /v1/tenant/products`
- `PATCH /v1/tenant/products/:id`
- `DELETE /v1/tenant/products/:id`

**Categories**

- `GET /v1/tenant/categories`
- `POST /v1/tenant/categories`
- `PATCH /v1/tenant/categories/:id`
- `DELETE /v1/tenant/categories/:id`

**Orders**

- `GET /v1/tenant/orders`
- `GET /v1/tenant/orders/:id`
- `PATCH /v1/tenant/orders/:id/status`

**Super Admin**

- `GET /v1/super/tenants`
- `PATCH /v1/super/tenants/:id/suspend`
- `PATCH /v1/super/tenants/:id/activate`
- `GET /v1/super/divisions`
- `POST /v1/super/divisions`
- `GET /v1/super/districts`
- `POST /v1/super/districts`

**Shipping**

- `GET /v1/public/divisions`
- `GET /v1/public/districts`

**Health**

- `GET /health`

---

## 12) Pagination, Filtering & Sorting

### Standard Query Parameters

| Parameter | Format | Example |
|---|---|---|
| `page` | 1-indexed page number | `?page=2` |
| `limit` | Items per page (default: 20, max: 100) | `?limit=10` |
| `sort` | Field name; prefix `-` for desc | `?sort=-created_at` |
| `search` | Free-text search | `?search=shirt` |
| `filter[field]` | Field-specific filters | `?filter[status]=ACTIVE` |

### Standard Response Envelope

```json
{
  "data": [...],
  "meta": {
    "page": 2,
    "limit": 20,
    "totalItems": 156,
    "totalPages": 8
  }
}
```

### Implementation

- Use a shared `PaginationDto` and `PaginationService` in NestJS
- Use `prisma-pagination` or custom implementation with Prisma `skip`/`take`
- Sort direction: `sort=name` (asc), `sort=-name` (desc)

---

## 13) Non-Functional Requirements (Enforced)

- Tenant isolation (strict)
- RBAC
- Webhook security validation
- Load time target (<3s) — achievable with SSR + indexed queries even without external cache
- API versioning (`/v1/` prefix)
- Structured logging with correlation IDs
- CORS for dynamic subdomains
- Rate limiting on all public and auth endpoints

---