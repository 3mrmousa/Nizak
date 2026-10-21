# Agent Guidelines for Nizak

## Backend (`server/`) Directives

Whenever working inside the `server/` directory on backend tasks, **always thoroughly inspect and analyze all related content and context before designing, writing, or modifying any code.** Never make assumptions or write isolated code without understanding the existing project foundation.

### 1. Mandatory Context Analysis Checklist

Before making changes in `server/`, analyze:
- **Data Models & Database Contracts**:
  - Always review [`src/prisma/contract.prisma`](server/src/prisma/contract.prisma) and [`clothing_ecommerce_erd.puml`](clothing_ecommerce_erd.puml) to understand current entities, attributes, relations, and data types (e.g., `Uuid`, `Numeric`, enums, timestamps).
  - Note that this project uses **Prisma 8** (`@prisma/orm-postgres`). Whenever models change, always run `npm run contract:emit` to sync `contract.json` and `contract.d.ts`.
- **Dependencies & Architecture**:
  - Inspect [`package.json`](server/package.json) to know existing libraries (e.g., Express 5, Zod, Better Auth / auth packages, Redis, Cloudinary, etc.) before introducing new patterns or packages.
  - Review [`tsconfig.json`](server/tsconfig.json) to respect compiler settings (`rootDir`, `moduleResolution`, strict flags).
- **Environment & Configuration**:
  - Check [`.env.example`](server/.env.example) and [`.env`](server/.env) to understand available environment variables and configuration requirements.
- **Existing Code Patterns**:
  - Review existing routes, controllers, services, middleware, and utility files in `src/` to maintain consistent architectural structure, naming conventions, and error handling patterns.

### 2. Decision-Making & Quality Standards

- **Holistic Choices**: Base design and architectural decisions on how they integrate with the entire backend system, database contracts, and frontend consumers (`client/` and `admin/`).
- **Type Safety**: Strictly adhere to TypeScript best practices. Ensure all types align with Prisma emitted contract types and request/response schemas.
- **Validation & Security**: Validate all incoming requests (using schemas such as Zod), sanitize input, handle CORS, rate-limiting, and error boundaries consistently.
- **Verification**: Always run `npm run build` or `npx tsc --noEmit` after making backend changes to verify that the project compiles cleanly with zero type errors.
