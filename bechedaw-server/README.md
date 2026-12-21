# Bechedaw.com Server

Express and MongoDB API for the Bechedaw pre-owned community marketplace. Written in TypeScript with Zod validation, JWT authentication via JWKS, Stripe payments, and Gemini AI.

## Live URL & Test Credentials

- **Live Server Site Link:** https://bechedaw-server-zeta.vercel.app
- **Live Site Link:** https://bechedaw-client-liart.vercel.app
- **GitHub Repository (Client & Server):** https://github.com/pavelsolutions/Bechedaw

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin.test@example.com` | `Bechedaw@2026` |
| Seller | `seller.test@example.com` | `Bechedaw@2026` |
| Buyer / User | `buyer.test@example.com` | `Bechedaw@2026` |

## Features

### Authentication & users
- JWT verification against a JWKS endpoint (`jose`) with role-based access control for users, sellers, and admins.
- Profile retrieval and updates via `/users/me`.
- Wishlist endpoints for signed-in users.

### Marketplace
- Category management: public category listing/detail plus admin create, update, and delete with `image` and `description` fields.
- Listings: public browsing with search, category, condition, price range, location, sorting (price, newest, popularity), and pagination.
- Listing detail responses include seller name, average rating, and review count.
- Seller listing CRUD; new/updated listings enter admin moderation (`pending`).
- Admin moderation: approve or reject pending listings.

### Orders, payments & reviews
- Orders persist `recipientName`, `recipientPhone`, and `shippingAddress`.
- Order status flow includes `pending → confirmed` (after payment), `confirmed → shipped` (seller), `shipped → delivered` (buyer), and cancellation where allowed.
- `GET /orders/:id` returns enriched order details (listing, seller, buyer, payment summary, review, and status history) for the buyer, seller, or an admin.
- `GET /orders/:id/receipt` returns a downloadable PDF payment receipt for paid orders after the same ownership check.
- Stripe Checkout session creation and payment return/confirmation handling.
- Payment attempt tracking uses a partial unique index (`paymentAttempts.attemptId` when it is a string) to avoid duplicate-key failures on checkout transactions.
- Buyer reviews: create a review for a delivered order (one review per order, rating 1–5 with comment), list personal reviews, and public listing reviews (`GET /reviews/listing/:id`) excluding removed reviews.
- Admin review moderation (list and remove).

### Seller applications & admin
- Seller application submission, admin approval/rejection with review notes.
- Admin overview, users management (including ban/unban), orders, payments, reviews, and reports endpoints.

### Analytics (MongoDB aggregation pipelines)
- Role-protected analytics endpoints:
  - `GET /analytics/user` (authenticated buyer) - total orders, total spent, wishlist count, review stats, order status distribution, and 12-month order trend.
  - `GET /analytics/seller` (seller role) - total listings, orders, revenue, average order value, active/pending/sold/rejected listing distribution, 12-month monthly revenue and order trends, order status distribution, and most popular categories (listing counts) for the seller.
  - `GET /analytics/admin` (admin role) - platform-wide user/seller/listing/order/revenue/review/payment stats, listing and order status distributions, 12-month monthly revenue and order trends, most popular categories, top seller performance (listings, orders, revenue per seller), seller application status counts, pending applications, and 12-month approval trends.
- All statistics are produced on the server with MongoDB aggregation pipelines using `$match`, `$group`, `$project`, `$lookup`, `$unwind`, `$sort`, `$switch`, and conditional `$sum` expressions; frontend dashboards only render API results.
- All three dashboards display these backend statistics and charts (Recharts) without recalculating totals or trends on the client.

### AI assistant
- Gemini-powered chat endpoint used by the Bechedaw Assistant widget.

### Platform & security
- Helmet security headers, CORS configuration, request IDs, and centralized error handling.
- Zod request validation middleware.
- Global API rate limit of **1000 requests per 15 minutes** per client (configurable response includes `RateLimit-Policy`).
- MongoDB models for users, listings, categories, orders, payments, reviews, and seller applications.

## Local setup

```bash
cp .env.example .env
npm install
npm run dev
```

The API runs at `http://localhost:5000`.

On Windows PowerShell, use `npm.cmd` / `npx.cmd` if script execution is restricted.

## Environment

Create `.env` from `.env.example`. Required values include:

- `MONGODB_URI`
- `CLIENT_URL`
- `JWKS_URL`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `GEMINI_API_KEY`

Never commit real credentials.

## Scripts

- `npm run dev` - development server
- `npm run type-check` - strict TypeScript validation
- `npm run build` - compile to `dist`
- `npm run start` - run compiled server

## Vercel deployment

The project is configured as an Express backend on Vercel:

- `vercel.json` installs all dependencies, runs `npm run build`, and sets `outputDirectory` to `dist` so Vercel bundles the compiled `dist/app.js` instead of compiling TypeScript inside its function builder.
- `build`-required packages such as TypeScript and the `@types/*` packages are kept in `dependencies`.
- Database access is opened lazily on the first request (and cached across invocations) so the exported Express app also works in Vercel's serverless runtime.

Run `vercel --prod` from this directory to deploy.
