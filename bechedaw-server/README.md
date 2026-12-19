# Bechedaw.com Server

Express and MongoDB API for the Bechedaw pre-owned marketplace.

## Local setup

```bash
cp .env.example .env
npm install
npm run dev
```

The API runs at `http://localhost:5000`.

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
