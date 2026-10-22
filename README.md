# 🛍️ Nizak — Modern E-Commerce Platform

A production-grade, full-stack clothing e-commerce platform architected for high performance, type safety, and scalability. Built with **TypeScript**, **Express 5**, **Prisma 8 (Contract-Based PostgreSQL ORM)**, and **Redis**.

---

## 🌟 Key Highlights

- **Bleeding-Edge Tech Stack**: Built with Express 5 and the next-generation **Prisma 8** (`@prisma/orm-postgres`) with contract-driven database modeling.
- **Strict End-to-End Type Safety**: Shared contracts and Zod schemas powering validation across controllers, services, and API responses.
- **Robust Authentication & Security**: JWT access/refresh token rotation, Redis-backed OTP email verification, rate limiting, Helmet HTTP headers, and role-based access control (`CUSTOMER`, `ADMIN`).
- **Comprehensive Address Management**: Address book with automatic default address promotion, dynamic switching, and deletion failovers.
- **Product & Inventory Engine**: Category taxonomy and product variants (size, color, stock tracking, and SKU management).
- **Cart & Order Lifecycle**: Persistent cart system, stock decrement checks, order state machine, and multi-provider payment integration (Stripe, Paymob, Cash on Delivery).
- **Media Pipeline**: Cloudinary streaming upload service for optimized profile pictures and product imagery.

---

## 🏗️ Architecture & Monorepo Structure

```
Nizak/
├── client/                     # Customer-facing storefront (Frontend)
├── admin/                      # Administration dashboard (Frontend)
├── helpers/                    # Documentation & development guides
│   └── FILE_HANDLING_GUIDE.md  # Best practices for Cloudinary file uploads
├── clothing_ecommerce_erd.puml # PlantUML database Entity-Relationship diagram
├── AGENTS.md                   # AI & developer guidelines for backend architecture
└── server/                     # Backend API service
    ├── src/
    │   ├── config/             # Redis and Cloudinary clients
    │   ├── middlewares/        # Auth, role check, validation, multer, error handlers
    │   ├── modules/            # Domain-driven feature modules
    │   │   ├── auth/           # Login, registration, password reset, refresh tokens
    │   │   ├── user/           # Profiles, address book, security settings
    │   │   ├── product/        # Catalog, variants, search & filtering
    │   │   ├── category/       # Category hierarchy
    │   │   ├── cart/           # User cart and cart items
    │   │   ├── order/          # Checkout, order items snapshot, tracking
    │   │   ├── payment/        # Payment records and gateway transactions
    │   │   └── setting/        # Site configuration & admin key-value store
    │   ├── prisma/             # Contract schema, emitted types, and DB client
    │   │   ├── contract.prisma # Prisma 8 contract model definition
    │   │   ├── contract.d.ts   # Generated TypeScript types
    │   │   ├── contract.json   # Emitted contract metadata
    │   │   └── db.ts           # Postgres ORM runtime instance
    │   └── utils/              # Errors, JWT, mailers, OTP, password hashing
    └── package.json
```

---

## 🧰 Tech Stack

| Domain | Technology |
|---|---|
| **Runtime & Language** | [Node.js](https://nodejs.org/) (ES Modules), [TypeScript 7](https://www.typescriptlang.org/) |
| **Web Framework** | [Express 5](https://expressjs.com/) |
| **Database & ORM** | [PostgreSQL](https://www.postgresql.org/), [Prisma 8](https://www.prisma.io/) (`@prisma/orm-postgres`) |
| **Caching & In-Memory Store** | [Redis](https://redis.io/) (`ioredis`) for OTP sessions & token caching |
| **Validation** | [Zod 4](https://zod.dev/) |
| **File Storage** | [Cloudinary](https://cloudinary.com/) (direct stream via `streamifier` & `multer`) |
| **Email Service** | [Nodemailer](https://nodemailer.com/) |
| **Security & Auth** | `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `cookie-parser`, `express-rate-limit` |

---

## 🗄️ Database Schema & Entities

The platform uses a relational PostgreSQL schema defined in [`server/src/prisma/contract.prisma`](server/src/prisma/contract.prisma).

For a visual representation of all tables and relationships, inspect [`clothing_ecommerce_erd.puml`](clothing_ecommerce_erd.puml).

### Core Entities

- **`User`**: Core account entity with profile information, role (`CUSTOMER` / `ADMIN`), status (`ACTIVE` / `SUSPENDED`), and JSON avatar metadata (`secure_url`, `public_id`).
- **`Address`**: Delivery addresses with coordinate support and single-active `isDefault` enforcement per user.
- **`RefreshToken`**: Secure hashed refresh tokens with expiration tracking.
- **`Category`**: Catalog grouping with unique slugs.
- **`Product` & `ProductVariant`**: Products linked to categories with multi-image Cloudinary gallery array (`images: Json[]`); variants define SKU (with auto-generation), size, color, numeric price, and real-time stock levels.
- **`Cart` & `CartItem`**: Persistent customer carts (`ACTIVE`, `CONVERTED`, `ABANDONED`).
- **`CustomerOrder` & `OrderItem`**: Immutable orders snapshotting historical shipping addresses and item pricing at purchase time.
- **`Payment`**: Payment audit records with gateway transaction IDs and provider statuses.
- **`SiteSetting`**: Key-value JSON store for storewide configurations.

---

## 🚀 Getting Started

### 1. Prerequisites

Ensure you have the following installed locally or accessible via cloud:
- **Node.js** >= 20.x
- **PostgreSQL** >= 15.x
- **Redis** >= 6.x
- A free **Cloudinary** account (for media storage)

---

### 2. Installation

Clone the repository and install server dependencies:

```bash
git clone https://github.com/your-username/Nizak.git
cd Nizak/server
npm install
```

---

### 3. Environment Configuration

Copy the example environment file inside `server/`:

```bash
cp .env.example .env
```

Configure your environment variables in `.env`:

```env
PORT=5000
NODE_ENV=development

# Database (PostgreSQL)
DATABASE_URL=postgresql://postgres:password@localhost:5432/Nizak?schema=public

# In-Memory Cache (Redis)
REDIS_URL=redis://localhost:6379

# Authentication
JWT_SECRET=your_super_secret_jwt_key_here

# Frontend URLs (for CORS)
CLIENT_URL=http://localhost:3000
ADMIN_URL=http://localhost:3001

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# SMTP Email (Nodemailer)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_specific_password
```

---

### 4. Prisma 8 Database Contract Workflow

Nizak uses **Prisma 8**'s contract toolchain (`@prisma/orm-postgres`). Whenever models change in `contract.prisma`, generate the contracts:

```bash
npm run contract:emit
```

This compiles [`contract.prisma`](server/src/prisma/contract.prisma) into [`contract.json`](server/src/prisma/contract.json) and type definitions in [`contract.d.ts`](server/src/prisma/contract.d.ts).

---

### 5. Running the Application

#### Development Mode (with hot-reload):
```bash
npm run dev
```

The server will start at `http://localhost:5000`.

#### Health Check:
```bash
curl http://localhost:5000/health
# Response: { "status": "ok", "message": "Server is running smoothly" }
```

#### Production Build:
```bash
npm run build
npm start
```

---

## 📡 API Endpoints Overview

All routes are mounted under the `/api` prefix.

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new customer account | Public |
| `POST` | `/api/auth/login` | Authenticate and obtain JWT cookies/tokens | Public |
| `POST` | `/api/auth/refresh` | Rotate access token via refresh token | Public |
| `POST` | `/api/auth/logout` | Revoke token and clear cookies | Authenticated |
| `POST` | `/api/auth/forgot-password` | Request password reset code via email | Public |
| `POST` | `/api/auth/reset-password` | Reset password using verified OTP | Public |

### 👤 User & Address Book (`/api/users`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/users/me` | Fetch authenticated user profile | Authenticated |
| `PATCH` | `/api/users/me` | Update personal profile details | Authenticated |
| `PATCH` | `/api/users/me/image` | Upload and replace profile avatar | Authenticated |
| `DELETE`| `/api/users/me/image` | Remove profile avatar from Cloudinary & DB | Authenticated |
| `POST` | `/api/users/me/addresses` | Add a new address (auto-default logic) | Authenticated |
| `PATCH` | `/api/users/me/addresses/:addressId` | Update address details / default status | Authenticated |
| `DELETE`| `/api/users/me/addresses/:addressId` | Delete address (promotes next default if active) | Authenticated |
| `POST` | `/api/users/me/change-password` | Update account password | Authenticated |
| `POST` | `/api/users/me/change-email/request`| Initiate email change dual-OTP process | Authenticated |
| `GET` | `/api/users` | List all users | Admin |
| `PATCH` | `/api/users/:id/role-status` | Update user role or status (Active/Suspended) | Admin |

### 👕 Products & Catalog (`/api/products`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/products` | Query active products with pagination, category filter & search | Public |
| `GET` | `/api/products/admin` | Query all products with status filter, pagination & search | Admin |
| `GET` | `/api/products/admin/:id` | Fetch full single product details by ID | Admin |
| `GET` | `/api/products/:slug` | Fetch single product by slug with category and variants | Public |
| `POST` | `/api/products` | Create product with images (up to 10) and initial variants | Admin |
| `PATCH` | `/api/products/:id` | Update product details and optionally append images | Admin |
| `DELETE`| `/api/products/:id` | Remove product and all Cloudinary assets | Admin |
| `DELETE`| `/api/products/:id/images/:imageId` | Remove single image from Cloudinary & product | Admin |
| `POST` | `/api/products/:id/variants` | Add new variant to existing product (auto/custom SKU) | Admin |
| `PATCH` | `/api/products/:id/variants/:variantId` | Update specific variant (price, stock, size, color, SKU) | Admin |
| `DELETE`| `/api/products/:id/variants/:variantId` | Remove specific variant | Admin |

### 🏷️ Categories (`/api/categories`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/categories` | Query all categories with pagination & search | Public |
| `GET` | `/api/categories/:slug` | Fetch single category by slug | Public |
| `POST` | `/api/categories` | Create new category | Admin |
| `PATCH` | `/api/categories/:id` | Update category name / slug | Admin |
| `DELETE`| `/api/categories/:id` | Remove category | Admin |

### 🛒 Cart (`/api/cart`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/cart` | Get active user cart with populated variant details | Authenticated |
| `POST` | `/api/cart/items` | Add item/variant to cart with inventory check | Authenticated |
| `PATCH` | `/api/cart/items/:itemId` | Update cart item quantity | Authenticated |
| `DELETE`| `/api/cart/items/:itemId` | Remove item from cart | Authenticated |
| `DELETE`| `/api/cart` | Empty all items from active cart | Authenticated |

### 📦 Orders & Payments (`/api/orders`, `/api/payments`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/orders/checkout` | Convert active cart to confirmed order | Authenticated |
| `GET` | `/api/orders/my-orders` | List logged-in user order history | Authenticated |
| `GET` | `/api/orders/:orderId` | Retrieve order breakdown and items | Authenticated |
| `PATCH` | `/api/orders/:orderId/status` | Update order fulfillment status | Admin |
| `POST` | `/api/payments` | Record payment transaction | Authenticated |

### ⚙️ Site Settings (`/api/settings`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/settings` | Retrieve all site settings | Public |
| `GET` | `/api/settings/:key` | Retrieve specific site setting by key | Public |
| `PUT` | `/api/settings` | Upsert store setting key-value pair | Admin |

---

## 📜 Coding Conventions & Guidelines

When contributing or extending backend services, please refer to [`AGENTS.md`](AGENTS.md) for mandatory guidelines:
- **Contract Verification**: Always run `npm run contract:emit` after altering `contract.prisma`.
- **Compile Verification**: Always run `npm run build` or `npx tsc --noEmit` before committing code to ensure zero TypeScript errors.
- **Cloudinary Assets**: Follow the image patterns documented in [`helpers/FILE_HANDLING_GUIDE.md`](helpers/FILE_HANDLING_GUIDE.md).

---

## 📄 License

This project is licensed under the [ISC License](LICENSE).
