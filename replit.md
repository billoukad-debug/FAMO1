# Ocean Ops — Antwerp Seafood Wholesale Platform

## Overview

Internal B2B operations tool for FAMO Seafood (Antwerp wholesaler). Solo-operator tool
for Mohsen: order entry, customer & catalog management, deliveries, invoicing, and a
public tracking link for buyers. Multilingual UI (Dutch / French / English).

## Stack

- **Monorepo**: pnpm workspaces, TypeScript 5.9
- **Frontend**: React 19 + Vite + Tailwind v4 + wouter + react-i18next (artifact: `ocean-ops`)
- **Backend**: Express 5 (artifact: `api-server`, mounted at `/api`)
- **Database**: PostgreSQL + Drizzle ORM (`lib/db`)
- **API contract**: OpenAPI in `lib/api-spec`, codegen → Orval (React Query hooks + Zod)
- **i18n**: react-i18next, locale files in `artifacts/ocean-ops/src/i18n/locales/{nl,fr,en}.json`,
  URL prefix `/nl`, `/fr`, `/en` (default redirect → `/nl`)

## Auth

Stateless session stored in `sessionStorage` under key `famo_auth`.
- Username: `mohsen` (case-insensitive)
- Password: `Jezusstraat33` (case-insensitive)
- Route: `POST /api/auth/login`
- Protected: all `/:lang/*` routes; public: `/t/:token` (tracking page)

## Schema

Defined in `lib/db/src/schema/`:

- `users` — staff (attribution only)
- `customers`, `addresses`, `customer_contacts`
- `products` — multilingual names (nl/fr/en), latin name, FAO area, certifications
- `customer_prices` — per-customer price overrides (productId + customerId unique)
- `orders`, `order_items`, `order_status_history` — full lifecycle
  (confirmed → preparing → packed → out_for_delivery → delivered → invoiced; cancelled)
- `delivery_runs` — route/zone, driver, vehicle, window, issue flag
- `invoices`, `invoice_items` — Belgian VAT-ready, EUR

## Conventions

- **Catch-weight**: order lines store `ordered_quantity` and `actual_weight_kg`.
  Totals use quantity directly (user enters kg).
- **Order numbers**: `ORD-YYYY-NNNN` (server-generated sequential per year)
- **Invoice numbers**: `INV-YYYY-NNNN` (server-generated sequential per year)
- **Tracking**: each order has a `tracking_token` (UUID) for public `/t/:token` page.
- **Customer pricing**: `customer_prices` table overrides catalog price per product.
- **Currency**: EUR. Default VAT 6% (food).
- **No cutoff logic**: delivery date chosen freely by operator.

## Routes (frontend)

- `/:lang` — dashboard
- `/:lang/customers`, `/new`, `/:id`, `/:id/edit`
- `/:lang/products`, `/new`, `/:id`, `/:id/edit`
- `/:lang/orders`, `/new`, `/:id` (status changes, tracking link, generate invoice)
- `/:lang/deliveries` — orders by delivery date, quick mark-delivered
- `/:lang/invoices`, `/:id` (print/PDF, mark sent/paid)
- `/t/:token` — **public** tracking page (no auth, FAMO Seafood branded)

## API routes

- `POST /api/auth/login`
- `GET/POST /api/customers`, `GET/PUT/DELETE /api/customers/:id`
- `GET/POST /api/customers/:id/addresses`, `PUT/DELETE /api/addresses/:id`
- `GET/POST /api/customers/:id/contacts`, `PUT/DELETE /api/contacts/:id`
- `GET/PUT /api/customers/:id/prices`
- `GET/POST /api/products`, `GET/PUT/DELETE /api/products/:id`
- `GET/POST /api/orders`, `GET/DELETE /api/orders/:id`, `PUT /api/orders/:id/status`
- `GET/POST /api/invoices`, `GET /api/invoices/:id`, `PUT /api/invoices/:id/status`
- `GET /api/tracking/:token` (public)

## Phase status

- [x] **Phase 1** — scaffold, DB, i18n, layout, nav, language switcher, seed data
- [x] **Phase 2** — customer CRUD, product CRUD, searchable lists, detail views
- [x] **Phase 3** — order creation (form + list + detail), status progression, tracking link
- [x] **Phase 4** — deliveries dashboard (by date, mark delivered), public tracking page
- [x] **Phase 5** — invoice generation from delivered orders, print/PDF, mark sent/paid
- [ ] **Phase 6** — polish: customer order history, customer-specific price UI, validation

## Key commands

- `pnpm run typecheck` — full typecheck (must be clean before commits)
- `pnpm --filter @workspace/db run push` — apply Drizzle schema to dev DB
- `pnpm --filter @workspace/scripts run seed` — reset & seed sample wholesaler data
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks/Zod from OpenAPI

See the `pnpm-workspace` skill for monorepo conventions.
