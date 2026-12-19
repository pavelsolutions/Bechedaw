# Bechedaw.com Client

Next.js App Router frontend for the Bechedaw pre-owned marketplace.

## Features

- Buyer, seller, and admin dashboards
- Better Auth registration and login
- Marketplace browsing, categories, and listing details
- Seller applications and profile areas
- Stripe Checkout integration
- Gemini-powered Bechedaw Assistant

## Local setup

```bash
cp .env.example .env
npm install
npm run dev
```

The client runs at `http://localhost:3000`.

## Environment

Create `.env` from `.env.example` and provide real MongoDB and Better Auth values. Never use `NEXT_PUBLIC_*` for secrets.

## Scripts

- `npm run dev` - development server
- `npm run build` - production build
- `npm run start` - production server
- `npm run lint` - lint client
