# Bechedaw.com — Community Marketplace for Pre-Loved Goods

Bechedaw is a full-stack pre-owned marketplace platform for Bangladesh. Users can discover unique finds, save items to a wishlist, buy through Stripe Checkout, track orders, and leave verified reviews in their dashboards. Sellers can list items and manage sales, while admins moderate listings, categories, users, applications, payments, and reviews.

The repository contains a separate frontend and backend:

- `bechedaw-client/` — Next.js (App Router) frontend
- `bechedaw-server/` — Express + MongoDB REST API
- `documentation/` — project requirements, architecture, database, auth, API, and roadmap docs

## Live URL

- **Live Site Link:** https://bechedaw-client-liart.vercel.app
- **Live Server Site Link:** https://bechedaw-server-zeta.vercel.app
- **GitHub Repository (Client & Server):** https://github.com/pavelsolutions/Bechedaw

## Test Credentials

Use these seeded reviewer accounts on the live site:

| Role | Email | Password | Access |
| --- | --- | --- | --- |
| Admin | `admin.test@example.com` | `Bechedaw@2026` | Admin dashboard, moderation, users, listings, orders, payments, categories, applications, reviews, and analytics |
| Seller | `seller.test@example.com` | `Bechedaw@2026` | Approved seller dashboard, listings, sales, earnings, and seller analytics |
| Buyer / User | `buyer.test@example.com` | `Bechedaw@2026` | Buyer dashboard, wishlist, checkout, orders, reviews, and seller application |

> These accounts are intended for project review and testing only.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, Framer Motion |
| Auth | Better Auth (JWT plugin) with JWKS-verified backend tokens |
| Backend | Node.js, Express 5, TypeScript, Zod |
| Database | MongoDB (Mongoose models + native driver collections) |
| Payments | Stripe Checkout |
| AI | Google Gemini (Bechedaw Assistant) |
| UI libraries | Lucide icons, Base UI/shadcn primitives, toast system |

## Key Features

- Role-based authentication with distinct buyer, seller, and admin dashboards and post-login redirects.
- Dynamic marketplace storefront with search, filters, sorting, category pages, listing details, wishlist, and 6-per-page browse pagination.
- Animated homepage with Framer Motion sections, category covers, featured listings, and responsive floating navbar.
- Checkout with recipient details, Stripe payment flow, order lifecycle tracking, PDF payment receipts, and verified buyer reviews.
- Seller tools for creating, editing, and managing listings, tracking sales/purchases, and viewing earnings.
- Admin moderation for listings, categories, users, seller applications, payments, orders, and reviews.
- Backend-generated analytics across all three dashboards using MongoDB aggregation pipelines (`$match`, `$group`, `$project`, `$lookup`, `$unwind`, `$sort`, `$switch`).
- Order details pages with listing, seller, payment, delivery, timeline, review, and receipt information.
- Gemini-powered Bechedaw Assistant chat widget.
- Loading skeletons, route loading states, toast notifications, accessible confirm dialogs, and reduced-motion support.

## Project Structure

```text
bechedaw/
├── bechedaw-client/          # Next.js frontend
│   ├── src/app/              # App Router pages and API auth proxy
│   ├── src/components/       # Marketplace components, dashboard UI, navbar, toasts
│   ├── src/lib/              # Auth, API client, formatting, shared types
│   └── public/               # Static assets and hero image
├── bechedaw-server/          # Express API
│   └── src/
│       ├── config/           # Environment and database configuration
│       ├── middlewares/      # Auth, validation, rate limit, security, errors
│       ├── models/           # Mongoose schemas and indexes
│       └── modules/          # auth, user, listing, category, order, payment,
│                             # review, wishlist, seller-application, admin, ai, health
└── documentation/            # System, database, auth, API, requirements docs
```

## Full Project Functionality

### Storefront & Homepage
- Distinctive animated homepage with hero banner, trust marquee, featured listings shelf, fresh finds split panel, category covers, staggered journey steps, community benefits, impact counters, testimonials, and seller CTA.
- Framer Motion scroll reveals, staggered cards, animated counters, and floating hero elements, with `prefers-reduced-motion` support.
- Category covers use category images and fall back to the first listing image in that category when no category image is set.
- Marketplace browsing with search, category, condition, price range, location, sorting, and pagination.
- Listing detail pages show seller name, star rating, review count, and individual buyer reviews.
- Wishlist support for signed-in users.
- Gemini-powered Bechedaw Assistant chat widget.

### Authentication & Navigation
- Registration, login, and logout with Better Auth and JWT support.
- Role-based post-login redirects:
  - Admin → `/dashboard/admin`
  - Seller → `/dashboard/seller`
  - Buyer/User → `/dashboard/user`
- Styled announcement strip and floating pill navigation with active route highlighting, integrated search, notifications dropdown, account menu, and responsive mobile menu.
- Global toast notifications and reusable modal confirm dialogs replace native browser prompts/confirms.

### Checkout, Orders & Reviews
- Checkout captures recipient full name, phone number, and delivery address, prefilled from profile data when available.
- Stripe Checkout session creation and payment return confirmation.
- Order lifecycle:
  - `pending → confirmed` after successful payment
  - `confirmed → shipped` by the seller
  - `shipped → delivered` by the buyer
  - cancellation where allowed
- Delivered orders can be reviewed once by the buyer (1–5 star rating + comment).
- Reviews are publicly visible on listing pages (excluding removed reviews).
- Order details pages (`/dashboard/user/orders/[id]`, plus seller/admin variants) show listing details, seller info, payment summary, delivery details, and the order timeline, with Mark as Delivered and Leave a Review actions where allowed.
- Paid orders can download a generated PDF payment receipt from the order list or order details page.

### Dashboards
- **User dashboard**: Overview (total orders, total spent, wishlist count, recent orders, recent reviews, monthly order trend, order status), My orders (pay, cancel, mark delivered, leave review), Wishlist, My reviews, Profile, Become a seller.
- **Seller dashboard**: Overview (total listings, orders, revenue, listing status distribution, monthly revenue trend, monthly order trend, popular categories), My listings, Create listing, My sales, My purchases, Earnings, Reviews, Profile.
- **Admin dashboard**: Overview (platform-wide users, sellers, listings, orders, revenue, listing/order status distribution, monthly revenue and order trends, popular categories, seller performance table, pending seller application counts and approval trends), Users, Seller applications, Listings moderation (approve/reject pending listings), Categories (add/edit image and description), Orders, Payments, Reviews moderation, Reports, Profile.
- All dashboard statistics and charts are computed on the backend with MongoDB aggregation pipelines; no dashboard totals or trends are calculated on the frontend.

### Backend API Modules
- **Auth**: JWT verification against JWKS with role-based access control.
- **Users**: Profile management and wishlist endpoints.
- **Categories**: Public list/detail plus admin create, update, delete with `image` and `description`.
- **Listings**: Public browsing/filtering/sorting/pagination, seller CRUD, admin moderation; detail response enriches seller name, average rating, and review count.
- **Orders**: Recipient details, enriched order details (listing, seller, buyer, payment, review, status timeline), order status transitions, ownership checks, and PDF payment receipt download for paid orders.
- **Payments**: Stripe Checkout and payment confirmation; payment attempts use a partial unique index on string `attemptId` values to avoid checkout transaction conflicts.
- **Reviews**: Create for delivered orders (one per order), list own reviews, public listing reviews, admin moderation.
- **Seller Applications**: Submission and admin approval/rejection with notes.
- **Admin**: Overview metrics, user management (including bans), orders, payments, reviews, reports.
- **Analytics**: Aggregation-pipeline dashboard statistics at `GET /analytics/user`, `GET /analytics/seller`, and `GET /analytics/admin` using `$match`, `$group`, `$project`, `$lookup`, `$unwind`, `$sort`, and `$switch` for seller revenue/listing/order totals, monthly revenue and order trends, listing/order status distributions, popular categories, platform-wide admin metrics, per-seller performance, and seller application counts/approval trends.
- **AI**: Gemini chat endpoint for the assistant.
- **Health**: API/database health check.
- **Platform**: Helmet security headers, CORS, request IDs, centralized error handling, Zod validation, and a global API rate limit of **1000 requests per 15 minutes** per client.

## npm Packages Used

### Client (`bechedaw-client`)

| Package | Version | Purpose |
| --- | --- | --- |
| `next` | `16.5.2` | Next.js App Router frontend and auth proxy |
| `react` / `react-dom` | `19.3.1` | UI runtime |
| `typescript` | `^5` | Type checking |
| `tailwindcss` / `@tailwindcss/turbopack` | `4.3.3` | Styling |
| `framer-motion` | `^15.0.3` | Homepage and section animations |
| `recharts` | `^3.8.0` | Dashboard analytics charts |
| `lucide-react` | `^1.93.0` | Icons |
| `better-auth` | `^1.7.30` | Authentication and JWT plugin |
| `@better-auth/mongo-adapter` | `^1.7.30` | MongoDB adapter for Better Auth |
| `mongodb` | `^7.10.1` | MongoDB driver for auth |
| `@base-ui/react` | `^1.9.0` | Accessible UI primitives |
| `@shadcn/react`, `shadcn` | `^0.3.1`, `^4.24.1` | UI component tooling/primitives |
| `class-variance-authority`, `cn` | `^0.7.1`, `^0.5.2` | Component class utilities |
| `cmdk` | `^1.1.1` | Command menu primitive |
| `date-fns` | `^4.4.0` | Date utilities |
| `embla-carousel-react` | `^8.6.0` | Carousel primitive |
| `input-otp` | `^1.5.0` | OTP input primitive |
| `react-day-picker` | `^10.0.3` | Calendar primitive |
| `react-resizable-panels` | `^4.27.5` | Resizable layout primitive |
| `shiki` | `^4.6.1` | Syntax highlighting |
| `tw-animate-css` | `^1.5.0` | Tailwind animation utilities |
| `eslint`, `eslint-config-next` | `^10`, `16.5.2` | Linting |
| `babel-plugin-react-compiler` | `1.0.0` | React compiler support |
| `@types/node`, `@types/react`, `@types/react-dom` | `^20`, `^19`, `^19` | TypeScript types |

### Server (`bechedaw-server`)

| Package | Version | Purpose |
| --- | --- | --- |
| `express` | `^5.3.0` | REST API server |
| `mongoose` | `^9.13.6` | MongoDB models, native collection access, and aggregation pipelines |
| `zod` | `^4.6.7` | Request validation |
| `jose` | `^6.3.1` | JWKS JWT verification |
| `cors` | `^2.8.6` | Origin-restricted CORS |
| `helmet` | `^9.0.0` | Security headers |
| `express-rate-limit` | `^8.7.6` | Global API rate limiting |
| `dotenv` | `^18.0.10` | Environment configuration |
| `stripe` | `^23.4.0` | Stripe Checkout and payment confirmation |
| `typescript` | `^5.8.3` | TypeScript compilation |
| `tsx` | `^4.23.16` | Development watch runner |
| `@types/cors`, `@types/express`, `@types/node` | `^2.8.19`, `^5.0.6`, `^26.6.12` | TypeScript types |

## Local Development

### Prerequisites
- Node.js 20+
- MongoDB Atlas or local MongoDB
- Stripe account (for payments)
- Gemini API key (for the assistant)
- Better Auth / JWKS configuration

### 1. Start the backend
```bash
cd bechedaw-server
cp .env.example .env
npm install
npm run dev
```
API runs at `http://localhost:5000`.

### 2. Start the frontend
```bash
cd bechedaw-client
cp .env.example .env
npm install
npm run dev
```
Client runs at `http://localhost:3000`.

On Windows PowerShell, use `npm.cmd` / `npx.cmd` if script execution is restricted.

## Environment Variables

### Server (`.env`)
- `MONGODB_URI`
- `CLIENT_URL`
- `JWKS_URL`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `GEMINI_API_KEY`

### Client (`.env`)
Create from `.env.example` and provide real MongoDB and Better Auth values. Never expose secrets through `NEXT_PUBLIC_*`.

## Scripts

### Client (`bechedaw-client`)
- `npm run dev` — development server
- `npm run build` — production build
- `npm run start` — production server
- `npm run lint` — lint

### Server (`bechedaw-server`)
- `npm run dev` — development server with watch mode
- `npm run type-check` — strict TypeScript validation
- `npm run build` — compile to `dist`
- `npm run start` — run compiled server

## Documentation

Detailed design and requirements are in `documentation/`:

- `SYSTEM_ARCHITECTURE.md`
- `DATABASE_DESIGN.md`
- `AUTHENTICATION_DESIGN.md`
- `API_DOCUMENTATION.md`
- `PROJECT_REQUIREMENTS.md`
- `DEVELOPMENT_ROADMAP.md`

## Security Notes
- Never commit real production credentials or `.env` files; the credentials listed above are seeded test accounts for project review only.
- Backend verifies Better Auth JWTs through the configured JWKS endpoint.
- Role-based authorization protects seller and admin operations.
- Helmet, CORS, request IDs, validation, and rate limiting are applied globally.
