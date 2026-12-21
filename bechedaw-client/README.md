# Bechedaw.com Client

Next.js (App Router) frontend for the Bechedaw pre-owned community marketplace. Built with React, Tailwind CSS, Better Auth, Framer Motion, and Stripe Checkout.

## Live URL & Test Credentials

- **Live Site Link:** https://bechedaw-client-liart.vercel.app
- **Live Server Site Link:** https://bechedaw-server-zeta.vercel.app
- **GitHub Repository (Client & Server):** https://github.com/pavelsolutions/Bechedaw

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin.test@example.com` | `Bechedaw@2026` |
| Seller | `seller.test@example.com` | `Bechedaw@2026` |
| Buyer / User | `buyer.test@example.com` | `Bechedaw@2026` |

## Features

### Homepage & storefront
- Distinctive animated homepage with a hero banner, trust marquee, featured listings shelf, fresh finds split panel, image-forward category covers, staggered journey steps, community benefits, impact counters, testimonials, and a seller call-to-action.
- Framer Motion scroll reveals, staggered cards, animated counters, and floating hero elements, with `prefers-reduced-motion` support.
- Category covers use the category image when available and automatically fall back to the first listing image in that category (on both the homepage and `/categories`).
- Marketplace browsing with search, category, condition, price, location, sorting, and pagination.
- Listing detail pages with seller information, star rating, review count, and buyer reviews.
- Wishlist support for signed-in users.
- Gemini-powered Bechedaw Assistant chat widget.

### Authentication & navigation
- Better Auth registration, login, and logout with JWT support.
- Role-based post-login redirects:
  - Admin → `/dashboard/admin`
  - Seller → `/dashboard/seller`
  - Buyer/User → `/dashboard/user`
- Styled announcement strip and floating pill navigation bar with active route highlighting, integrated search, notifications dropdown, account dropdown, and responsive mobile menu.

### Checkout, orders & reviews
- Checkout page with recipient full name, phone number, and delivery address, prefilled from profile data when available.
- Stripe Checkout integration and payment return handling.
- Orders panel with context-aware actions: view details, download payment receipt (paid orders), pay, cancel, mark as shipped (seller), mark as delivered (buyer), and leave a review on delivered orders.
- Order details pages show listing details, seller info, amount, payment/order statuses, delivery details, order timeline, Mark as Delivered (after shipping), Leave a Review (once delivered), and Download receipt (for paid orders).
- Public listing reviews and ratings displayed on listing detail pages.

### Dashboards
- **User dashboard**: Overview with backend-generated statistics (total orders, total spent, wishlist count, recent orders, recent reviews, monthly order trend chart, order status chart), My orders (with Mark as delivered and Leave review), Wishlist, My reviews, Profile, Become a seller.
- **Seller dashboard**: Overview with backend aggregation analytics (total listings, orders, revenue, active listings, revenue trend, order trend, listing status distribution, popular categories), My listings, Create listing, My sales, My purchases, Earnings, Reviews, Profile.
- **Admin dashboard**: Overview with platform-wide backend aggregation analytics (users, sellers, listings, orders, revenue, listing/order status distributions, monthly revenue/order trends, popular categories, seller performance table, pending seller application counts, approval trends), Users, Seller applications, Listings moderation (approve/reject pending listings), Categories (add/edit image and description), Orders, Payments, Reviews moderation, Reports, Profile.
- Dashboard totals, distributions, and trends are fetched from `/analytics/user`, `/analytics/seller`, and `/analytics/admin` rather than calculated in the browser.

### UI/UX
- Global toast notifications via a shared `Toaster` and `toast.add(...)` API.
- Reusable `ConfirmDialog` based on the alert-dialog primitive, replacing browser `confirm`/`prompt` dialogs for moderation and destructive actions.
- Responsive layouts across storefront, dashboards, and authentication pages.
- API errors such as rate limiting are surfaced through inline messages and toasts with retry support.

## Local setup

```bash
cp .env.example .env
npm install
npm run dev
```

The client runs at `http://localhost:3000`. Start the backend API at `http://localhost:5000` as well.

On Windows PowerShell, use `npm.cmd` / `npx.cmd` if script execution is restricted.

## Environment

Create `.env` from `.env.example` and provide real MongoDB and Better Auth values. Never use `NEXT_PUBLIC_*` for secrets.

## Scripts

- `npm run dev` - development server
- `npm run build` - production build
- `npm run start` - production server
- `npm run lint` - lint client
