# MAISON DE CAKE — Artisanal French Patisserie E-Commerce Platform

A production-oriented, full-stack bilingual (Vietnamese / English) e-commerce platform for **MAISON DE CAKE**, built from scratch with Next.js App Router, React, TypeScript, Tailwind CSS, PostgreSQL, Prisma ORM, Auth.js, Framer Motion, GSAP, Zustand, next-intl, next-themes, Nodemailer/Resend, Vitest, and Playwright.

---

## Key Capabilities

- **Boutique Art Direction & Dual Theme**: Light Mode (`#FAF7F2` Ivory Cream / `#34241F` Deep Espresso / `#C98792` Dusty Rose / `#A8B89C` Pistachio) and purpose-crafted Dark Mode (`#171210` Dark Cocoa / `#241C18` Surface / `#F5EADF` Text / `#D7A09B` Soft Rose Gold) with View Transition API circular reveal and graceful fallback.
- **Full Bilingual Support (VI / EN)**: Structured translation dictionaries (`messages/vi.json`, `messages/en.json`), database-level bilingual product/category translations, clean `next-intl` routing (`/` for VI, `/en` for EN), hreflang/canonical metadata, and VND pricing across both languages.
- **15 Unique Seeded Cakes**: Distinct high-resolution photography (main + secondary angle/detail views), bilingual descriptions, sponge/cream/allergen/storage notes, multi-size variants, and demo baseline prices editable in Admin Dashboard.
- **Interactive Cake Studio (`/studio`)**: Deterministic HTML5 Canvas 2D visualizer (Top View + 3/4 Perspective View + cutaway flavor swatch), shape/diameter/tier/sponge/filling/cream/color/border/topping/fruit/flower/candle controls, live hand-piped inscription preview, real reference image upload, pastry structural compatibility rules, chef quote workflow, and saved designs persisted in PostgreSQL.
- **Real Authentication & Server-Side RBAC**: Auth.js Credentials with bcryptjs (12 rounds), single-use expiring email verification & password reset tokens, session revocation via `sessionVersion`, and strict server-enforced roles (`CUSTOMER`, `STAFF`, `ADMIN`).
- **Bakery Production Capacity & Chilled Delivery Engine**: `Asia/Ho_Chi_Minh` timezone lead-time checks, atomic PostgreSQL capacity reservation per day and per time slot, rush-order surcharges, district-based delivery zones, unsupported-zone enforcement, and multi-tier chilled car surcharges.
- **Shopping Cart, Checkout & Payments**: Persistent guest + authenticated carts with deterministic login merge, authoritative server-side integer VND pricing, voucher validation, idempotent order creation, COD, manual bank transfer (Admin verification), HMAC-SHA256 verified Sandbox Webhook adapter, and VNPay/MoMo adapter scaffolding.
- **Order State Machine & Email Outbox**: Validated transitions (`PENDING_CONFIRMATION → CONFIRMED → IN_PRODUCTION → READY_FOR_PICKUP / OUT_FOR_DELIVERY → DELIVERED → COMPLETED | CANCELLED`), 11 responsive HTML bilingual email templates, persistent `EmailOutbox` with deduplication & retry backoff so email failures never block order creation.
- **Admin Dashboard (`/admin`) & Kitchen Dashboard (`/admin/kitchen`)**: Live database analytics, confirmed revenue chart, daily capacity bar, order management + CSV export + printable order/kitchen slips, pastry kitchen production queue, product CRUD, production calendar, delivery zones, voucher manager, quote pricing, review moderation, email retry console, store settings, inquiries, and audit logs.

---

## Local Setup on Windows

### Prerequisites
- **Node.js 22+** and **pnpm 10+** (`corepack enable` or `npm i -g pnpm`)
- **PostgreSQL 16/18** (via Docker Desktop `docker compose up -d` OR local Windows PostgreSQL installation)

### 1. Install Dependencies
```powershell
cd D:\webBanhkem
pnpm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your local values (never commit `.env`):
```powershell
Copy-Item .env.example .env
```

### 3. Start PostgreSQL & Local Email Capture

#### Option A — Using Docker Compose (Recommended when Docker Desktop is running)
```powershell
docker compose up -d
```
- PostgreSQL runs on `127.0.0.1:5432` (`maison_user` / `maison_dev_password` / `maison_de_cake`)
- Mailpit SMTP runs on `127.0.0.1:1025` with Web UI at `http://localhost:8025`

#### Option B — Local Windows PostgreSQL + Built-in Dev SMTP Sink (No Docker required)
If Docker Desktop is not running, you can initialize a self-contained PostgreSQL cluster and run the built-in SMTP capture script:
```powershell
# Start local PostgreSQL cluster (adjust path/port if needed)
& "C:\Program Files\PostgreSQL\18\bin\postgres.exe" -D "D:\webBanhkem\.pgdata"

# In a second terminal, start local SMTP capture (writes emails to .dev-mail/)
pnpm run email:dev-smtp
```

### 4. Apply Migrations & Seed the 15 Unique Cakes
```powershell
pnpm exec prisma migrate deploy
pnpm run db:seed
```

### 5. Create an Admin & Staff Account Safely
Customers can never self-register as `ADMIN` or `STAFF`. Provision privileged accounts exclusively via the CLI:
```powershell
pnpm run admin:create -- --role ADMIN --email admin@maisondecake.vn --name "Atelier Owner" --password "ChooseAStrongPassword123!"
pnpm run admin:create -- --role STAFF --email chef@maisondecake.vn --name "Head Pastry Chef" --password "ChooseAStaffPassword123!"
```

### 6. Run the Development or Production Server
```powershell
# Development
pnpm run dev

# Production build & start
pnpm run build
pnpm run start
```

---

## Email Configuration Guide

Set `EMAIL_PROVIDER` in `.env`:
- **Local Testing (SMTP)**:
  - With Docker Mailpit: `EMAIL_PROVIDER="smtp"`, `SMTP_HOST="127.0.0.1"`, `SMTP_PORT="1025"`.
  - Without Docker: run `pnpm run email:dev-smtp` and set `SMTP_PORT="2525"`. Captured emails are saved to `.dev-mail/*.json`.
- **Production SMTP**: Set `EMAIL_PROVIDER="smtp"`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE="true"`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`.
- **Resend**: Set `EMAIL_PROVIDER="resend"`, `RESEND_API_KEY="re_..."`, `EMAIL_FROM="MAISON DE CAKE <orders@yourdomain.com>"`.
- **Outbox Worker**: Failed or delayed deliveries are stored in `EmailOutbox` and can be retried from `/admin/operations` → **Email Outbox** or by scheduling `pnpm run email:worker`.

---

## Payment Gateway Configuration Guide

- **COD & Manual Bank Transfer**: Active out-of-the-box. Manual bank transfers stay `PENDING` until an `ADMIN` verifies receipt in `/admin/orders`.
- **Sandbox Webhook Adapter**: Active when `PAYMENT_SANDBOX_ENABLED="true"`. Signs payloads with `PAYMENT_WEBHOOK_SECRET` (HMAC-SHA256) and routes them through `/api/payments/webhook` with signature verification, exact integer VND amount matching, and `PaymentEvent.providerEventId` idempotency.
- **VNPay / MoMo**: Configure `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_PAYMENT_URL` (or `MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY`) in `.env`. Disable `PAYMENT_SANDBOX_ENABLED="false"` in production.

---

## Running Tests

```powershell
# Typecheck & Lint
pnpm run typecheck
pnpm run lint

# Unit & PostgreSQL Integration Tests (Vitest)
pnpm test

# Full End-to-End & Responsive Verification (Playwright — requires running server & dev SMTP)
pnpm run test:e2e
```

---

## Production Deployment Checklist

1. Provision managed PostgreSQL (e.g., Neon, Supabase, RDS, or self-hosted Postgres 16+) with TLS enabled and `TZ=Asia/Ho_Chi_Minh`.
2. Generate a cryptographically random 32+ byte `AUTH_SECRET` and `PAYMENT_WEBHOOK_SECRET`.
3. Configure production `EMAIL_PROVIDER` (`resend` or authenticated TLS SMTP) and verify SPF/DKIM/DMARC records.
4. Configure Cloudinary (`STORAGE_PROVIDER="cloudinary"`) or S3-compatible object storage for persistent uploaded images across stateless deployments.
5. Set `PAYMENT_SANDBOX_ENABLED="false"`, verify real VNPay/MoMo merchant credentials, and review all 15 seeded demo prices & allergen specs inside `/admin/products` before opening live sales.
6. Run `pnpm exec prisma migrate deploy`, `pnpm run build`, and provision your real owner account via `pnpm run admin:create`.

---

## Known Environment & Demo Limitations

- **Demo Catalog Prices & Specs**: The 15 cake prices (`350.000đ` – `850.000đ`) and ingredient/allergen details are seeded demonstration values and must be verified by the bakery owner prior to commercial launch.
- **External Payment Credentials**: Without live VNPay/MoMo merchant keys configured in `.env`, online gateway payments run through the HMAC-verified Sandbox adapter alongside full COD and Admin-verified Bank Transfer flows.
- **Image Attribution**: Seven flagship cakes and three editorial brand photographs were generated specifically for MAISON DE CAKE; eight catalog cakes use verified CC0 / CC-BY open-licensed patisserie photographs documented in `public/images/CREDITS.md`.
- **Local Storage**: When `STORAGE_PROVIDER="local"`, uploaded reference and product images are stored in `public/uploads/` and served via `/api/uploads/[filename]`; switch to Cloudinary or S3 for multi-instance cloud hosting.
