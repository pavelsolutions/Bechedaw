# Bechedaw.com — SYSTEM ARCHITECTURE

> **Companion to:** `documentation/PROJECT_REQUIREMENTS.md` (requirement IDs `FR-…`, `SR-…`, `W-…`, `T-…`, `D-…`, `O-…`, `U-…`) and `documentation/Assignment-10.pdf`.
>
> This document explains **how** to build Bechedaw.com. It is a design document: it contains **no application code** and does not change the client or server folders.
>
> **Revision 2 — approved decisions applied.** Better Auth in Next.js, Mongoose, Cloudinary for public images, native `fetch` + `useState`, a separate wishlist page, Express + TypeScript, Express JWKS verification, and React Hook Form + Zod. See **§1.1** for the decision log and **§15** for what remains open.

---

## 1. How to Read This Document

Every significant decision below is labelled with one of three tags so that **what the assignment demands** is never mixed up with **what your architect suggests**.

| Tag | Meaning | Who decides |
|---|---|---|
| ✅ **Assignment** | Explicitly required by the assignment PDF. | Fixed — implement it. |
| 💡 **Recommendation** | A good default that is *not* required by the assignment. You may change it if your mentor agrees. | You + mentor |
| ⚠️ **Open decision** | The assignment is silent or contradictory, or a choice genuinely affects the design. **Do not silently assume an answer.** | You + mentor (see §15) |

**Why the tags matter:** a beginner's biggest architecture risk is treating an opinion ("use TanStack Query") as a requirement, or treating a real gap ("where does Better Auth live?") as already answered. The tags keep those separate.

### Scope
- Architecture for the client (Next.js), server (Express), database (MongoDB), auth (Better Auth), authorization (JWT + RBAC), payments (Stripe **or** SSLCommerz), and AI (Gemini).
- Beginner-friendly explanations of *why* each piece exists and *how* it works.

### Non-goals (this document does not decide)
- Which payment provider or currency (⚠️ see OD-02).
- Where **private NID documents** are stored (public product/profile images use Cloudinary — AD-03; see OD-03).
- Whether the missing (eighth) collection exists (⚠️ see OD-06).
- Exact UI look and feel (see the design requirements in `PROJECT_REQUIREMENTS.md`).

### 1.1 Approved Decisions (Decision Log)

These decisions were approved after the first draft. They are now part of the architecture; the remaining open items are in §15.

| ID | Approved decision | Resolves | Where |
|---|---|---|---|
| **AD-01** | Better Auth runs **inside Next.js** (`/api/auth/[...all]`). Express does not host auth. | OD-01 | §6.2 |
| **AD-02** | Express uses **Mongoose**; Better Auth uses the native MongoDB adapter inside Next.js. | OD-11 | §5.1 |
| **AD-03** | **Cloudinary** stores **public** product and profile images. Private NID storage is still open. | part of OD-03 | §14 |
| **AD-04** | Frontend data fetching uses **native `fetch` + React `useState`**. No TanStack Query or SWR. | earlier recommendation | §3.5 |
| **AD-05** | A **separate wishlist page** is implemented in the user dashboard. | OD-08 | §3.3 |
| **AD-06** | Backend is **Express.js + TypeScript**. | T-002 choice | §4 |
| **AD-07** | Express **independently verifies JWT signatures via JWKS**. | T-003 approach | §6.4 |
| **AD-08** | Frontend forms use **React Hook Form + Zod**; the server validates with Zod too. | earlier recommendation | §3.8 |

> **Rule:** approved decisions are fixed for this project. Unresolved items in §15 must **not** be filled in with guesses.

---

## 2. Architecture at a Glance

### 2.1 High-Level System Diagram

```mermaid
flowchart LR
    subgraph Browser["Browser - untrusted"]
        UI["Next.js UI<br/>React components"]
    end

    subgraph Frontend["Vercel - Next.js app"]
        WEB["Next.js server<br/>App Router, layouts,<br/>server components"]
        BA["Better Auth handler<br/>AD-01"]
    end

    subgraph Backend["Render / Railway - Express API - trusted"]
        API["Express server<br/>modular modules"]
    end

    subgraph Data["MongoDB Atlas - trusted"]
        DB[("MongoDB<br/>domain + auth collections")]
    end

    PAY["Stripe or SSLCommerz<br/>see OD-02"]
    AI["Google Gemini API"]
    FILES["Cloudinary - public images<br/>NID storage pending"]

    UI -->|HTTPS same-origin| WEB
    UI -->|HTTPS + Bearer JWT| API
    WEB --> BA
    BA -->|MongoDB adapter| DB
    WEB -->|server-to-server fetch| API
    API -->|Mongoose or driver| DB
    API -->|server-side verify| PAY
    PAY -->|signed webhook| API
    API -->|server-side call| AI
    API -->|upload| FILES
```

**Plain English:** the browser talks to two servers. The **Next.js server** renders pages and handles login. The **Express server** is the real authority for data and business rules. The database is only reachable from the servers, never from the browser.

### 2.2 Component Responsibilities

| Component | Owns | Must never do |
|---|---|---|
| Browser (Next.js UI) | Rendering, user input, client-side validation, showing errors | Decide prices, roles, payment success, or authorization |
| Next.js server | Page rendering, SEO, Better Auth session (AD-01), calling Express | Hold secret keys that belong on the API |
| Express API | Business rules, RBAC, DB access, payment verification, AI calls | Trust client-supplied role, price, amount, or status |
| MongoDB | Persistence, indexes, aggregations | Be exposed directly to the internet |
| Payment gateway | Collecting money, sending signed events | Be trusted from a browser redirect alone |
| Gemini | Language generation | Invent listings/prices; receive secret data |

### 2.3 Trust Boundaries and Non-Negotiable Invariants

> **Plain English — trust boundary:** a line where data moves from "not trusted" to "trusted". Everything from the browser is untrusted until the server checks it.

**Invariants (these come from security requirements SR-004 … SR-010):**
1. The **server** is the only source of truth for identity, role, price, and payment status.
2. The browser may *request* an action; it may not *grant itself* a role or a discount.
3. Secret keys (MongoDB URI, Better Auth secret, payment secret, Gemini key) exist **only** in server environment variables.
4. A payment is "paid" only after **server-side verification** of the gateway response — never because the browser said so.
5. The AI may only recommend listings that the **server** retrieved from the database.

### 2.4 Architectural Principles (the "why")

| Principle | Why it matters here |
|---|---|
| **Server is the authority** | The assignment explicitly forbids trusting frontend prices/roles (SR-004, SR-007, FR-029). |
| **Modular backend** | ✅ Required (T-002). Also makes a beginner's codebase navigable: one folder per domain. |
| **Validate at the edges** | Catch bad input early; keep business rules in the service layer. |
| **Stateless API** | Each request carries its own JWT, so the API can restart or scale without losing users. |
| **Fail safe, not open** | If a check is uncertain (expired token, unknown role), deny access. |
| **Start simple, scale later** | A single Express instance + free Atlas cluster is enough for this project. Add caching/queues only when needed (§13.7). |

### 2.5 Key Decisions Summary

| # | Decision | Status | Where |
|---|---|---|---|
| 1 | Next.js App Router for the client | ✅ Assignment | §3 |
| 2 | Express.js + TypeScript, modular pattern | ✅ Assignment + AD-06 | §4 |
| 3 | MongoDB accessed through Mongoose | ✅ Assignment + AD-02 | §5 |
| 4 | Better Auth hosted inside Next.js | ✅ Approved (AD-01) | §6.2 |
| 5 | Express verifies JWT signatures via JWKS | ✅ Approved (AD-07) | §6.4 |
| 6 | RBAC middleware + ownership checks | ✅ Assignment | §7 |
| 7 | Frontend data fetching with native `fetch` + `useState` | ✅ Approved (AD-04) | §3.5 |
| 8 | Forms with React Hook Form + Zod (client) and Zod (server) | ✅ Approved (AD-08) | §3.8 |
| 9 | Separate wishlist page in the user dashboard | ✅ Approved (AD-05) | §3.3 |
| 10 | Cloudinary for public product and profile images | ✅ Approved (AD-03) | §14 |
| 11 | Bearer JWT transport for API calls | 💡 Recommendation / open (OD-05) | §6.5 |
| 12 | Payment provider abstraction | 💡 Recommendation / open (OD-02) | §9.2 |
| 13 | Deterministic AI retrieval + model phrasing | 💡 Recommendation | §10.3 |
| 14 | Central error handler + error codes | 💡 Recommendation | §11 |
| 15 | Vercel + Render/Railway + MongoDB Atlas | 💡 Recommendation | §13 |
| 16 | Private NID storage | ⚠️ Open (OD-03) | §14.2 |

---

## 3. Frontend Architecture

### 3.1 Why Next.js App Router ✅

The assignment mandates **Next.js (App Router)** (T-001). The App Router is a folder-based router: each folder under `app/` becomes a URL segment, and special files (`page.tsx`, `layout.tsx`, `not-found.tsx`) define behaviour.

**Why it fits Bechedaw.com:**
- Public pages (home, browse, listing details) benefit from **server rendering** — good SEO and fast first paint, which matters for a marketplace.
- Dashboards need heavy interactivity — the App Router lets you mix server and client components in the same app.
- Route groups `(public)`, `(auth)`, `(dashboard)` let you give each area its own layout without changing URLs.

### 3.2 Rendering Strategy: Server vs Client Components

> **Plain English:** a **Server Component** runs on the server and sends HTML; it cannot use browser APIs or `useState`. A **Client Component** (marked `"use client"`) runs in the browser and can be interactive.

| Area | Rendering | Why |
|---|---|---|
| Home, Browse, Listing Details, Category, About, Contact | **Server Components** (+ server-side fetch to Express) | SEO, fast load, hides the API URL from the browser |
| Login / Register forms | Client Components | Form state and validation feedback |
| Dashboards (user/seller/admin) | Client Components using native `fetch` + `useState` (AD-04) | Filters, tables, modals, charts, live updates |
| Navbar/Footer | Mostly server, with a small client island for the profile dropdown | Static shell + interactive menu |
| AI chat widget | Client Component | Streaming/loading states, conversation state |

💡 **Recommendation:** for public pages, fetch data **server-to-server** from Next.js to Express. This avoids CORS entirely for public content and keeps the Express URL private.

### 3.3 Route Structure

The routes are dictated by FR-007 and the dashboard routes in FR-017 … FR-019.

```text
app/
├── (public)/                         # no auth required
│   ├── page.tsx                      # /                     Home
│   ├── listings/
│   │   ├── page.tsx                  # /listings             Browse + filters
│   │   └── [id]/page.tsx             # /listings/:id         Listing details
│   ├── categories/
│   │   └── [slug]/page.tsx           # /categories/:slug     Category page
│   ├── about/page.tsx                # /about
│   └── contact/page.tsx              # /contact
├── (auth)/
│   ├── login/page.tsx                # /login
│   ├── register/page.tsx             # /register             Buy/Sell choice
│   └── become-a-seller/page.tsx      # /become-a-seller      existing users
├── (dashboard)/
│   ├── dashboard/
│   │   ├── user/
│   │   │   ├── page.tsx              # /dashboard/user
│   │   │   ├── orders/page.tsx
│   │   │   ├── orders/[id]/page.tsx
│   │   │   ├── reviews/page.tsx
│   │   │   ├── wishlist/page.tsx      # /dashboard/user/wishlist  (AD-05)
│   │   │   ├── become-seller/page.tsx
│   │   │   └── profile/page.tsx
│   │   ├── seller/
│   │   │   ├── page.tsx              # /dashboard/seller
│   │   │   ├── listings/page.tsx
│   │   │   ├── listings/create/page.tsx
│   │   │   ├── listings/[id]/edit/page.tsx
│   │   │   ├── sales/page.tsx
│   │   │   ├── purchases/page.tsx
│   │   │   └── profile/page.tsx
│   │   └── admin/
│   │       ├── page.tsx              # /dashboard/admin
│   │       ├── users/page.tsx
│   │       ├── sellers/page.tsx
│   │       ├── listings/page.tsx
│   │       ├── categories/page.tsx
│   │       ├── orders/page.tsx
│   │       ├── transactions/page.tsx
│   │       └── reviews/page.tsx
├── api/auth/[...all]/route.ts        # Better Auth handler (AD-01)
├── unauthorized/page.tsx             # required by FR-007 / FR-028
├── not-found.tsx                     # required 404
├── layout.tsx
└── globals.css
```

> ✅ **AD-05 (resolves U-003):** the assignment's user-dashboard list is missing section "D" and defines no wishlist route. By approved decision, a **separate wishlist page** is implemented at `/dashboard/user/wishlist`, filling that gap. The dashboard sidebar should link to it; whether it also appears in the navbar dropdown is a UI choice.

### 3.4 Folder Structure

```text
bechedaw-client/
├── src/
│   ├── app/                     # routes (see §3.3)
│   ├── components/
│   │   ├── ui/                  # shadcn/ui primitives (button, dialog, table...)
│   │   ├── layout/              # navbar, footer, sidebar, mobile menu
│   │   ├── shared/              # listing-card, empty-state, skeleton, confirm-dialog
│   │   └── features/            # listing-filters, ai-chat, review-form...
│   ├── lib/
│   │   ├── api/                 # native fetch wrappers (one file per domain)
│   │   ├── auth/                # Better Auth client
│   │   ├── validators/          # Zod schemas shared by forms (AD-08)
│   │   └── utils.ts
│   ├── hooks/                   # use-session, use-debounce, use-listings...
│   ├── types/                   # shared TypeScript types
│   └── config/                  # nav items, constants, route guards map
├── public/                      # static assets, logo, X icon
├── .env.local.example
└── tailwind.config.ts
```

**Why this shape:**
- `components/ui` stays generic (shadcn primitives); `components/features` holds domain components. This keeps the "design system" separate from business UI.
- `lib/api` centralises `fetch` calls so auth headers, error handling, and base URL live in **one** place.
- `lib/validators` is shared between forms and (conceptually) mirrors the server's validation — see §8.4.

### 3.5 Data Fetching and State — ✅ Approved: native `fetch` + `useState` (AD-04)

> **Plain English:** `fetch` is the browser's built-in way to call an API. `useState` is React's built-in way to remember a value between renders. Together they are enough to load data and show loading/error states without a third-party library.

**The pattern (explained, not code):**

1. Declare three pieces of state: `data`, `loading`, and `error`.
2. When the page opens (or a filter changes), call `fetch` on the Express endpoint.
3. Set `loading = true` and clear the previous `error` before the request.
4. When the response arrives, check `response.ok`; parse the JSON; set either `data` or a friendly `error`.
5. Always set `loading = false` at the end (a `finally` block or equivalent).
6. After a mutation (create, update, delete), call the same loader again so the screen refreshes.

**Beginner rules that prevent the usual bugs:**

- Use an **`AbortController`** so a request is cancelled when the component unmounts or the user changes filters quickly. This avoids stale responses overwriting newer ones.
- Keep the loader function next to the component (or inside a small custom hook such as `use-listings`) so the first load and the "refresh after save" use the **same** code.
- Never assume the response is valid; check `response.ok` and read the standard response envelope (§8.1).
- There is **no cache**. Refetch when returning to a page and after every mutation. That is acceptable for this project's size.
- If two sibling components need the same data, lift the state into their common parent and pass a `refresh()` function down rather than building a global store.
- **Server Components** fetch on the server and cannot use `useState`; this pattern applies to the **Client Components** (dashboards, search, chat, forms).

| Kind of state | Where it lives | Why |
|---|---|---|
| Filters, search, page number | **URL query string** | Shareable/bookmarkable; matches backend pagination (FR-016) |
| Server data (listings, orders, wishlist) | Component `useState` (optionally via a small custom hook) | Explicit loading/error handling with no extra dependency |
| Auth session | Better Auth client | Single source for "who am I" in the UI |
| Local UI state (modal open, form fields) | Component state | Keep it close to where it is used |

> **Decision:** a data-fetching library (TanStack Query, SWR) is **not** part of this architecture. Do not introduce one. The approved approach is native `fetch` + `useState` (AD-04).

### 3.6 Auth-Aware UI and Route Protection (and why it is not security)

- A `(dashboard)` layout checks the session and redirects unauthenticated users to `/login`.
- A role guard shows `/unauthorized` when a user opens a dashboard they do not own.
- **But the frontend guard is UX only.** A determined user can call the API directly. Therefore **the server must enforce every rule** (SR-004). Think of the frontend guard as a friendly receptionist, and the API as the locked door.

### 3.7 Loading, Empty, Error States ✅

The assignment requires skeleton loaders, no blank screens, and friendly errors (FR-027, FR-028, T-008).

| Situation | UI pattern |
|---|---|
| First load of a list | Skeleton cards / table rows |
| Action in progress (login, create listing, pay) | Button spinner + disabled state |
| No results | Empty state with a clear next action ("Clear filters") |
| API failure | Inline message + retry button; toast for actions |
| Unknown route | Custom 404 with "Back to home" |
| Wrong role | Unauthorized page with "Back to home" |

### 3.8 Forms and Validation — ✅ Approved: React Hook Form + Zod (AD-08)

- ✅ Frontend forms use **React Hook Form** for form state and **Zod** for validation rules.
- **Why:** React Hook Form keeps typing responsive (it avoids re-rendering the whole form on every keystroke), and Zod schemas give reusable, typed rules with clear error messages.
- ✅ The **same rules must be re-checked on the server** with Zod (FR-029). Client validation is a convenience, not a guarantee.
- Listing forms validate price (positive number), images (count/type/size), and category selection (FR-029).
- Keep validation schemas in `lib/validators` and mirror them in the backend's validation layer; the server remains the final gate (§8.4).
- **Never send a price the user typed as the "trusted" price** for checkout; the server reads it from the listing (§9.6).

### 3.9 Remaining Frontend Recommendations (not required)

| Recommendation | Reason |
|---|---|
| URL-driven filters | Matches backend filtering and enables sharing |
| A single set of `fetch` wrappers in `lib/api` | One place to attach the JWT and parse the standard envelope |
| Component library consistency (shadcn/ui) | Satisfies "consistent buttons/cards/spacing" (FR-030) |
| `next/image` for product images | Automatic sizing/optimisation |

> Data fetching (AD-04) and forms (AD-08) are decided, not recommendations. TanStack Query is **not** used.

---

## 4. Backend Modular Architecture

### 4.1 Why Modular ✅

✅ The backend is **Express.js + TypeScript** (AD-06), and the assignment requires a **modular pattern** (T-002). A module is a self-contained folder for one domain (listings, orders, payments…). Each module exposes routes and hides its internals.

**Why TypeScript (AD-06):** types catch whole classes of mistakes before the code runs (wrong field names, missing `await`, invalid status strings). It also matches the frontend, so request/response shapes can be described once and shared conceptually.

**Why it helps a beginner:**
- You always know where code lives ("order logic → `modules/orders`").
- A change in payments cannot accidentally break listings.
- Each module is small enough to read in one sitting.

### 4.2 Layers and the Request Pipeline

```mermaid
flowchart TD
    REQ["Incoming HTTP request"] --> G["Global middleware<br/>helmet, cors, body parser,<br/>request id, rate limit"]
    G --> R["Module route"]
    R --> V["validate() - Zod"]
    V --> A["requireAuth() - verify JWT"]
    A --> Z["requireRole() / requireApprovedSeller()"]
    Z --> C["Controller<br/>read request, call service"]
    C --> S["Service<br/>business rules, ownership"]
    S --> P["Repository / Model"]
    P --> DB[("MongoDB")]
    S -.->|throws AppError| EH["Central error handler"]
    V -.->|invalid| EH
    A -.->|no token| EH
    Z -.->|wrong role| EH
    C --> RESP["Response envelope"]
```

> **Plain English — middleware:** a small function that runs before your handler, like a security checkpoint. If it rejects the request, the handler never runs.

### 4.3 Module Map

| Module | Responsibility | Collections touched |
|---|---|---|
| `auth` | **Not a backend module** — Better Auth runs in Next.js (AD-01). Express's `middlewares/auth.ts` verifies the issued JWTs via JWKS (AD-07). | `users` (read + current role/status reload) |
| `users` | Profile, wishlist, ban/unban, promote | `users` |
| `sellers` | Seller applications, approve/reject | `sellerApplications`, `users` |
| `categories` | Category CRUD, delete guard | `categories`, `listings` |
| `listings` | Create/edit/delete, approval, search/filter/sort, views | `listings` |
| `orders` | Create order, status transitions, buyer/seller order lists | `orders`, `listings` |
| `payments` | Checkout, webhook/callback, verification, refunds | `payments`, `orders` |
| `reviews` | Create review (delivered only, once), list, admin delete | `reviews`, `orders` |
| `analytics` | Aggregation pipelines for all dashboards | all |
| `ai` | Gemini proxy, retrieval, grounding | `listings`, `categories` |
| `uploads` | Public images → Cloudinary (AD-03); NID upload blocked until OD-03 is resolved | none (external storage) |

### 4.4 Folder Structure

```text
bechedaw-server/
├── src/
│   ├── server.ts                # bootstrap: env, DB connect, listen
│   ├── app.ts                   # assemble Express app + middleware + routes
│   ├── config/
│   │   ├── env.ts               # validate env vars at boot (§12.4)
│   │   ├── db.ts                # MongoDB connection + pooling
│   │   └── constants.ts
│   ├── middlewares/
│   │   ├── auth.ts              # requireAuth (JWT via JWKS)
│   │   ├── rbac.ts              # requireRole, requireApprovedSeller
│   │   ├── validate.ts          # Zod request validation
│   │   ├── rate-limit.ts
│   │   ├── error-handler.ts     # central error mapper (§11)
│   │   └── not-found.ts
│   ├── modules/
│   │   ├── listings/
│   │   │   ├── listings.routes.ts
│   │   │   ├── listings.controller.ts
│   │   │   ├── listings.service.ts
│   │   │   ├── listings.repository.ts
│   │   │   ├── listings.model.ts
│   │   │   └── listings.validation.ts
│   │   ├── orders/ …            # same 6-file shape
│   │   ├── payments/ …
│   │   ├── reviews/ …
│   │   ├── users/ …
│   │   ├── sellers/ …
│   │   ├── categories/ …
│   │   ├── analytics/ …
│   │   ├── ai/ …
│   │   └── uploads/ …
│   ├── utils/                   # AppError, asyncHandler, pagination, jwt
│   └── types/
├── .env.example
└── tsconfig.json
```

**Why six files per module:** each file has one job — routes declare URLs, controller parses input, service holds rules, repository talks to the DB, model defines the schema, validation defines the input contract. You can open any one file and understand it alone.

### 4.5 Where Business Rules Live (the Service Layer)

Business rules are the "must" statements in the assignment. They belong in **services**, not in controllers or the database.

| Rule | Where it must be enforced |
|---|---|
| Only approved sellers create listings (FR-004, SR-005) | `rbac` middleware + `listings.service` |
| Listing starts `pending` (FR-018) | `listings.service` |
| Cannot delete a category that has listings (FR-019) | `categories.service` |
| Review only for a delivered order, once (FR-032) | `reviews.service` |
| Deleting a listing must not damage order history (FR-018) | `listings.service` (soft-delete / snapshot) |
| No payment for cancelled/invalid orders (FR-022) | `payments.service` |
| Amount comes from the DB (FR-022, SR-007) | `payments.service` |
| One payment per order (FR-022) | `payments.service` + DB unique index |

> **Plain English — soft delete:** instead of removing a listing row, mark it deleted/hidden. Orders that reference it keep working, satisfying "must not affect historical records".

### 4.6 Cross-Cutting Middleware (order matters)

1. Security headers (`helmet`).
2. CORS allowlist (exact frontend origins).
3. **Raw body parser for payment webhooks** — must be mounted *before* JSON parsing (see §9.6).
4. JSON body parser with a size limit.
5. Request ID (for tracing errors).
6. Rate limiting (especially auth, AI, payments).
7. Route handlers → validation → auth → RBAC.
8. 404 handler.
9. Central error handler (last).

### 4.7 Backend Recommendations

| Recommendation | Reason |
|---|---|
| Zod for input validation | One schema can be shared in spirit with the frontend |
| `asyncHandler` wrapper | Avoids repeating try/catch in every controller |
| Service layer even for "small" rules | Prevents rules leaking into controllers over time |
| Repository layer | Makes DB queries testable and swappable |

---

## 5. Database Layer and Communication Flow

### 5.1 MongoDB Access — ✅ Approved: Mongoose (AD-02)

✅ MongoDB is required (T-002). The team selected **Mongoose** as the ODM for the Express API.

**Why Mongoose:**
- Schemas document each collection's shape in one place.
- Built-in validation and enums (`condition`, `status`) reinforce the business rules.
- `populate` makes connecting listings → sellers → categories easier.
- Familiar to beginners and widely documented.

**Important coexistence note:** Better Auth runs in Next.js (AD-01) and its MongoDB adapter uses the **native driver**. Express uses **Mongoose** (AD-02). You therefore have **two clients talking to the same database**. That is fine (they are just two connections), but:
- Define the user schema in **one** place (see §5.2) and keep both sides consistent.
- Do not run separate "migration" logic in both apps.
- Both must use the same database name and connection string.

### 5.2 The Hidden Collection Problem: Better Auth vs the Assignment ⚠️ (OD-04)

The assignment lists domain collections (`users`, `categories`, `listings`, `orders`, `payments`, `reviews`, `sellerApplications`). **Better Auth needs its own collections** — typically `user`, `session`, `account`, and `verification` (names depend on configuration).

This creates a real design question:

| Option | What it means | Trade-off |
|---|---|---|
| **A. Use Better Auth's user collection as the single user table** | Enable Better Auth's extra user fields (`role`, `sellerStatus`, `phone`, `address`, `businessName`, `businessDescription`, `isBanned`, `wishlist`, `profileImage`) and, if supported in your version, plural collection names so it is literally `users`. | ✅ One user record; no drift. ⚠️ Depends on Better Auth's custom-field support in your version. |
| **B. Keep a separate domain `users` collection linked 1:1** | Better Auth stores credentials; `users` stores profile. | ⚠️ Two records per person; risk of them disagreeing; more code. |

💡 **Recommendation:** Option A. Keep **one** user record, and add the assignment's fields as Better Auth custom fields. Confirm the exact configuration in your Better Auth version's docs before implementing.

> ⚠️ **Consequence for U-001:** the database will contain **more collections than the assignment lists**, because Better Auth needs its own tables. This is expected, not a mistake. Note it in your README so a reviewer is not surprised.

### 5.3 Data Ownership Matrix

| Collection | Owner module | Read by | Written by |
|---|---|---|---|
| `users` (+ auth tables) | `users` / `auth` | auth, all modules (role checks) | signup, profile, admin |
| `categories` | `categories` | listings, AI, public | admin only |
| `listings` | `listings` | public, seller, admin, AI | seller (own), admin |
| `orders` | `orders` | buyer, seller, admin | order/payment services |
| `payments` | `payments` | buyer, seller, admin | payment service only |
| `reviews` | `reviews` | public, buyer, seller, admin | buyer, admin (delete) |
| `sellerApplications` | `sellers` | applicant, admin | applicant, admin |

**Why an ownership matrix:** it stops "everyone writes everywhere" chaos. If a module needs another module's data, it reads through that module's service (or a read-only query), not by mutating its collections.

### 5.4 Indexing Strategy 💡

Indexes make queries fast; without them MongoDB scans every document.

| Collection | Index | Why |
|---|---|---|
| `users` | unique on `email` | SR-003 uniqueness |
| `users` | multikey on `wishlist` | Fast wishlist page (AD-05) |
| `listings` | compound: `status + categoryId + price` | browse/filter (FR-014) |
| `listings` | `sellerId + status` | seller dashboard |
| `listings` | text or compound on `title`, `description` | search (FR-013) |
| `listings` | `isFeatured + status` | home featured (FR-008) |
| `orders` | `buyerId + createdAt`, `sellerId + createdAt` | dashboards |
| `orders` | `status`, `paymentStatus` | admin filters |
| `payments` | unique on `orderId` | one payment per order (FR-022) |
| `payments` | unique on `transactionId` | SR-008 |
| `reviews` | unique on `orderId` | one review per order (FR-032) |
| `sellerApplications` | `status + createdAt` | admin queue |

> **Plain English — index:** like the index at the back of a book. Without it, finding a listing means reading every page.

### 5.5 Transactions and Atomicity (payments)

> **Plain English — transaction:** a group of database writes that either all succeed or all fail. Critical for payments: you must never create a payment record without updating the order, or vice versa.

✅ Payment rules (FR-022) require consistency. Use a MongoDB **transaction** to:
1. create the `payments` record,
2. update the `orders` record (`paymentStatus: paid`, `status: confirmed`),

so a crash between the two steps cannot leave inconsistent data.

**Requirement:** MongoDB transactions need a **replica set**. Atlas clusters (even the free tier) are replica sets, so this works there. A locally installed standalone MongoDB does **not** support transactions — use Atlas or a local replica set.

### 5.6 Read/Write Flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js
    participant X as Express
    participant M as MongoDB

    B->>N: GET /listings?q=iphone&maxPrice=30000&page=2
    N->>X: server-to-server GET /api/v1/listings
    X->>X: validate query, build filter
    X->>M: find(filter).sort().skip().limit().select(safeFields)
    M-->>X: documents + count
    X-->>N: { data, meta: { page, limit, total, totalPages } }
    N-->>B: rendered page
```

**Why backend filtering matters (FR-016):** if the browser downloaded *all* listings and filtered them, pagination and search would be fake, slow, and impossible to scale. The database must do the work.

### 5.7 Analytics with Aggregation Pipelines ✅ (T-006)

Dashboard statistics must be computed on the **backend** using `$match`, `$group`, `$project`, `$lookup`, `$sort` — never in the browser.

**Why:**
- The browser would need every order/listing to compute totals — slow and a data leak.
- Aggregation runs next to the data and returns only the small summary.

Example shape (described, not code): "match orders by seller → group by month → sum amounts → sort by month" produces a revenue trend in one query.

### 5.8 Database Recommendations

| Recommendation | Reason |
|---|---|
| Always project only safe fields for public endpoints | Do not leak `password`, NID, internal notes |
| Use `lean()` (Mongoose) for read-only queries | Faster, less memory |
| Enforce `limit` on every list endpoint | Prevents accidental full-collection reads |
| Create indexes via a startup script | Keeps environments consistent |
| Back up Atlas before risky changes | Free tier supports snapshots |

---

## 6. Authentication and JWT Verification

### 6.1 What Better Auth Handles ✅

Better Auth is a server-side auth library. It provides:
- Email/password sign-up and sign-in.
- Secure password hashing (so you never store plain passwords — SR-001).
- **Sessions** (so users stay logged in across reloads — SR-002, W-007).
- A **MongoDB adapter** (required by T-003).
- A **JWT plugin** (enabled — AD-07) that issues tokens and publishes public keys (JWKS) so Express can verify them independently.

**Why use a library instead of hand-rolling auth:** authentication is easy to get subtly wrong (hashing, session fixation, timing attacks). A maintained library handles the hard parts.

### 6.2 Where Better Auth Runs — ✅ Approved: Next.js (AD-01)

**Decision:** Better Auth runs **inside the Next.js app**, mounted as a catch-all route handler at `/api/auth/[...all]`. Express does **not** run Better Auth and does not share a secret with it; Express only verifies the JWTs Better Auth issues.

```text
Browser → Next.js /api/auth/* (Better Auth) → MongoDB
Browser → Express API (Authorization: Bearer JWT) → Express verifies via JWKS → MongoDB
```

**Why this was chosen:**
- **Same-origin login.** The session cookie is set on the site's own domain, so there is no cross-site cookie or `SameSite`/credentialed-CORS complexity.
- **Matches the assignment.** The PDF asks to verify JWTs on the Express backend — exactly what Express does here.
- **Best-documented setup.** Better Auth's Next.js integration is the most mature path.

**Trade-offs to accept:**
- The Next.js server also connects to MongoDB (through Better Auth's adapter). Express connects separately through Mongoose (AD-02). Both point at the same Atlas database.
- Express must be configured with the Better Auth URL so it can fetch the JWKS (§6.4, §12.3).

**Alternative considered:** hosting Better Auth in Express. Rejected for this project because the frontend and API live on different hosts, which would force cross-site cookies and credentialed CORS — the exact class of production bug the assignment warns about (D-005).

### 6.3 Login and Token Issuance ✅ (AD-01)

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js + Better Auth
    participant M as MongoDB
    participant X as Express

    B->>N: sign in (email + password)
    N->>M: find user, verify password hash
    M-->>N: user record
    N-->>B: set httpOnly session cookie
    B->>N: request JWT
    N-->>B: short-lived signed JWT
    B->>X: GET /api/v1/orders (Authorization: Bearer JWT)
    X->>N: GET JWKS (cached)
    N-->>X: public signing keys
    X->>X: verify signature, issuer, audience, expiry
    X->>M: load current user by JWT subject
    M-->>X: role, sellerStatus, isBanned
    X-->>B: 200 with data
```

**Key idea:** the **session cookie** keeps the user logged in on the website; the **JWT** is the badge shown to the API. They serve different purposes.

### 6.4 How Express Verifies the JWT — ✅ Approved (AD-07)

> **Plain English — JWKS:** a public list of keys the auth server publishes so other servers can check signatures without sharing secrets. "JWKS" = JSON Web Key Set.

**Approved behaviour:** Express verifies the JWT **independently**. It does not call a Better Auth session endpoint on each request and it never holds Better Auth's secret. It downloads Better Auth's public keys (JWKS) and checks the token itself.

1. Express fetches the JWKS from the Better Auth URL and caches it (keys rarely change).
2. It verifies the token's **signature**, **issuer**, **audience**, and **expiry**.
3. It extracts the user id from the `sub` claim.
4. It loads the user from MongoDB with Mongoose to get the **current** `role`, `sellerStatus`, and `isBanned`.
5. It attaches the user to the request for the RBAC middleware (§7).

**Why re-load the user from the database?**
- A JWT is a snapshot. If an admin bans a user or promotes them, the old token still contains the old role.
- Checking the DB on each protected request makes bans and promotions take effect **immediately** (SR-004, SR-005).
- 💡 Cache the user lookup briefly (e.g. 30–60 seconds) if performance becomes an issue.

**Configuration:** Express needs the Better Auth base URL (or full JWKS URL) in its environment (§12.3). 💡 Use the `jose` library (`createRemoteJWKSet` + `jwtVerify`); confirm the exact JWKS path in your Better Auth version's docs.

### 6.5 Token Transport and Lifetime 💡 (OD-05)

| Choice | Recommendation |
|---|---|
| Where the JWT lives | In memory (React `useState`/context), fetched via the Better Auth client; attach as `Authorization: Bearer` |
| Avoid | `localStorage` for long-lived tokens (XSS risk); putting the JWT in a URL |
| JWT lifetime | Short (e.g. 15 minutes); refresh by requesting a new token |
| Session lifetime | Longer, managed by Better Auth's httpOnly cookie |
| Logout | Clear the session on the auth server; drop the in-memory token |

⚠️ If your mentor prefers a cookie-based JWT instead, document the CSRF protection you add. See OD-05.

### 6.6 Session Persistence on Reload ✅ (W-007)

On page load:
1. The app asks Better Auth "is there a session?".
2. If yes, it loads the user and their role, then renders the correct dashboard.
3. **No redirect to login** for a valid session (D-005, SR-013).

**Why this is an architecture concern:** it requires the session cookie to be readable by the frontend at startup and the role to be fetched reliably. It is not just a UI detail.

### 6.7 Password Policy vs Better Auth Defaults ⚠️ (U-009)

- ✅ Requirement: minimum **6** characters, at least one uppercase and one lowercase.
- Better Auth's default minimum length is commonly **8**; configure it to 6 to match.
- Better Auth does not enforce uppercase/lowercase by default → add a **custom validation** (client + server) before/at sign-up.

**Do not silently ignore this** — a reviewer will test "6-character password with mixed case".

### 6.8 Email Verification and Google Login

- 💡 **Email verification:** the assignment does not require it and provides no email service. Recommendation: keep it **off** initially so registration is not blocked. Revisit only if your mentor wants it.
- ⚠️ **Google login** is optional (U-010). Treat it as a stretch goal; do not let it block the core auth flow.

### 6.9 Authentication Recommendations

| Recommendation | Reason |
|---|---|
| Enable Better Auth's JWT plugin (AD-07) | Required for Express to verify tokens via JWKS |
| Add `role` and `sellerStatus` as token claims **and** re-check in the DB | Claims help the UI; the DB check is the real authority |
| Short JWT TTL | Limits damage from a leaked token |
| Rate-limit login/register | Slows credential stuffing |
| Log auth events without secrets | Audit trail (never log passwords/tokens) |

---

## 7. Role-Based Authorization (RBAC)

### 7.1 Three Separate Questions

Authorization is not one check; it is three:

1. **Authentication:** *Who are you?* (valid JWT + existing user)
2. **Role authorization:** *May your role use this endpoint?* (user / seller / admin)
3. **Ownership:** *May you touch this specific record?* (your order, your listing)

All three must pass. A common beginner bug is checking only #2 and letting a seller edit **another** seller's listing.

### 7.2 Role Permission Matrix

| Capability | Guest | User | Seller (pending) | Seller (approved) | Admin |
|---|---|---|---|---|---|
| Browse approved listings | ✅ | ✅ | ✅ | ✅ | ✅ |
| Buy / pay | ❌ | ✅ | ✅ | ✅ | not specified¹ |
| Wishlist | ❌ | ✅ | ✅ | ✅ | not specified¹ |
| Review own delivered order | ❌ | ✅ | ✅ | ✅ | not specified¹ |
| Create / edit own listings | ❌ | ❌ | ❌ | ✅ | ❌ |
| Seller dashboard | ❌ | ❌ | status page only | ✅ | ❌ |
| Admin dashboard | ❌ | ❌ | ❌ | ❌ | ✅ |
| Approve sellers / listings | ❌ | ❌ | ❌ | ❌ | ✅ |
| Categories CRUD | ❌ | ❌ | ❌ | ❌ | ✅ |
| Refunds / remove reviews | ❌ | ❌ | ❌ | ❌ | ✅ |

¹ The assignment does not state whether an admin can shop or review. Do not guess; see OD-10.

### 7.3 Middleware Chain

```text
requireAuth          → verifies JWT, loads current user (role, sellerStatus, isBanned)
requireRole('admin') → allows only the listed roles
requireApprovedSeller→ allows only role=seller AND sellerStatus=approved
ownership check      → inside the service: record.sellerId === req.user.id
```

### 7.4 Authorization Decision Flow

```mermaid
flowchart TD
    A["Request to protected endpoint"] --> B{"Valid JWT?"}
    B -- no --> E1["401 Unauthenticated"]
    B -- yes --> C{"User exists and not banned?"}
    C -- no --> E2["403 Forbidden"]
    C -- yes --> D{"Role allowed for this route?"}
    D -- no --> E3["403 Forbidden"]
    D -- yes --> F{"Seller-only route?"}
    F -- yes --> G{"sellerStatus approved?"}
    G -- no --> E4["403 Pending seller"]
    G -- yes --> H["Ownership check in service"]
    F -- no --> H
    H --> I{"Owns record, or admin?"}
    I -- no --> E5["403 or 404 Forbidden"]
    I -- yes --> J["Controller to Service to DB"]
```

### 7.5 Pending Sellers ✅ (FR-004, SR-005)

A pending seller:
- **can** log in and browse (they are still a user);
- **cannot** create listings or call seller-only APIs;
- **sees a status page** instead of the seller dashboard.

**How to enforce:** `requireApprovedSeller` on every seller-write route. The frontend status page is UX; the middleware is the lock.

### 7.6 Preventing Cross-User Access (IDOR) ✅ (SR-006)

> **Plain English — IDOR:** "Insecure Direct Object Reference" — changing an id in a URL to read someone else's data, e.g. `/orders/123` → `/orders/124`.

**Rule:** never query by id alone for user resources. Always scope by the authenticated user:

- Buyer: `findOne({ _id: orderId, buyerId: req.user.id })`
- Seller: `findOne({ _id: listingId, sellerId: req.user.id })`
- Admin: allowed to query without the owner filter.

Return **404** (not 403) when the record is not theirs — it avoids revealing that the id exists.

### 7.7 RBAC Recommendations

| Recommendation | Reason |
|---|---|
| Put role checks in middleware, ownership checks in services | Clear separation, fewer missed checks |
| Centralise the role matrix in one constants file | Frontend and backend agree on names |
| Prefer 404 for "not yours" | Avoids leaking existence |
| Test with three real accounts | The assignment requires all three roles to work (D-005) |

---

## 8. API Request/Response Flow

### 8.1 Conventions 💡

The assignment does not mandate an API style. These conventions make the frontend predictable.

| Convention | Recommendation |
|---|---|
| Base path | `/api/v1/...` (versioning leaves room to change) |
| Success body | `{ success: true, data: ..., meta?: {...} }` |
| Error body | `{ success: false, error: { code, message, details? }, requestId }` |
| Status codes | 200/201 success, 400 validation, 401 auth, 403 role/ownership, 404 missing, 409 conflict, 429 rate limit, 500 server, 502/503 upstream |
| Dates | ISO 8601 strings |
| Money | integer minor units (e.g. paisa/cents) **or** a documented decimal convention — pick one and be consistent |

**Why an envelope:** the frontend can handle every response the same way, and errors carry a stable `code` the UI can translate into a friendly message.

### 8.2 Endpoint Map (illustrative)

| Area | Endpoints | Auth |
|---|---|---|
| Listings (public) | `GET /listings`, `GET /listings/:id`, `GET /categories` | none |
| Listings (seller) | `POST /listings`, `PATCH /listings/:id`, `DELETE /listings/:id` | approved seller |
| Listings (admin) | `GET /admin/listings`, `PATCH /admin/listings/:id/approve` | admin |
| Orders | `POST /orders`, `GET /orders` (mine), `GET /orders/:id` | user/seller |
| Order actions | `PATCH /orders/:id/ship`, `PATCH /orders/:id/deliver` | seller / buyer |
| Payments | `POST /payments/:orderId/checkout`, `POST /payments/webhook`, `GET /payments/:orderId` | user/seller, gateway, owner |
| Reviews | `POST /reviews`, `GET /reviews` (mine/public) | user/seller |
| Wishlist | `GET /wishlist`, `POST /wishlist/:listingId`, `DELETE /wishlist/:listingId` | user/seller |
| Sellers | `POST /seller-applications`, `GET /seller-applications/mine` | user |
| Admin | `PATCH /admin/seller-applications/:id`, `PATCH /admin/users/:id/ban`, `PATCH /admin/users/:id/promote` | admin |
| Analytics | `GET /analytics/admin`, `GET /analytics/seller`, `GET /analytics/user` | role-specific |
| AI | `POST /ai/chat` | ⚠️ guest allowed? see OD-09 |

### 8.3 Protected Request Lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant X as Express
    participant M as MongoDB

    C->>X: POST /api/v1/listings (Bearer JWT)
    X->>X: validate body (Zod)
    alt invalid body
        X-->>C: 400 VALIDATION_ERROR
    else valid body
        X->>X: verify JWT + load user
        alt not approved seller
            X-->>C: 403 FORBIDDEN
        else approved seller
            X->>M: insert listing (status=pending)
            M-->>X: created
            X-->>C: 201 { success, data }
        end
    end
```

### 8.4 Validation

- ✅ Validate on **both** tiers (FR-029).
- The server is the final gate: reject unknown fields, clamp page size, validate enums (`condition`, `status`), and check that `categoryId` exists.
- **Never accept** `sellerId`, `status`, `isFeatured`, or `amount` from a seller/buyer request — derive them on the server.

### 8.5 Pagination, Filtering, Sorting Contract ✅ (FR-013 … FR-016)

```text
GET /api/v1/listings
  ?q=iphone
  &category=<id>
  &condition=used
  &location=Dhaka
  &minPrice=1000&maxPrice=30000
  &sort=price_asc | price_desc | newest | popular
  &page=1&limit=12
```

Response `meta`: `{ page, limit, total, totalPages }`.

**Rules:**
- `limit` has a hard maximum (e.g. 50) to protect the database.
- Sorting uses a **whitelist** of fields (never raw user input as a sort field).
- Search uses an index; do not use unbounded regex scans on large data.

### 8.6 Idempotency and Rate Limiting 💡

- **Idempotency:** making the same request twice must not double-charge. For payments, use a unique `orderId` payment record and gateway idempotency keys.
- **Rate limiting:** apply stricter limits to `/auth/*`, `/ai/*`, and `/payments/*`. Return `429` with a friendly message.

### 8.7 CORS 💡

- Allow **exact** origins (your Vercel domain and localhost), not `*`, when credentials or sensitive endpoints are involved.
- Allow the `Authorization` header.
- If you choose cookie-based API auth (OD-05), enable credentials **and** configure `SameSite`/`Secure` correctly.
- **Why:** CORS errors are explicitly called out as a grading failure (D-005).

### 8.8 API Recommendations

| Recommendation | Reason |
|---|---|
| One response envelope | Predictable frontend error handling |
| Request IDs on every response | Fast debugging in production |
| Versioned base path | Safe future changes |
| Explicit DTOs (never return raw DB documents) | Prevents leaking passwords/NID/internal fields |

---

## 9. Payment Architecture

### 9.1 Decision Pending ⚠️ (OD-02, U-011)

✅ The assignment allows **Stripe or SSLCommerz**. It does **not** choose one, and it does not resolve the **currency** question (the AI example uses BDT; Stripe commonly settles in USD).

**Do not build checkout until this is confirmed.** The architecture below is written so either provider can slot in.

### 9.2 Provider Abstraction (why)

Define one internal interface, e.g.:

```text
PaymentProvider
  createCheckout(order) -> redirectUrl
  verifyEvent(request) -> { verified, orderId, transactionId, amount, status }
  refund(payment) -> result
```

Then implement `StripeProvider` **or** `SslcommerzProvider`. The rest of the app (orders, dashboards) never imports a provider SDK directly.

**Why:** if the decision changes late, only one file changes. It also keeps gateway-specific quirks out of business logic.

### 9.3 Order and Payment State Machines

```mermaid
stateDiagram-v2
    [*] --> pending: order created
    pending --> confirmed: payment verified
    pending --> cancelled: cancelled before payment
    confirmed --> shipped: seller ships
    shipped --> delivered: buyer confirms
    delivered --> refunded: admin refund
    confirmed --> cancelled: admin cancels
    cancelled --> [*]
    refunded --> [*]
    delivered --> [*]
```

Payment status is tracked **separately** (FR-032):

```text
unpaid → paid → refunded
   ↘ failed
```

**Why separate:** an order can be `confirmed` while a refund is later issued; collapsing the two states loses history.

### 9.4 Stripe Flow (if chosen)

```mermaid
sequenceDiagram
    participant B as Buyer
    participant X as Express
    participant M as MongoDB
    participant S as Stripe

    B->>X: POST /orders (listingId, shippingAddress)
    X->>M: read listing, use DB price
    X->>M: create order (pending / unpaid)
    X->>S: create Checkout Session (amount from DB, orderId in metadata)
    S-->>X: session URL
    X-->>B: redirect URL
    B->>S: pays on Stripe
    S-->>B: redirects to success page
    S->>X: webhook checkout.session.completed (signed)
    X->>X: verify webhook signature
    X->>M: transaction: create payment + set order paid/confirmed
    X-->>S: 200 OK
    B->>X: refetch order → confirmed
```

**Critical:** the browser redirect is **not proof of payment**. Only the verified webhook is.

### 9.5 SSLCommerz Flow (if chosen)

```text
1. Server creates an SSLCommerz session for the order (amount from DB).
2. Buyer is redirected to the hosted gateway page.
3. Gateway calls success / fail / cancel / IPN endpoints on your server.
4. Server validates the transaction with SSLCommerz's validation API (never trust query params).
5. On success: create payment (unique), set order paid + confirmed (transaction).
6. Respond so the buyer is redirected back to a result page.
```

**Same principle:** verify with the gateway's server API; do not trust the return URL parameters.

### 9.6 Security Invariants for Payments ✅ (FR-022, SR-007, SR-008)

1. **Amount comes from the database**, never from the request.
2. **Server-side verification** of every gateway response.
3. **Unique transaction id** per payment.
4. **One payment record per order** (unique index on `payments.orderId`).
5. **No payment** for `cancelled`, `refunded`, or invalid orders.
6. **No second successful payment** for an already-paid order.
7. **Webhook raw body:** mount a raw body parser for the webhook route **before** `express.json()`, or signature verification fails.
8. **Replay protection:** store processed event ids (or rely on the unique order/payment constraints).

### 9.7 Duplicate Prevention (concrete)

| Attack / bug | Defence |
|---|---|
| Buyer clicks "Pay" twice | Reuse the same pending order; unique `payments.orderId`; gateway idempotency key |
| Two tabs both pay | The second webhook hits a unique-index conflict → ignored |
| Client sends a lower price | Server ignores it; price read from `listings` |
| Webhook replayed | Signature check + unique constraints + event id check |

### 9.8 Refunds ✅ (FR-019)

- Refund is **admin-initiated** from Manage Orders/Transactions.
- Call the provider's refund API, then set `payments.status = refunded` and `orders.status = refunded` (or `paymentStatus = refunded`) inside a transaction.
- Record who initiated it and when (audit).

### 9.9 Payment Recommendations

| Recommendation | Reason |
|---|---|
| Start with a sandbox/test mode | No real money while learning |
| Store `gatewayResponse` (sanitised) | Debugging and audit |
| Never log full card data | PCI scope; you should never see it anyway |
| Show payment history in all three dashboards | Required by FR-022 |
| Poll/refetch after redirect | Webhooks can arrive a moment later |

---

## 10. AI Assistant Architecture

### 10.1 Goals and Constraints ✅ (FR-023 … FR-025, SR-009, SR-010)

- A chat assistant that recommends **real** listings and answers platform FAQs.
- **Must not invent** listings, prices, or availability.
- **All calls** go through the backend; the Gemini key never reaches the browser.

### 10.2 Flow

```mermaid
sequenceDiagram
    participant U as User chat UI
    participant X as Express
    participant M as MongoDB
    participant G as Gemini

    U->>X: POST /ai/chat { message, history }
    X->>X: rate limit + length caps
    X->>M: query approved listings using parsed filters
    M-->>X: safe listing fields
    X->>G: system prompt + user message + listing data
    G-->>X: reply text (+ referenced ids)
    X->>X: ground: drop unknown ids, attach real listings
    X-->>U: { reply, listings[] }
```

### 10.3 Retrieval Strategy 💡

| Approach | How it works | Beginner fit |
|---|---|---|
| **Deterministic retrieval (💡 recommended)** | Server extracts filters (keywords, price, location, category), queries MongoDB, then asks Gemini to phrase the answer using those listings. | Simple, predictable, cheap |
| **Function/tool calling (advanced)** | Give Gemini a `searchListings` tool; it decides when to call it. | More natural, more moving parts |

**Recommendation:** start deterministic. Add tool calling only if time allows.

### 10.4 Grounding (anti-hallucination) ✅ (SR-010)

The model is a **writer**, not a **database**. Enforce:
1. The server retrieves candidate listings.
2. The prompt says: "Use only the listings provided. If none match, say so."
3. The server validates any listing ids the model references; unknown ids are dropped.
4. The API returns **structured listings** alongside the text; the UI renders cards from the structured data, not from the model's prose.

**Why:** this makes "the AI invented a product" structurally impossible — the cards come from the database.

### 10.5 Security and Abuse Controls ✅ (SR-009)

| Control | Why |
|---|---|
| Key in server env only | Prevents theft and cost abuse |
| Auth or strict rate limit | Stops public abuse of your API quota |
| Input length cap | Prevents prompt-stuffing and huge bills |
| Treat user text as data, not instructions | Reduces prompt injection |
| No PII/NID/secrets in prompts | Privacy |
| Timeout + fallback message | Gemini outages must not break the site |
| Log request ids, not raw sensitive text | Audit without leaking |

### 10.6 Cost and Latency 💡

- Cap output tokens.
- Trim conversation history to the last N turns.
- Cache common FAQ answers (in memory or a short-lived collection).
- Show a loading indicator (FR-024) and a clear retry on failure.

### 10.7 AI Recommendations

| Recommendation | Reason |
|---|---|
| Return listing **cards** with ids | Grounded, clickable, verifiable |
| Keep prompts in one module | Easy to tune without touching routes |
| Add a "not found" honest response | Better than inventing (SR-010) |
| Monitor token usage | Avoid surprise bills |

---

## 11. Error Handling Architecture

### 11.1 Error Taxonomy

| Class | HTTP | Example | Code |
|---|---|---|---|
| Validation | 400 | missing title, bad enum | `VALIDATION_ERROR` |
| Unauthenticated | 401 | missing/expired JWT | `UNAUTHENTICATED` |
| Forbidden | 403 | wrong role, pending seller | `FORBIDDEN` |
| Not found | 404 | unknown listing / not yours | `NOT_FOUND` |
| Conflict | 409 | duplicate review, already paid | `CONFLICT` |
| Rate limited | 429 | too many AI calls | `RATE_LIMITED` |
| Payment failure | 402/502 | gateway declined/verification failed | `PAYMENT_FAILED` |
| AI unavailable | 503 | Gemini timeout | `AI_UNAVAILABLE` |
| Server | 500 | unexpected bug | `INTERNAL_ERROR` |

### 11.2 Backend Error Flow

```mermaid
flowchart TD
    A["Error thrown in controller/service"] --> B{"Is it an AppError?"}
    B -- yes --> C["Use its status + code + safe message"]
    B -- no --> D["Log full error with requestId"]
    D --> E["Return generic 500 message"]
    C --> F["Central error handler → JSON envelope"]
    E --> F
    F --> G["Client: toast / inline / page"]
```

**Rules:**
- Never send stack traces or DB errors to the client in production.
- Log enough to debug (request id, route, user id — never passwords/tokens/NID).
- Wrap async handlers so rejected promises reach the error handler.

### 11.3 Upstream Failures (payment, AI)

- **Timeouts** on every outbound call.
- **Limited retries with backoff** for transient network errors (never retry a payment *capture* blindly — check status first).
- **Graceful degradation:** if AI fails, the marketplace still works; show "assistant unavailable".
- **Webhook failures:** return non-2xx so the gateway retries, but keep processing idempotent.

### 11.4 Frontend Error Handling ✅ (FR-028)

| Error | UI |
|---|---|
| 401 | redirect to login, preserve return path |
| 403 | unauthorized page |
| 404 | not-found page |
| 400 | inline field errors from `details` |
| 429 | friendly "slow down" message |
| 5xx / network | toast + retry button |

### 11.5 Observability 💡

- Structured logs (JSON) with `requestId`, `route`, `status`, `duration`.
- Error tracking (e.g. Sentry) — optional but valuable.
- Never log: passwords, JWTs, full card data, NID images, API keys.
- Log payment transitions with order id + transaction id.

### 11.6 Error Handling Recommendations

| Recommendation | Reason |
|---|---|
| One `AppError` class | Consistent codes/messages |
| One error handler mounted last | No duplicated try/catch |
| Correlation ids | Debug production issues quickly |
| Friendly messages mapped from codes | Satisfies FR-028 without leaking internals |

---

## 12. Environment Variable Strategy

### 12.1 Principles ✅ (SR-012, D-003)

1. **Secrets live on the server only.** MongoDB URI, Better Auth secret, payment secret, Gemini key.
2. **`NEXT_PUBLIC_*` is public.** Anything prefixed this way is shipped to the browser. Never put a secret there.
3. **Validate at boot.** If a required variable is missing, fail fast with a clear message.
4. **Never commit `.env`.** Commit `.env.example` with empty values.
5. **Different values per environment** (local, preview, production).

### 12.2 Client Variables

| Variable | Public? | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | ✅ public | Canonical site URL (links, redirects) |
| `NEXT_PUBLIC_API_URL` | ✅ public | Express base URL — the dashboard's native `fetch` calls (AD-04) go directly to it |
| `BETTER_AUTH_URL` | ❌ server-only | Used by the Next.js auth handler |
| `BETTER_AUTH_SECRET` | ❌ server-only | Signs sessions/tokens |

> Because public pages can fetch Express **server-to-server** (§3.2), only the dashboard Client Components need `NEXT_PUBLIC_API_URL`; it is not a secret, just the API's public address.

### 12.3 Server Variables (Express)

| Variable | Secret? | Purpose |
|---|---|---|
| `PORT` | no | HTTP port |
| `NODE_ENV` | no | `development` / `production` |
| `CLIENT_URL` / `CORS_ORIGINS` | no | Exact allowed origins |
| `MONGODB_URI` | **yes** | Atlas connection string |
| `BETTER_AUTH_URL` | no | Where JWKS/token endpoints live |
| `BETTER_AUTH_JWKS_URL` (or derived) | no | JWKS endpoint for verification |
| `PAYMENT_PROVIDER` | no | `stripe` or `sslcommerz` (⚠️ OD-02) |
| `STRIPE_SECRET_KEY` / `SSLCOMMERZ_STORE_*` | **yes** | Gateway credentials |
| `PAYMENT_WEBHOOK_SECRET` | **yes** | Webhook signature verification |
| `GEMINI_API_KEY` | **yes** | AI provider key |
| `GEMINI_MODEL` | no | Model name |
| `CLOUDINARY_CLOUD_NAME` | no | Cloudinary account identifier (public images — AD-03) |
| `CLOUDINARY_API_KEY` | **yes** | Cloudinary API key (AD-03) |
| `CLOUDINARY_API_SECRET` | **yes** | Cloudinary API secret (AD-03) |
| NID storage credentials | **yes** | ⚠️ provider not chosen — OD-03 |
| `RATE_LIMIT_*` | no | Tuning limits |

### 12.4 Boot-Time Validation 💡

> **Plain English:** at startup, check that every required variable exists and has the right shape (e.g. `MONGODB_URI` starts with `mongodb`). If not, stop immediately with a readable error.

**Why:** a missing key discovered at 2 a.m. in production is far worse than a failed deploy with a clear message.

### 12.5 Rotation and Environments

- Keep separate Atlas databases or users for dev vs prod.
- Rotate any key that was ever committed or pasted into a chat.
- Use the hosting platform's secret manager (Vercel/Render env settings), not files in the repo.

---

## 13. Deployment Architecture

### 13.1 Topology 💡

```mermaid
flowchart LR
    U["Users"] -->|HTTPS| V["Vercel<br/>Next.js"]
    U -->|HTTPS + JWT| R["Render / Railway<br/>Express API"]
    V -->|server-to-server| R
    V --> BA["Better Auth<br/>in Next.js (AD-01)"]
    BA --> DB[("MongoDB Atlas")]
    R --> DB
    R --> P["Stripe / SSLCommerz<br/>provider + currency open (OD-02)"]
    P -->|signed webhook| R
    R --> G["Gemini API"]
    R --> S["Cloudinary<br/>public images (AD-03)"]
    R -.-> NID["NID storage<br/>pending (OD-03)"]
```

### 13.2 Hosting Choices and Why

| Piece | 💡 Suggested host | Why |
|---|---|---|
| Next.js client | **Vercel** | First-class Next.js support, preview deploys, free tier |
| Express API | **Render** or **Railway** | Simple Node hosting, env vars, free/low-cost tiers |
| Database | **MongoDB Atlas** | Managed, free tier, replica set (transactions), backups |
| Domain | Any registrar | `example.com` → Vercel, `api.example.com` → Render |

⚠️ The assignment does not mandate hosts. Any reliable host that supports Node and HTTPS is acceptable; the **deployment must work** (D-005).

### 13.3 Domains, CORS, and Cookies

- Frontend: `https://bechedaw.com` (or `*.vercel.app`).
- API: `https://api.bechedaw.com`.
- **CORS allowlist** must include the exact frontend origin(s).
- Better Auth runs in Next.js (AD-01), so the session cookie is **same-site** → simplest configuration.
- Express still needs the frontend origin(s) in its **CORS allowlist**, because dashboard clients call it directly with a Bearer token.
- Always HTTPS in production.

### 13.4 Build and Release

1. Push to GitHub.
2. Vercel builds the client; Render builds the server (auto-deploy on `main`).
3. Environment variables are set in each platform.
4. Run an index/initialisation script on deploy (💡).
5. Smoke-test: home page, login, one protected route, one payment sandbox flow.

💡 Keep `main` deployable; use branches + PRs (this also produces the required commit history, D-001).

### 13.5 Reliability: Health Checks, Cold Starts, 504s

- Expose `GET /health` returning `{ status: "ok" }`.
- **Cold starts:** free tiers sleep after inactivity; the first request can be slow → the assignment warns about **504** errors. Options: keep-alive ping, upgrade the instance, or reduce cold-start work (lazy connections).
- **404 on refresh:** ensure client-side routes are handled by Next.js (they are, by default) and the API has a JSON 404 handler.
- **CORS errors:** verify the allowlist and headers after every domain change.

### 13.6 Observability and Backups

- Platform logs (Vercel/Render) + structured app logs.
- Uptime monitor pinging `/health`.
- Error tracking (optional).
- Atlas automated backups; test a restore once.

### 13.7 Scaling Plan (beginner-friendly phases)

| Phase | What to do | Why |
|---|---|---|
| **1. MVP** | One API instance, Atlas free tier, indexes, pagination | Correct and cheap |
| **2. Harden** | Rate limits, monitoring, error tracking, backups | Production safety |
| **3. Scale** | Cache categories/featured listings; add Redis; queue emails/AI | Only when traffic demands it |

**Do not** add microservices, Kubernetes, or message queues for this assignment. The assignment rewards a **working, secure, well-designed** app, not infrastructure complexity.

### 13.8 Deployment Recommendations

| Recommendation | Reason |
|---|---|
| Test the deployed environment end-to-end | D-005 is pass/fail |
| Keep secrets in platform settings | Never in the repo |
| Use the same Node version locally and in prod | Avoid "works on my machine" |
| Document the live URL and test credentials in the README | D-002 |

---

## 14. File Uploads — Cloudinary for Public Images; NID Storage Pending ✅⚠️ (AD-03, OD-03)

✅ The assignment requires:
- **Listing images** (multiple).
- **Profile images.**
- **Seller NID/document** upload.

### 14.1 Public images — ✅ Approved: Cloudinary (AD-03)

**Decision:** **Cloudinary** stores **public product images and profile images**.

**Why Cloudinary:**
- Purpose-built image hosting with transforms (thumbnails, responsive sizes) and a CDN.
- Avoids storing files on the API server, which would be lost on redeploy.
- Simple integration from Express.

**Notes:**
- Keep the Cloudinary **API secret** on the server only (§12.3).
- Store the returned secure URL (and public id) in MongoDB (`listings.images[]`, `users.profileImage`).
- Validate file type and size on the server before upload, not only in the browser.
- The exact upload mechanism (signed upload from the browser vs. uploading through Express) is an implementation detail — choose one and document it.

### 14.2 NID documents — ⚠️ Still unresolved (OD-03)

**Decision pending.** NID documents are sensitive personal data and must be stored **privately**:
- never on a public CDN or a public Cloudinary delivery URL;
- accessible only to the applicant and authorized admins;
- encrypted at rest where the provider supports it.

Do **not** assume the provider or access mechanism. Plausible options exist (private Cloudinary with authenticated access, a private S3/R2 bucket, or another private store), but the choice must be confirmed with your mentor.

> Do not build NID upload until OD-03 is resolved.

---

## 15. Open Decisions Register

These must be confirmed **before** the related code is written. They are not assumptions and the architecture does not guess them.

**Already resolved (now approved decisions in §1.1):** OD-01 → **AD-01** (Better Auth in Next.js), OD-08 → **AD-05** (separate wishlist page), OD-11 → **AD-02** (Mongoose), and the **public-image** part of OD-03 → **AD-03** (Cloudinary).

**Still open and explicitly not decided:** the **payment gateway and currency** (OD-02), **private NID storage** (OD-03), and the **missing/eighth collection** (OD-06), plus the other items below.

| ID | Decision | Options | 💡 Recommendation | Linked |
|---|---|---|---|---|
| **OD-02** | **Payment provider + currency** — still unresolved | Stripe vs SSLCommerz; USD vs BDT | Decide with mentor; build behind an abstraction | §9.1, U-011 |
| **OD-03** | **Private NID document storage** (public images are now settled: Cloudinary, AD-03) — still unresolved | Private Cloudinary / private S3-compatible bucket / other private store | Must be private; confirm provider before building | §14.2 |
| **OD-04** | One user table vs separate `users` | Better Auth user table vs 1:1 profile | **One table** with custom fields | §5.2, U-001 |
| **OD-05** | JWT transport | Bearer header vs cookie | **Bearer** header | §6.5 |
| **OD-06** | **Missing (eighth) collection** — still unresolved | Exists vs typo | Do not invent; confirm | U-001 |
| **OD-07** | `approved` vs `active` listing status | One or two states | Define one convention | U-005 |
| **OD-09** | AI access | Guests vs logged-in only | Logged-in (or strict rate limit) | §10.5 |
| **OD-10** | Admin as buyer/reviewer | Allowed vs not | Do not guess | §7.2 |
| **OD-12** | Notification channel | Toast / in-app / email | Toast + in-app; email optional | U-008 |

---

## 16. Requirement Traceability

| Requirement group | Architecture section |
|---|---|
| FR-001 … FR-004 (auth, RBAC) | §6, §7 |
| FR-005 … FR-007 (nav, pages) | §3.3, §3.4 |
| FR-008 … FR-016 (marketplace, search) | §3.2, §5.6, §8.5 |
| FR-017 … FR-019 (dashboards) | §3.3, §3.5, §5.7, §7.2 (incl. wishlist page — AD-05, §3.3) |
| FR-020 … FR-022 (payments) | §9 |
| FR-023 … FR-025 (AI) | §10 |
| FR-026 … FR-032 (UX, rules) | §3.7, §8, §11 |
| SR-001 … SR-013 (security) | §2.3, §5, §6, §7, §9, §11, §12 |
| T-001 … T-011 (tech) | §3 – §12 |
| D-001 … D-006 (deliverables) | §12, §13 |
| W-001 … W-008 (workflows) | §5.6, §6.3, §6.6, §9.4, §10.2 |

---

## 17. Beginner Glossary

| Term | Plain-English meaning |
|---|---|
| **App Router** | Next.js's folder-based routing system (`app/`). |
| **Server Component** | Code that runs on the server and sends HTML; not interactive. |
| **Client Component** | Code that runs in the browser; can be interactive (`"use client"`). |
| **Middleware** | A checkpoint function that runs before a request handler. |
| **JWT** | A signed token proving who the caller is. |
| **JWKS** | A public list of keys used to verify JWT signatures. |
| **RBAC** | Role-Based Access Control — permissions by role. |
| **IDOR** | Changing an id in a URL to access someone else's data. |
| **ODM** | A library (Mongoose) that maps JS objects to MongoDB documents. |
| **Aggregation pipeline** | MongoDB's built-in way to compute totals/group-bys. |
| **Webhook** | A server-to-server callback from a payment provider. |
| **Idempotency** | Doing the same action twice has the same effect as once. |
| **CORS** | Browser rule controlling which sites may call your API. |
| **httpOnly cookie** | A cookie JavaScript cannot read (safer for sessions). |
| **Stateless API** | The server keeps no per-user memory between requests. |
| **Cold start** | The delay when a sleeping server wakes up. |
| **Soft delete** | Marking a record hidden instead of erasing it. |
| **`fetch`** | The browser's built-in function for making HTTP requests (no library needed). |
| **`useState`** | A React hook that stores a value (like fetched data or a loading flag) between renders. |
| **Cloudinary** | A hosted image service that stores and delivers optimised images via CDN; used here for public product/profile images (AD-03). |
| **React Hook Form** | A form library that tracks input values and errors efficiently (AD-08). |
| **Zod** | A schema library that validates data shapes and gives clear messages; used in forms and re-checked on the server (AD-08). |

---

## 18. Suggested Next Steps

1. **Confirm the open decisions** in §15 with your mentor (start with **OD-02** payment provider + currency and **OD-03** private NID storage; also OD-06 for the missing collection).
2. Read `PROJECT_REQUIREMENTS.md` §10 to understand the assignment gaps.
3. Design the database schemas using **Mongoose** (one model file per collection) — see `DATABASE_DESIGN.md` if present.
4. Define the API contract (endpoint list + request/response shapes).
5. Build in this order: Better Auth in Next.js (AD-01) → Express JWKS verification + RBAC (AD-07) → categories → listings → search → wishlist page (AD-05) → orders → payments (after OD-02) → reviews → dashboards → AI → polish.
6. Deploy early to a staging environment and test all three roles there (D-005).

---

*This is a design document. It contains no application code and does not modify the client or server source folders.*
