# 🛍️ Nizak — Clothing E-Commerce Backend

A TypeScript clothing e-commerce backend built with **Express 5**, **PostgreSQL**, **Prisma 8** (`@prisma/orm-postgres`), **Redis**, **Zod 4**, and **Stripe**.

Nizak is designed to solve the core reliability problems of online apparel stores — variant-level inventory (size/color SKUs), race conditions during concurrent checkouts, immutable historical order records, and safe payment-attempt handling — using contract-driven database modeling, explicit row-level locking, and exact decimal arithmetic.

> **Repository Status:** The backend API (`server/`) is actively developed and functional across authentication, user profiles & address books, catalog/variants, media uploads, cart, transactional order lifecycle, and site settings. Stripe Checkout integration is currently **in progress** (see [Implementation Status & Roadmap](#-implementation-status--roadmap)). The `client/` and `admin/` directories are reserved placeholders for upcoming frontend apps.

---

## 🌟 Core Engineering Highlights

- **Overselling & Deadlock Prevention:** Cart mutations lock the active cart row, and checkout locks `ProductVariant` rows in deterministic `variantId` order (`SELECT ... FOR NO KEY UPDATE`) inside a single PostgreSQL transaction so concurrent buyers cannot oversell limited stock or deadlock each other.
- **Immutable Order Snapshots:** Checkout freezes product names, SKUs, sizes, colors, unit prices, and the full shipping address JSON onto `customer_order` and `order_item`, keeping historical invoices accurate even if products, prices, or saved addresses later change or are deleted.
- **Exact Monetary Arithmetic:** Pricing, cart totals, order subtotals, shipping fees, and payment minor-unit conversions (`amount * 100`) are computed with `decimal.js` and validated as safe integers rather than relying on native IEEE-754 floating-point math.
- **Order Locking, Payment Reuse & Stripe Idempotency:** Payment initiation locks the target `CustomerOrder` row (`forNoKeyUpdate()`), rejects duplicate or already-paid orders, reuses an existing `PENDING` Stripe payment row under concurrent requests, and creates Stripe Checkout Sessions with a deterministic `idempotencyKey` (`nizak-checkout-${paymentId}`).
- **Contract-Driven PostgreSQL ORM (Prisma 8):** Data models live in [`server/src/prisma/contract.prisma`](server/src/prisma/contract.prisma) and emit typed runtime artifacts (`contract.json`, `contract.d.ts`).
- **Session & OTP Security:** Short-lived JWT access tokens (30 min, cookie + Bearer) paired with SHA-256 hashed, rotatable 7-day refresh tokens in PostgreSQL (with token-reuse detection that revokes all user sessions) and Redis-backed OTP flows for registration, password reset, and dual-OTP email changes.
- **Isolated Integration Testing:** Vitest + Supertest integration tests enforce a strict test-database guard (`localhost:5544/nizak_test`) in both test setup and transactional database cleanup, including concurrent payment initiation tests.

---

## 🏗️ Repository Architecture

```text
Nizak/
├── README.md                           # Project documentation (this file)
├── AGENTS.md                           # Backend architecture & development guidelines
├── clothing_ecommerce_erd.puml         # PlantUML Entity-Relationship Diagram (PostgreSQL schema)
├── client/                             # Reserved for customer storefront (currently empty)
├── admin/                              # Reserved for admin dashboard (currently empty)
└── server/                             # Express 5 + TypeScript backend API
    ├── migrations/                     # Prisma 8 migration packages, refs, and contract snapshots
    ├── src/
    │   ├── index.ts                    # Express app setup (Helmet, CORS, JSON, cookies, /api, /health)
    │   ├── config/                     # Redis, Cloudinary, and Stripe client initialization
    │   ├── middlewares/                # JWT auth, RBAC, Zod validation, Multer upload, error handler
    │   ├── modules/
    │   │   ├── index.ts                # Mounts all 8 domain routers under /api
    │   │   ├── auth/                   # OTP registration, login, refresh rotation, logout, password reset
    │   │   ├── user/                   # Profile, Cloudinary avatar, address book, password/email changes, admin user management
    │   │   ├── category/               # Category CRUD with auto-generated unique slugs
    │   │   ├── product/                # Catalog, DRAFT/ACTIVE/ARCHIVED lifecycle, multi-image gallery, variants & SKU generation
    │   │   ├── cart/                   # Active cart management with transactional stock checks
    │   │   ├── order/                  # Transactional checkout, cancellation & restock, admin fulfillment & COD collection
    │   │   ├── payment/                # Payment attempts & Stripe Checkout provider (in progress)
    │   │   └── setting/                # Public/admin key-value JSON site settings
    │   ├── prisma/
    │   │   ├── contract.prisma         # Source of truth for tables, enums, indexes, and constraints
    │   │   ├── contract.d.ts           # Emitted TypeScript contract types
    │   │   ├── contract.json           # Emitted runtime contract metadata
    │   │   └── db.ts                   # Prisma 8 Postgres ORM runtime instance
    │   └── utils/                      # AppError, asyncHandler, response envelope, JWT/refresh tokens, OTP, Redis, Nodemailer, Cloudinary, SKU/slug/order helpers
    ├── tests/
    │   ├── setup.ts                    # Loads .env.test and enforces isolated test DB URL guard
    │   ├── helpers/
    │   │   ├── fixtures.ts             # Reusable DB fixture builders
    │   │   └── reset-db.ts             # Safe transactional cleanup in reverse FK order
    │   ├── health.test.ts              # HTTP smoke test (GET /health)
    │   └── payment.test.ts             # Service-level e-commerce & concurrency integration tests
    ├── prisma.config.ts                # Prisma 8 CLI configuration
    ├── vitest.config.ts                # Vitest test runner configuration
    ├── tsconfig.json                   # Strict TypeScript compiler configuration
    ├── .env.example                    # Environment variable template
    └── package.json
```

---

## 🧰 Tech Stack

| Domain | Technology | Usage in Nizak |
|---|---|---|
| **Runtime & Language** | Node.js (ESM), TypeScript 7 | Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`) |
| **HTTP Framework** | Express 5 (`express`) | Modular domain routers, centralized `errorHandler`, `sendSuccess` envelope |
| **Database & ORM** | PostgreSQL, Prisma 8 (`@prisma/orm-postgres`) | Contract-first schema, typed ORM client, interactive transactions, `forNoKeyUpdate()` locking |
| **Decimal Math** | `decimal.js` | Exact currency totals and minor-unit conversions |
| **Cache / Ephemeral State** | Redis (`ioredis`) | TTL-scoped OTP sessions for registration, password reset, and email/password change flows |
| **Validation** | Zod 4 (`zod`) | Request `body`, `params`, and `query` validation middleware (`validate.middleware.ts`) |
| **Payments** | Stripe (`stripe`) | Checkout Session creation/retrieval with idempotency keys *(webhook & persistence WIP)* |
| **Media Pipeline** | Cloudinary (`cloudinary`), Multer (`multer`), `streamifier` | In-memory buffer uploads (max 10 MB; JPEG/PNG/WebP), orphan cleanup on DB failure |
| **Email** | Nodemailer (`nodemailer`) | Gmail transport for OTP codes, welcome emails, and password/email change alerts |
| **Security & Auth** | `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `cookie-parser` | Access/refresh JWT cookies, password hashing, HTTP headers, allowlist CORS |
| **Testing** | Vitest 5 (`vitest`), Supertest (`supertest`) | HTTP smoke tests and PostgreSQL-backed transactional/concurrency integration tests |

---

## 🔄 Core Business Workflows & Architecture Decisions

### 1. Authentication & Authorization (`auth`, `user`)
- **Two-Step OTP Registration:** `POST /api/auth/register/request` hashes the password, stores pending signup data + hashed OTP in Redis (10-minute TTL), and emails the OTP. `POST /api/auth/register/verify` verifies the OTP, creates the `User`, issues a 30-minute JWT `access_token` cookie (also returned as `accessToken` in JSON), and stores a SHA-256 hashed 7-day `RefreshToken` in PostgreSQL (`refreshToken` HttpOnly cookie).
- **Refresh Token Rotation & Reuse Detection:** `POST /api/auth/refresh` revokes the presented token and issues a new pair. Presenting an already-revoked refresh token revokes **all** refresh tokens for that user.
- **Role-Based Access Control:** `authenticate` verifies the JWT (from `access_token` cookie or `Authorization: Bearer` header), loads the user from PostgreSQL, and blocks `SUSPENDED` accounts. `requireRole("ADMIN")` restricts administrative routes.
- **Address Book:** `user.service.ts` automatically sets a user's first address as `isDefault: true`, unsets previous defaults when switching, and promotes another address if the default is deleted.

### 2. Catalog, Variants & Media (`category`, `product`)
- Categories and products automatically generate unique URL slugs (`generateSlug`, `generateUniqueProductSlug`).
- Products support `DRAFT`, `ACTIVE`, and `ARCHIVED` statuses. Public storefront endpoints (`GET /api/products`, `GET /api/products/:slug`) strictly return `ACTIVE` products, while `/api/products/admin*` exposes all statuses.
- Pricing, SKU (auto-generated via `generateSku`), size, color, and stock live on `ProductVariant`.
- Product creation wraps product + initial variant inserts in `db.transaction` and deletes uploaded Cloudinary assets if the database write fails. Each product supports up to 10 images.

### 3. Cart & Transactional Checkout (`cart`, `order`)
- **Cart (`cart.service.ts`):** Adding or decreasing items locks the user's `ACTIVE` cart (`forNoKeyUpdate()`) inside a transaction and checks that the product is `ACTIVE` and stock is sufficient, without deducting stock prematurely.
- **Checkout (`order.service.ts`):**
  1. Validates the customer's saved `addressId` and captures an immutable `shippingAddress` JSON snapshot.
  2. Runs inside `db.transaction`, locking the `ACTIVE` cart and sorting `cartItems` by `variantId` before locking each `ProductVariant` (`forNoKeyUpdate()`) to avoid deadlocks.
  3. Re-validates product `ACTIVE` status and variant stock, computes `subtotal`, `shippingFee` (`50.00 EGP` default), and `totalAmount` with `decimal.js`, creates `CustomerOrder` (`PENDING`) + `OrderItem` snapshots, decrements variant stock, and marks the cart `CONVERTED`.
  4. If `paymentProvider === "CASH_ON_DELIVERY"`, creates a `PENDING` `Payment` row inside the same transaction.
- **Cancellation & Fulfillment:**
  - Customers can self-cancel `PENDING` orders (and `CONFIRMED` COD orders, but not paid online orders) via `PATCH /api/orders/:id/cancel` with a required `cancellationReason`.
  - Both customer cancellation and admin cancellation (`PATCH /api/orders/:id/status` with `CANCELLED`) lock the order, restore variant stock in deterministic `variantId` order, and mark `PENDING` payments as `FAILED`.
  - Marking an order `DELIVERED` automatically marks any `PENDING` `CASH_ON_DELIVERY` payment as `SUCCEEDED` with `paidAt`.

### 4. Payments (`payment`) — Work in Progress
- **What is implemented (`payment.service.ts`, `providers/stripe.provider.ts`):**
  - `POST /api/payments/initiate` locks the `CustomerOrder` (`forNoKeyUpdate()`), verifies ownership, `PENDING` status, no prior `SUCCEEDED` payment, and no conflicting pending provider; validates the minor-unit amount via `decimal.js`; and either creates or reuses a `PENDING` `STRIPE` payment record.
  - Calls `createStripeCheckoutSession` (with `idempotencyKey: nizak-checkout-${paymentId}`) when `payment.transactionId` is null, or `getStripeCheckoutSession` when resuming an existing session.
  - Validates that the Stripe session is `open` with a non-null `url`, and verifies `metadata.paymentId`, `metadata.orderId`, `amount_total`, and `currency` (raising `409 Conflict` on mismatch).
  - `GET /api/payments/order/:orderId` returns payment attempts for the order owner or an `ADMIN`.
- **What is still unfinished:**
  - Persisting the newly created Stripe `session.id` back into `Payment.transactionId` and returning the checkout URL (`session.url`) in the `initiatePayment` response.
  - Implementing `POST /api/payments/webhook` (raw-body middleware, Stripe signature verification, and transactional `Payment: SUCCEEDED`/`FAILED`/`REFUNDED` + `CustomerOrder: CONFIRMED` fulfillment).
  - Making Stripe `success_url` and `cancel_url` configurable via environment variables (currently hardcoded to `http://localhost:5000/success` and `http://localhost:5000/cancel`).
  - Updating provider tests so Stripe Checkout Session creation/retrieval, persistence, and webhooks are fully covered without relying on live network calls.
  - **Paymob** is present in the `PaymentProvider` database enum for future use, but is **not implemented**.

---

## 🗄️ Database Schema & ERD

The PostgreSQL schema is defined in [`server/src/prisma/contract.prisma`](server/src/prisma/contract.prisma) and visualized in [`clothing_ecommerce_erd.puml`](clothing_ecommerce_erd.puml).

### Entities Overview (12 Tables)

| Domain | Tables | Key Constraints & Relations |
|---|---|---|
| **Identity & Access** | `user`, `address`, `refresh_token` | `user.email` unique; `refresh_token.tokenHash` unique; `address` & `refresh_token` cascade on user delete |
| **Catalog** | `category`, `product`, `product_variant` | `category.slug`, `product.slug`, `product_variant.sku`, and `(productId, sku)` unique; variants cascade on product delete |
| **Shopping Cart** | `cart`, `cart_item` | `UNIQUE(cartId, variantId)` prevents duplicate variant lines per cart; cascades on cart/variant delete |
| **Orders** | `customer_order`, `order_item` | `customer_order.orderNumber` unique; `addressId` & `order_item.variantId` use `ON DELETE SET NULL` to preserve order history |
| **Payments** | `payment` | `1 : N` payment attempts per order; `provider` & `status` validated by PostgreSQL `CHECK` constraints |
| **Configuration** | `site_setting` | `site_setting.key` unique; optional `updatedByAdminId` FK to `user` |

All 7 enums (`UserRole`, `UserStatus`, `ProductStatus`, `CartStatus`, `OrderStatus`, `PaymentStatus`, `PaymentProvider`) use Prisma 8 `@@type("pg/text@1")` and are enforced in PostgreSQL via `CHECK` constraints.

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** >= 20.x
- **PostgreSQL** >= 15.x
- **Redis** >= 6.x
- **Cloudinary** account (for profile and product image uploads)
- **Stripe** test account (for Stripe Checkout Session creation)

### 2. Installation
```bash
git clone <repository-url>
cd Nizak/server
npm install
```

### 3. Environment Configuration
Copy [`server/.env.example`](server/.env.example) to `server/.env` and replace all placeholder values:

```env
# Server
PORT=5000
NODE_ENV=development

# Database & Cache
DATABASE_URL=postgresql://user:password@localhost:5432/Nizak?schema=public
REDIS_URL=redis://localhost:6379

# Authentication
JWT_SECRET=your_jwt_secret_key

# Frontend URLs (CORS allowlist)
CLIENT_URL=http://localhost:3000
ADMIN_URL=http://localhost:3001

# Email (Gmail via Nodemailer)
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_gmail_app_password

# Cloudinary (Image Uploads)
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Stripe (Payments)
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
```

> **Note:** `server/.env.example` also lists `PAYMOB_*` placeholders for future Paymob work, though Paymob is not currently implemented in `server/src/`.

For running Vitest integration tests, create `server/.env.test` pointing to a dedicated local test database (enforced by [`server/tests/setup.ts`](server/tests/setup.ts)):

```env
TEST_DATABASE_URL=postgresql://user:password@localhost:5544/nizak_test?schema=public
```

### 4. Database Setup (Prisma 8)
Emit the contract artifacts whenever [`server/src/prisma/contract.prisma`](server/src/prisma/contract.prisma) changes:
```bash
npm run contract:emit
```

Preview and apply schema changes to your local development database:
```bash
npx prisma db update --dry-run
npx prisma db update
```

To push the schema to the isolated test database (`localhost:5544/nizak_test`), run `npx prisma db update` with `DATABASE_URL` set to your `TEST_DATABASE_URL`.

### 5. Executable Commands (Run inside `server/`)

| Command | Purpose |
|---|---|
| `npm run dev` | Start development server with hot reload (`tsx watch src/index.ts`) |
| `npm run build` | Compile TypeScript (`tsc`) to `dist/` |
| `npx tsc --noEmit` | Type-check without emitting build output |
| `npm start` | Run compiled production build (`node dist/index.js`) |
| `npm run contract:emit` | Compile `contract.prisma` → `contract.json` + `contract.d.ts` |
| `npm test` | Run Vitest suite once (`vitest run`) |
| `npm run test:watch` | Run Vitest in watch mode (`vitest`) |

Health check once running (`http://localhost:5000`):
```bash
curl http://localhost:5000/health
# { "status": "ok", "message": "Server is running smoothly" }
```

---

## 📡 API Endpoints Reference

All API routes are mounted under `/api`. Authenticated routes accept either the `access_token` HttpOnly cookie or an `Authorization: Bearer <token>` header.

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/auth/register/request` | Validate signup payload, store pending session in Redis, send email OTP | Public |
| `POST` | `/api/auth/register/verify` | Verify OTP, create user, issue access & refresh tokens | Public |
| `POST` | `/api/auth/login` | Authenticate with email/password and issue access & refresh tokens | Public |
| `POST` | `/api/auth/refresh` | Rotate refresh token (cookie or body) and issue new access token | Public |
| `POST` | `/api/auth/logout` | Revoke refresh token (cookie or body) and clear auth cookies | Public |
| `POST` | `/api/auth/logout-all` | Revoke all refresh tokens for the authenticated user | Authenticated |
| `POST` | `/api/auth/forgot-password/request` | Send password-reset OTP to registered email (Redis TTL) | Public |
| `POST` | `/api/auth/forgot-password/verify` | Verify password-reset OTP and create reset-auth session | Public |
| `POST` | `/api/auth/forgot-password/reset` | Set new password, revoke all active refresh tokens, send alert email | Public |

### 👤 Users & Addresses (`/api/users`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/users/me` | Get authenticated user profile & addresses | Authenticated |
| `PATCH` | `/api/users/me` | Update profile name / phone number | Authenticated |
| `PATCH` | `/api/users/me/image` | Upload/replace profile avatar (`multipart/form-data`, field `image`) | Authenticated |
| `DELETE` | `/api/users/me/image` | Delete profile avatar from Cloudinary & DB | Authenticated |
| `POST` | `/api/users/me/addresses` | Add address (auto-default for first address) | Authenticated |
| `PATCH` | `/api/users/me/addresses/:addressId` | Update address fields or default flag | Authenticated |
| `DELETE` | `/api/users/me/addresses/:addressId` | Delete address (promotes another address if default) | Authenticated |
| `POST` | `/api/users/me/change-password/verify` | Verify current password before password change | Authenticated |
| `POST` | `/api/users/me/change-password` | Update password and revoke existing sessions | Authenticated |
| `POST` | `/api/users/me/change-email/request` | Start dual-OTP email change flow | Authenticated |
| `POST` | `/api/users/me/change-email/verify-current` | Verify OTP sent to current email | Authenticated |
| `POST` | `/api/users/me/change-email/verify-new` | Verify OTP sent to new email and commit email change | Authenticated |
| `GET` | `/api/users` | List all users | Admin |
| `PATCH` | `/api/users/:id/role-status` | Update user `role` or `status` (`ACTIVE` / `SUSPENDED`) | Admin |

### 🏷️ Categories (`/api/categories`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/categories` | List categories (`page`, `limit`) | Public |
| `GET` | `/api/categories/:slug` | Fetch single category by slug | Public |
| `POST` | `/api/categories` | Create category (auto-generates unique slug) | Admin |
| `PATCH` | `/api/categories/:id` | Update category name & regenerated slug | Admin |
| `DELETE` | `/api/categories/:id` | Delete category | Admin |

### 👕 Products & Variants (`/api/products`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/products` | List `ACTIVE` products (`page`, `limit`, `categoryId`, `search`) with variants | Public |
| `GET` | `/api/products/:slug` | Fetch single `ACTIVE` product by slug with category & variants | Public |
| `GET` | `/api/products/admin` | List all products (`page`, `limit`, `categoryId`, `status`, `search`) | Admin |
| `GET` | `/api/products/admin/slug/:slug` | Fetch any product by slug regardless of status | Admin |
| `GET` | `/api/products/admin/:id` | Fetch any product by UUID with category & variants | Admin |
| `POST` | `/api/products` | Create product with up to 10 images (`images`) and initial variants | Admin |
| `PATCH` | `/api/products/:id` | Update product metadata, status, or category | Admin |
| `DELETE` | `/api/products/:id` | Delete product and its Cloudinary images | Admin |
| `POST` | `/api/products/:id/images` | Append product images (up to 10 total per product) | Admin |
| `DELETE` | `/api/products/:id/images/:imageId` | Delete a single product image from DB & Cloudinary | Admin |
| `POST` | `/api/products/:id/variants` | Add variant (auto-generated SKU, size, color, price, stock) | Admin |
| `PATCH` | `/api/products/:id/variants/:variantId` | Update variant size, color, price, or stock | Admin |
| `DELETE` | `/api/products/:id/variants/:variantId` | Delete product variant | Admin |

### 🛒 Cart (`/api/cart`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/cart` | Fetch active cart with variant/product details and `decimal.js` totals | Authenticated |
| `POST` | `/api/cart/items` | Add variant quantity to active cart (transactional stock check) | Authenticated |
| `PATCH` | `/api/cart/items/:itemId/decrease` | Decrement item quantity by 1 (removes item when quantity reaches 0) | Authenticated |
| `DELETE` | `/api/cart/items/:itemId` | Remove a specific item from active cart | Authenticated |
| `DELETE` | `/api/cart` | Clear all items from active cart | Authenticated |

### 📦 Orders (`/api/orders`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/orders/checkout` | Transactional checkout: lock stock, snapshot items/address, create `PENDING` order | Authenticated |
| `GET` | `/api/orders/my-orders` | List authenticated customer's orders (newest first) with items | Authenticated |
| `GET` | `/api/orders/:id` | Get order with items & payments (owner or `ADMIN`) | Authenticated |
| `PATCH` | `/api/orders/:id/cancel` | Cancel eligible order with `cancellationReason`, restock variants, fail pending payments | Authenticated |
| `GET` | `/api/orders` | List all orders (newest first) with items | Admin |
| `PATCH` | `/api/orders/:id/status` | Update status (`CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`); handles restock & COD settlement | Admin |

### 💳 Payments (`/api/payments`)
| Method | Endpoint | Description | Access | Status |
|---|---|---|---|---|
| `POST` | `/api/payments/initiate` | Lock order, reuse/create `PENDING` Stripe payment, create/validate Stripe Checkout Session | Authenticated | **WIP** *(session ID persistence & URL return pending)* |
| `GET` | `/api/payments/order/:orderId` | List payment attempts for an order (owner or `ADMIN`) | Authenticated | Implemented |
| `POST` | `/api/payments/webhook` | Payment provider webhook endpoint | Public | **Stub** *(returns `"Not implemented yet"`)* |

### ⚙️ Site Settings (`/api/settings`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/settings` | List all site settings | Public |
| `GET` | `/api/settings/:key` | Fetch a setting by unique key | Public |
| `PUT` | `/api/settings` | Upsert a key-value JSON setting | Admin |

---

## 🧪 Integration Testing (Vitest & Supertest)

Tests are configured in [`server/vitest.config.ts`](server/vitest.config.ts) with `fileParallelism: false` to prevent cross-file interference on shared database tables.

### Test Database Isolation & Cleanup
- **[`server/tests/setup.ts`](server/tests/setup.ts):** Reads `TEST_DATABASE_URL` from `server/.env.test` and refuses to boot unless the URL targets `localhost:5544/nizak_test`, preventing accidental runs against a development or production database.
- **[`server/tests/helpers/reset-db.ts`](server/tests/helpers/reset-db.ts):** Re-verifies `NODE_ENV === "test"` and `localhost:5544/nizak_test`, then clears all 12 tables in reverse foreign-key order inside a single transaction.
- **[`server/tests/helpers/fixtures.ts`](server/tests/helpers/fixtures.ts):** Provides reusable `Category`, `User`, and `Address` factory helpers.

### Current Test Suites
- **[`server/tests/health.test.ts`](server/tests/health.test.ts):** HTTP Supertest smoke test asserting `GET /health` returns `200` with `{ status: "ok", message: "Server is running smoothly" }`.
- **[`server/tests/payment.test.ts`](server/tests/payment.test.ts):** End-to-end service integration suite covering DB connectivity, category/customer/address/product creation, cart stock non-deduction, transactional checkout (`decimal.js` total verification + address snapshot), **concurrent payment initiation (`Promise.all`)** verifying only a single `PENDING` Stripe payment row is created under race conditions, and sequential idempotent re-initiation.

> **Test Note:** `tests/payment.test.ts` currently exercises `paymentService.initiatePayment` directly without mocking the Stripe SDK, so running `npm test` requires the isolated Postgres instance on `localhost:5544/nizak_test` and a valid `STRIPE_SECRET_KEY`.

---

## 🗺️ Implementation Status & Roadmap

### Completed
- Core Express 5 architecture, Zod request validation, Multer/Cloudinary upload pipeline, centralized `AppError` handling, and standardized `sendSuccess` responses.
- Full `auth` (OTP registration, JWT/refresh token rotation & reuse detection, password reset), `user` (profile, avatar, default-promoting address book, password & dual-OTP email changes, admin user management), `category`, `product` (multi-image gallery, variants, auto-slug & auto-SKU), `cart`, `order` (transactional checkout, row locking, stock restoration on cancel, COD settlement on delivery), and `setting` modules.
- Stripe client config, Checkout Session creation (with idempotency keys), retrieval, and session state/metadata/amount/currency validation.
- Isolated Vitest test harness with transactional DB reset and concurrency test coverage.

### Work in Progress / Remaining
- **Stripe Persistence & Response:** Persist `session.id` to `Payment.transactionId` after creating a Stripe Checkout Session and return the checkout URL (`session.url`) to callers; move `success_url` / `cancel_url` to environment variables.
- **Stripe Webhook Fulfillment:** Preserve raw request bytes (`express.raw`) on the webhook route, verify `Stripe-Signature` via `stripe.webhooks.constructEvent`, and handle `checkout.session.completed`, `payment_intent.payment_failed`, and `charge.refunded` atomically and idempotently.
- **Payment Provider Tests:** Update `tests/payment.test.ts` to cover session persistence, webhook signature verification, order confirmation, failure/retry, and mocked/controlled provider behavior.
- **Additional Hardening:** Wire `express-rate-limit` middleware (installed, not yet applied), set `emailVerified: true` during `registerVerify`, convert plain `Error` throws in `auth.service.ts` (`login`, `refreshToken`) to typed `AppError` (`401`/`403`), align `generateJWT` payload key (`role` vs `roler`), and generate a formal Prisma 8 migration for the post-baseline schema additions (`customer_order.cancellationReason` and `product_variant (productId, sku)` unique constraint).
- **Frontends & Future Providers:** Build `client/` and `admin/` apps; implement Paymob if needed for local EGP processing.

---

## 📜 Contributing & Guidelines

See [`AGENTS.md`](AGENTS.md) for backend conventions, including mandatory `npm run contract:emit` after schema edits and `npx tsc --noEmit` / `npm run build` verification.

## 📄 License

ISC (per [`server/package.json`](server/package.json)).
