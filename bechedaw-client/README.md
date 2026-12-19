# Bechedaw.com Client

Next.js (App Router) frontend for the Bechedaw pre-owned community marketplace. Built with React, Tailwind CSS, Better Auth, Framer Motion, and Stripe Checkout.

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
- Orders panel with context-aware actions: pay, cancel, mark as shipped (seller), mark as delivered (buyer), and leave a review on delivered orders.
- Public listing reviews and ratings displayed on listing detail pages.

### Dashboards
- **User dashboard**: Overview, My orders (with Mark as delivered and Leave review), Wishlist, My reviews, Profile, Become a seller.
- **Seller dashboard**: Overview, My listings, Create listing, My sales, My purchases, Earnings, Reviews, Profile.
- **Admin dashboard**: Overview, Users, Seller applications, Listings moderation (approve/reject pending listings), Categories (add/edit image and description), Orders, Payments, Reviews moderation, Reports, Profile.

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
