# 📘 PRD: MVP Version – Multi-Tenant eCommerce SaaS (Bangladesh)

# 1️⃣ MVP OBJECTIVE

Deliver a working SaaS platform where:

- A user can subscribe to a plan
- A store is automatically provisioned with subdomain
- Tenant completes setup wizard
- Tenant can add products
- Customers can place orders
- bKash + COD payment works
- System supports Bangla & English
- Super Admin can manage stores and plans

---

# 2️⃣ MVP MODULES

1. Super Admin Panel
2. Plan & Subscription System
3. Tenant Provisioning Engine
4. Store Setup Wizard
5. Tenant Admin Core
6. Storefront
7. Checkout & Payment (bKash + COD)
8. District-based Shipping
9. Localization (EN + BN)

---

---

# 3️⃣ USER FLOWS

---

## 🔵 FLOW 1: Tenant Onboarding & Store Creation

### Step-by-step Flow

1. User visits landing page
2. Clicks “Get Started”
3. Selects subscription plan
4. Registers account
5. Completes payment
6. System:
    - Creates tenant
    - Generates subdomain
    - Creates tenant admin user
7. Redirect to login
8. First login triggers Setup Wizard
9. Setup completed
10. Store becomes live

---

### 🎯 User Stories

### US-01: Select Subscription Plan

**As a** potential tenant

**I want** to view available plans

**So that** I can choose the right plan for my business

**Acceptance Criteria:**

- Plans display price (BDT)
- Shows features & limits
- Monthly/Yearly toggle visible

---

### US-02: Register Account

**As a** new tenant

**I want** to register with email & password

**So that** I can access my store admin

**Acceptance Criteria:**

- Email validation required
- Password minimum length enforced
- Duplicate email not allowed

---

### US-03: Payment Completion

**As a** tenant

**I want** to pay via bKash

**So that** my subscription activates

**Acceptance Criteria:**

- Payment redirect to gateway
- Webhook verifies payment
- Subscription activated only on success
- Store created after payment confirmation

---

### US-04: Auto Store Provisioning

**As a** tenant

**I want** my store to be automatically created

**So that** I don’t manually configure infrastructure

**Acceptance Criteria:**

- Unique subdomain generated
- Tenant record created
- Admin user linked to tenant
- Plan limits attached to tenant

---

---

# 🔵 FLOW 2: First Login – Setup Wizard

---

### Flow Steps

1. Login
2. System checks `setup_completed = false`
3. Redirect to Setup Wizard
4. Complete steps:
    - Store name
    - Logo
    - Theme
    - Language
    - Shipping
    - Payment
5. Mark setup as completed

---

### 🎯 User Stories

### US-05: Setup Wizard Mandatory

**As a** new tenant

**I want** to complete setup before accessing dashboard

**So that** my store is properly configured

**Acceptance Criteria:**

- Cannot access admin dashboard until completed
- All required fields validated

---

### US-06: Choose Language

**As a** tenant

**I want** to choose default store language

**So that** my customers see preferred language

**Acceptance Criteria:**

- Options: English / Bangla
- Language saved in store settings
- Storefront loads selected language by default

---

---

# 🔵 FLOW 3: Product Management

---

### Flow

1. Tenant logs in
2. Navigate to Products
3. Click Add Product
4. Fill:
    - Name (EN/BN)
    - Price (BDT)
    - SKU
    - Stock
    - Category
    - Images
5. Save

---

### 🎯 User Stories

### US-07: Add Product

**As a** tenant

**I want** to add products

**So that** customers can purchase them

**Acceptance Criteria:**

- Product must have name & price
- Cannot exceed product limit (plan-based)
- Image upload works
- Stock tracked

---

### US-08: Product Limit Enforcement

**As a** system

**I must** prevent tenant from exceeding plan limit

**So that** subscription logic is enforced

**Acceptance Criteria:**

- If product limit reached:
    - Show upgrade message
    - Disable Add button

---

---

# 🔵 FLOW 4: Customer Purchase Flow

---

### Flow Steps

1. Customer visits store (subdomain)
2. Browses products
3. Adds to cart
4. Goes to checkout
5. Enters:
    - Name
    - Phone (+880 validation)
    - Division
    - District
    - Address
6. Select payment:
    - bKash
    - COD
7. Confirm order
8. Order stored in DB

---

### 🎯 User Stories

### US-09: Add to Cart

**As a** customer

**I want** to add items to cart

**So that** I can purchase multiple products

**Acceptance Criteria:**

- Cart updates quantity
- Stock validation occurs
- Cart persists until checkout

---

### US-10: Bangladesh Address Validation

**As a** system

**I must** validate Bangladesh phone and district

**So that** shipping works properly

**Acceptance Criteria:**

- Phone must start with +880 or 01
- District dropdown available
- Shipping cost auto-calculated

---

### US-11: Place COD Order

**As a** customer

**I want** to select cash on delivery

**So that** I can pay upon receiving product

**Acceptance Criteria:**

- Order status set to Pending
- Payment status set to COD_PENDING

---

### US-12: Place bKash Order

**As a** customer

**I want** to pay via bKash

**So that** my order is confirmed instantly

**Acceptance Criteria:**

- Redirect to bKash
- Webhook validates payment
- Order status updated to Confirmed

---

---

# 🔵 FLOW 5: Order Management (Tenant)

---

### Flow

1. Tenant opens Orders page
2. Sees list of orders
3. Clicks order
4. Updates status

---

### 🎯 User Stories

### US-13: View Orders

**As a** tenant

**I want** to see all orders

**So that** I can process them

**Acceptance Criteria:**

- Filter by status
- Pagination
- View order details

---

### US-14: Update Order Status

**As a** tenant

**I want** to update order status

**So that** customers know delivery progress

**Acceptance Criteria:**

- Status dropdown available
- Status change saved
- Timestamp recorded

---

---

# 🔵 FLOW 6: Super Admin Management

---

### Flow

1. Super Admin logs in via admin subdomain
2. Views dashboard
3. Navigates to Stores
4. Suspend / activate store

---

### 🎯 User Stories

### US-15: Manage Plans

**As a** Super Admin

**I want** to create plans

**So that** tenants can subscribe

**Acceptance Criteria:**

- Plan must have price
- Product limit defined
- Active/inactive toggle

---

### US-16: Suspend Store

**As a** Super Admin

**I want** to suspend store

**So that** expired subscriptions cannot operate

**Acceptance Criteria:**

- Suspended store cannot access admin
- Storefront shows suspension message

---

---

# 🔵 FLOW 7: Localization

---

### 🎯 User Stories

### US-17: Switch Language (Storefront)

**As a** customer

**I want** to switch language

**So that** I can understand content

**Acceptance Criteria:**

- Toggle available in header
- Language preference stored in session

---

### US-18: Admin Panel Language Switch

**As a** tenant

**I want** admin interface in Bangla

**So that** I can operate easily

**Acceptance Criteria:**

- All UI labels translatable
- No mixed language strings

---

---

# 4️⃣ NON-FUNCTIONAL MVP REQUIREMENTS

- Load time under 3 seconds
- Secure tenant isolation
- Role-based access control
- 99% uptime target
- Webhook security validation

---

# 5️⃣ MVP RELEASE CRITERIA

The MVP is considered complete when:

- A tenant can go from signup → live store without manual intervention
- Customer can place real paid order
- Super Admin can manage tenants & plans
- Bangla & English fully functional
- Plan limits enforced

---