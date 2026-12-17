# Bechedaw.com — PROJECT REQUIREMENTS

> **Source:** `documentation/Assignment-10.pdf` (verified identical to `Assignment-10_CAT_0004.pdf`).
> This document analyzes the assignment **only**. It does not invent features. Where the assignment is missing or contradictory, the gap is recorded in **Section 10 (Unclear or Conflicting Requirements)** instead of being filled in with guesses.
>
> **How to read this document:** Requirement IDs (`FR-…`, `SR-…`, `W-…`, `T-…`, `D-…`, `O-…`, `U-…`) exist so you can reference them in commits, issues, and PRs (for example: `feat(auth): implement FR-001 registration validation`). Short "Plain English" notes explain jargon for beginners.

---

## 1. Project Overview

**Project Name:** Bechedaw.com — Community Buy & Sell Marketplace for Pre-Owned Goods

**What it is:**
A full-stack, role-based community marketplace where people buy and sell second-hand products. It replaces messy social-media buy/sell groups with a centralized, verified, searchable marketplace that has secure payments, seller verification, buyer reviews, and admin oversight.

**The problems it must solve (from the assignment):**

| Problem in informal marketplaces | Bechedaw.com's answer |
|---|---|
| No trust or verification | Verified seller system (admin approval before selling) |
| No structured search | Advanced search, filtering, and category browsing |
| No secure payment | Integrated online payment gateway |
| No analytics or accountability | Admin user management and platform analytics |

**Additional platform capabilities stated:** moderated listing approval, buyer reviews and rating-based seller trust, and an AI-powered shopping assistant.

**Platform type:** Full-stack — Next.js (App Router) client + Express.js server + MongoDB database.

---

## 2. User Roles and Permissions

The assignment states there are **three stakeholders / roles**, and RBAC (Role-Based Access Control) must strictly separate them.

> **Plain English — RBAC:** "Role-Based Access Control" means the system decides what you can do based on *who you are* (your role), not on which page you happened to open. A buyer who manually types an admin URL must still be blocked by the server.

### 2.1 Admin
- Manages the entire platform: users, sellers, listings, transactions, and analytics.
- Reviews and approves/rejects **seller applications**.
- Reviews and approves/rejects **pending listings**.
- Can **ban/unban users**, **suspend/ban sellers**, **promote a user to seller**, and **verify accounts**.
- Full CRUD on **categories**.
- Views all **orders**, **transactions**, and **reviews** platform-wide.
- Handles **refund requests**.
- Sees platform-wide statistics generated with MongoDB aggregation pipelines.
- Access: everything.

### 2.2 User (Buyer)
- Registers to browse the marketplace.
- Purchases products, saves favorites (wishlist), leaves reviews, tracks orders.
- Can apply to become a seller via the **Become a Seller** page.
- Access: public marketplace, own profile, own orders, own reviews, wishlist. **Cannot create listings.**

### 2.3 Seller
- A verified account type created **through registration or admin promotion**.
- Creates listings (each listing needs admin approval), manages inventory, handles sales.
- **Also has full buyer capabilities** (seller can buy too).
- Ships/delivers sold products and marks orders shipped/delivered.
- Access: seller dashboard + everything a buyer can do. **Cannot access admin areas.**

### 2.4 Role and status model
- Single `role` field on the user: `admin | user | seller`.
- `sellerStatus` field (`pending | approved | rejected`) is **only relevant when `role = seller`**.
- A seller account is **fully functional only when `sellerStatus = approved`**.
- Registration flow for sellers:
  1. Visitor registers and selects **"I want to Sell"**.
  2. Account is created with `role = seller` and `sellerStatus = pending`.
  3. Admin reviews and approves or rejects.
  4. On approval, the seller gains listing creation and the seller dashboard.
  5. Admin can also promote any existing user to seller at any time.
- Pending sellers **can log in** but **cannot create listings** or use seller-only APIs.

---

## 3. Functional Requirements

### 3.1 Authentication and Registration

**FR-001 — Registration**
- Fields: **name, email, password, profile image, and role selection (Buy or Sell)**.
- Selecting **Buy** → `role = user`, active immediately.
- Selecting **Sell** → `role = seller`, `sellerStatus = pending`; can log in but cannot create listings until approved.
- All required fields validated.
- **Email must be unique.**
- **Password rules: minimum 6 characters, at least one uppercase and one lowercase letter.**
- Show appropriate success and error messages.

**FR-002 — Login**
- Email + password login.
- **Google social login is listed as optional.**
- Meaningful error messages for invalid credentials.
- **Sessions must survive page reloads.**
- Secure logout.

**FR-003 — Become a Seller (upgrade for existing users)**
- A user submits an application with **business name, business description, and NID/document upload**.
- Stored in `sellerApplications` with `status = pending`.
- Admin approves or rejects.
- On approval: `role → seller`, `sellerStatus → approved`.
- On rejection: user stays a `user` and receives a rejection notification.

**FR-004 — Authentication and Authorization enforcement**
- RBAC for Admin, User, Seller.
- Unauthenticated users must not access protected routes or APIs.
- Backend APIs protected by **JWT verification middleware + role checks**.
- Users must not reach other users' resources by editing frontend routes or request payloads.
- **Pending sellers must not create listings or call seller-only APIs.**

### 3.2 Navigation and Site Structure

**FR-005 — Navbar**
- Links: **Home, Browse Listings, Categories, About Us, Contact**.
- A **search bar** for products.
- Logo + "Bechedaw.com" name.
- Logged-out: **Login** and **Register** buttons.
- Logged-in: **profile image + dropdown** containing:
  - Dashboard (role-specific)
  - My Listings (sellers only)
  - My Orders
  - Profile Settings
  - Logout
- Fully responsive with a **mobile hamburger menu**.

**FR-006 — Footer**
- Logo + short description.
- Quick navigation links.
- Links to About Us, Contact, and **Terms**.
- Contact information and social links — **use the new X logo, not the old Twitter bird**.
- Copyright information.
- **Newsletter subscription section — UI only** (no backend behavior required).

**FR-007 — Required pages**
1. Home
2. Browse Listings
3. Listing Details
4. Category
5. About Us
6. Contact
7. Login
8. Register (with Buy/Sell role selection)
9. Become a Seller (for existing users)
10. User Dashboard
11. Seller Dashboard
12. Admin Dashboard
13. 404 Not Found
14. Unauthorized Access

Private pages must be accessible **only** to authenticated users with the right role.

### 3.3 Public Marketplace

**FR-008 — Home Page**
- **Hero:** banner about buying/selling pre-owned goods; heading + description; primary CTA **"Start Selling"**; secondary CTA **"Explore Listings"**; relevant imagery; strong layout.
- **Featured Listings (dynamic):** featured *approved* listings from the database. Each card shows image, title, short description, price, category, condition badge, seller location, and a **View Details** button. Must show a **skeleton loader** while fetching and an **empty state** when there are none.
- **"How Bechedaw.com Works"** in four steps: (1) create account as Buyer or Seller, (2) list a product or browse, (3) complete a secure transaction, (4) receive the product and leave a review — with icons/illustrations.
- **Popular Categories:** interactive category cards (Electronics, Furniture, Vehicles, Books, Fashion, Home Appliances).
- **"Why Choose Bechedaw.com?":** Verified Sellers, Moderated Listings, Secure Payments, Community Reviews, AI Shopping Assistant.
- **Testimonials:** display dynamically *if available*.
- **CTA section** encouraging users to start selling.
- **Animations** via Framer Motion or Motion; smooth scrolling; hover interactions; consistent design.

**FR-009 — Browse Listings page:** listings with search/filter/sort/pagination (see FR-013 to FR-016).

**FR-010 — Listing Details page:** full listing view (images, description, price, category, condition, location, seller info) with a purchase entry point ("Buy Now").

**FR-011 — Category page:** listings filtered by category, with pagination.

**FR-012 — About Us and Contact pages:** required pages; the assignment specifies no additional behavior for them.

**FR-013 — Search:** by listing **title and description**.

**FR-014 — Filtering:** by **category**, **price range (min/max)**, **condition**, and **location**.

**FR-015 — Sorting:** price low→high, price high→low, newest, and popularity (**views**).

**FR-016 — Pagination:** required; the assignment says "minimum in 2 page" (see U-002).
- **All search, filtering, sorting, and pagination must be done by backend API queries using MongoDB query operators — never by filtering data already loaded in the browser.**

### 3.4 User (Buyer) Dashboard

Base route: `/dashboard/user`

**FR-017 — User dashboard**
- **Overview:** total orders placed, total amount spent, wishlist count, recent orders, recent reviews.
- **My Orders** (`/dashboard/user/orders`): all orders placed; show order ID, listing title, amount, payment status, order status; open order details; **download payment receipt (optional)**; mark orders delivered once received; leave reviews for delivered orders.
- **Order Details** (`/dashboard/user/orders/[id]`): listing details, seller info, amount, payment status, order timeline; **"Mark as Delivered"** after the seller ships; **"Leave a Review"** once delivered; download-receipt button for paid orders.
- **My Reviews** (`/dashboard/user/reviews`): reviews the user submitted; only delivered orders can be reviewed; **no duplicate reviews for the same order**.
- **Become a Seller** (`/dashboard/user/become-seller`): application form; show existing application status (pending/approved/rejected); if approved, redirect to seller dashboard.
- **Profile Management** (`/dashboard/user/profile`): view profile; update **name, profile image, phone, address**.

> **Note:** the assignment's list jumps from section **C** to **E** (section **D** is absent). The overview requires a **wishlist count** and the user schema has a `wishlist` array, but no explicit "My Wishlist" page/route is specified. Recorded as **U-003**.

### 3.5 Seller Dashboard

Base route: `/dashboard/seller`

**FR-018 — Seller dashboard** (only `sellerStatus = approved`; pending sellers see a **status page** instead)
- **Overview:** total listings (active, pending, sold), total orders received, total sales revenue, pending shipments, recent orders.
- **My Listings** (`/dashboard/seller/listings`): all own listings; show title, price, status, views, created date; edit and delete. **Deleting a listing with existing orders must not damage historical records.**
- **Create Listing** (`/dashboard/seller/listings/create`): title, description, category, condition, price, location, images. Saved as **pending** for admin approval.
- **Edit Listing** (`/dashboard/seller/listings/[id]/edit`): update details and images; handle listings with existing confirmed orders carefully.
- **My Sales** (`/dashboard/seller/sales`): orders received for the seller's listings; show buyer info, amount, payment status, order status; mark orders **shipped** and **delivered**.
- **My Purchases** (`/dashboard/seller/purchases`): orders the seller placed as a buyer; same features as the user's My Orders.
- **Profile Management** (`/dashboard/seller/profile`): business + personal info; update **business name, business description, contact info, profile image**.

### 3.6 Admin Dashboard

Base route: `/dashboard/admin`

**FR-019 — Admin dashboard**
- **Overview:** total users, total sellers (pending + approved), total listings (active, pending, sold), total orders, total revenue, monthly listing and order trends. **Statistics must be produced with MongoDB aggregation pipelines.**
- **Manage Users** (`/dashboard/admin/users`): all `user` accounts; search by name/email; view details and their orders; **ban/unban**; **promote to seller**.
- **Manage Sellers** (`/dashboard/admin/sellers`): all seller accounts; filter by `sellerStatus`; review pending applications; **approve/reject**; **suspend/ban** approved sellers; view each seller's listings and sales.
- **Manage Listings** (`/dashboard/admin/listings`): all listings; search/filter/sort; **approve/reject** pending; **feature/unfeature**; remove inappropriate listings.
- **Manage Categories** (`/dashboard/admin/categories`): full CRUD (name, description, image, isActive). **Cannot delete a category that still has listings.**
- **Manage Orders** (`/dashboard/admin/orders`): all orders; search by order ID or user; filter by status, payment status, date; view details; **handle refunds**.
- **Manage Transactions** (`/dashboard/admin/transactions`): all payments; show transaction ID, order ID, buyer, seller, amount, method, status; monitor platform revenue.
- **Manage Reviews** (`/dashboard/admin/reviews`): all reviews; **remove abusive/fraudulent** reviews.

> **Note:** the assignment's list jumps from section **G** to **I** (section **H** is absent). Recorded as **U-004**.

### 3.7 Payments

**FR-020 — Gateway:** integrate **Stripe or SSLCommerz**.

**FR-021 — Payment workflow (end to end)**
1. Buyer clicks **Buy Now** on a listing.
2. Redirected to checkout; confirms shipping details.
3. Redirected to the payment gateway.
4. Gateway returns to the **backend callback route**.
5. Backend **verifies the payment server-side**.
6. A `payments` record is created with a **unique transaction ID**.
7. The order is updated to `paymentStatus: paid`, `status: confirmed`.
8. Seller sees the order in their dashboard.
9. Seller ships/delivers and marks the order **shipped**.
10. Buyer marks the order **delivered**.
11. Buyer can now **leave a review**.

**FR-022 — Payment rules**
- Store transactions in `payments`; unique transaction ID per payment.
- Payment statuses: `pending | paid | failed | refunded`.
- **Prevent duplicate payment processing** for the same order.
- **Verify all gateway responses on the backend**; update payment status **only** after successful verification.
- Payment history visible in **user, seller, and admin** dashboards.
- **Never trust a frontend-supplied amount** — the backend reads the amount from the database.
- Cannot start payment for **cancelled or invalid** orders.
- **No multiple successful payments** against the same order.

### 3.8 AI Shopping Assistant (Challenge 1 — Mandatory)

**FR-023 — Bechedaw Assistant**
- A conversational assistant named **"Bechedaw Assistant"** that helps users discover products, understand listings, and answer platform questions.
- Default provider: **Google Gemini API**; other providers (OpenAI, Anthropic) allowed.
- **Mandatory** — the assignment says every student must implement it.

**FR-024 — Required AI behavior**
- Chat interface on the frontend.
- Understand natural requests such as *"I need a used iPhone under 30,000 BDT in Dhaka"*.
- Recommend suitable listings **from real platform data**.
- Suggest categories; explain conditions, pricing, and buying/selling processes.
- Answer FAQs about buying, selling, payments, reviews.
- **Must not invent listings, prices, or availability.**
- Loading indicators in the chat.
- Handle API errors gracefully.

**FR-025 — AI security**
- AI API keys live **only** in backend environment variables.
- **All AI calls go through the backend.**
- The assistant receives **only data that is safe to expose**.

### 3.9 Cross-cutting UX Requirements

**FR-026 — Notifications**
- Toasts for successful/failed operations.
- Notify sellers when a listing is **approved or rejected**.
- Notify users when a seller application is **approved or rejected**.
- Notify sellers when an **order is placed**.
- Notify buyers when **payment succeeds**.
- Show order-status updates in the dashboard.

**FR-027 — Loading states**
- Skeleton loaders or spinners while fetching.
- Loading states during **authentication, listing creation, and payment processing**.
- **No blank screens** while loading.

**FR-028 — Error pages**
- Custom **404** page.
- Meaningful **Unauthorized** page.
- Friendly messages when API calls fail.
- A button to return home.

**FR-029 — Form validation**
- Validate every form on **frontend and backend**.
- Clear validation messages.
- Validate price, images, and category for listings.
- **Prices must not be manipulable from the frontend.**

**FR-030 — Visual design**
- Unique visual identity; professional marketplace palette; consistent typography, spacing, buttons, navbar logo, and headings.
- Grid layouts with equal image dimensions; cards equal in height/width.
- High-quality relevant imagery; avoid excessive gradients/animations/clutter; consistent radius/shadows/spacing; responsive everywhere.
- **New X logo** (not the old Twitter bird); hover effects and interaction feedback.

**FR-031 — Dashboard UI**
- Responsive sidebar/navigation; consistent theme across all three dashboards; full-width layout; charts/graphs; profile section in the header; consistent tables/cards; search & filter areas; empty and loading states; **confirmation dialogs** for destructive actions (delete listing, cancel order).

**FR-032 — Business rules**
- Order status flow: `pending → confirmed → shipped → delivered` or `cancelled/refunded`.
- **Payment status is tracked separately from order status.**
- A review is allowed **only for a delivered order** and **only once per order**.
- Admin can ban users, suspend sellers, verify accounts, and manage all listings.
- **Prevent duplicate payments, duplicate reviews, and unauthorized actions at every level.**

---

## 4. Security Requirements

> **Plain English — JWT:** a signed token the server issues at login. The client sends it with requests; the server checks the signature to trust who the caller is. "JWT verification middleware" is code that runs on every protected request and rejects requests with missing/invalid tokens.

**SR-001 — Password security**
- Minimum 6 characters, at least one uppercase and one lowercase.
- Passwords stored hashed (never plain text).

**SR-002 — Session security**
- Sessions survive reloads; logout is secure and invalidates the session.

**SR-003 — Unique accounts:** email uniqueness enforced.

**SR-004 — RBAC enforcement**
- Roles strictly separated; protected routes/APIs reject unauthorized users.
- Backend JWT verification + role middleware on protected endpoints.
- Frontend route hiding is **not** sufficient — the server must enforce.

**SR-005 — Pending-seller lockdown**
- Pending sellers cannot create listings or call seller-only APIs.
- Only `sellerStatus = approved` reaches the seller dashboard.

**SR-006 — Resource ownership**
- Users cannot read/modify other users' or sellers' resources by changing URLs or request bodies.

**SR-007 — Payment security**
- Server-side verification of every gateway response.
- Amount read from the database, never from the client.
- No payment for cancelled/invalid orders; no duplicate successful payments.

**SR-008 — Transaction integrity:** unique transaction IDs; consistent payment statuses.

**SR-009 — AI key protection:** keys only in backend env vars; all AI traffic via backend; only safe data sent to the model.

**SR-010 — No fabricated AI data:** the assistant must not invent listings/prices/availability.

**SR-011 — Input validation:** validate on both tiers; guard against common web attacks.

**SR-012 — Secrets and environment configuration**
- Frontend configuration keys secured via environment variables.
- MongoDB credentials and third-party API keys secured via environment variables.
- **Important nuance:** anything in a Next.js frontend is public. Only non-secret values may be `NEXT_PUBLIC_*`; real secrets stay on the server.

**SR-013 — Production correctness**
- No CORS/404/504 errors in production.
- Refresh on any route must not error.
- Logged-in users refreshing a private route must **not** be bounced to login.
- Auth and authorization must work in production for all three roles.
- Payments must work in the deployed environment.

---

## 5. Workflows

**W-001 — Registration / onboarding**
Visit → Register → choose Buy or Sell → validate → create account → (Buy: active now | Sell: pending approval) → success message → login.

**W-002 — Become a Seller (upgrade)**
User → Become a Seller → submit business info + NID/document → `sellerApplications` = pending → admin reviews → approve (role=seller, status=approved) or reject (stays user, notified) → status shown in dashboard.

**W-003 — Listing creation and approval**
Approved seller → Create Listing → save as `pending` → admin reviews → approve (visible publicly) or reject (seller notified).

**W-004 — Purchase and payment**
Browse/search → Listing Details → Buy Now → checkout (shipping details) → gateway → backend callback → server-side verification → `payments` record (unique txn ID) → order `paid` + `confirmed` → seller ships → buyer marks delivered → buyer reviews.

**W-005 — Review**
Delivered order → Leave a Review → rating 1–5 + comment → stored against the order → one review per order → admin may remove abusive reviews.

**W-006 — Admin moderation**
- **Seller applications:** filter pending → approve/reject.
- **Listings:** approve/reject, feature/unfeature, remove inappropriate.
- **Users:** search → view → ban/unban → promote to seller.
- **Sellers:** filter by status → suspend/ban → inspect listings/sales.
- **Categories:** CRUD; block deletion when listings exist.
- **Orders/transactions:** search/filter → inspect → handle refunds.
- **Reviews:** review → remove abusive/fraudulent.

**W-007 — Session persistence on reload**
Logged-in user refreshes a private route → token re-validated → dashboard loads for the correct role → **no redirect to login**.

**W-008 — AI-assisted discovery**
User opens assistant → describes need → backend calls AI with safe platform data → assistant recommends real listings/categories and answers FAQs → loading indicator → graceful error handling.

---

## 6. Technical Requirements

**T-001 — Frontend stack**
- Next.js (App Router)
- HeroUI / DaisyUI / ShadCN UI
- TypeScript or JavaScript
- Tailwind CSS
- Framer Motion or Motion
- BetterAuth (with MongoDB adapter) for authentication

**T-002 — Backend stack**
- Express.js
- MongoDB
- TypeScript or JavaScript
- **Modular pattern** (organize code by feature/module, e.g., `modules/user`, `modules/listing`, each with route/controller/service/model).

**T-003 — Authentication architecture**
- BetterAuth + MongoDB adapter; JWT-based tokens (BetterAuth JWT plugin).
- JWT verification middleware compatible with BetterAuth on Express.
- Role middleware for Admin / User / Seller; pending-seller guard.
- **Reference:** BetterAuth JWT plugin docs.

**T-004 — Database collections (as listed in the assignment)**
The assignment says "**8 MongoDB collections**" but lists only **7** (numbering goes 1–6, then 8). Listed below exactly as given; the missing #7 is flagged in **U-001**.

1. **users** — `_id, name, email, password, profileImage, phone, address, role (admin|user|seller), sellerStatus (pending|approved|rejected; only for sellers), businessName, businessDescription, isBanned, wishlist[], createdAt, updatedAt`
2. **categories** — `_id, name, description, image, isActive, createdAt`
3. **listings** — `_id, title, description, images[], price, categoryId, condition (new|like-new|used|refurbished), location, sellerId, status (pending|approved|rejected|sold|active), isFeatured, views, createdAt, updatedAt`
4. **orders** — `_id, buyerId, sellerId, listingId, amount, status (pending|confirmed|shipped|delivered|cancelled|refunded), paymentStatus (unpaid|paid|failed|refunded), shippingAddress, createdAt, updatedAt`
5. **payments** — `_id, orderId, transactionId (unique), amount, method, status (pending|paid|failed|refunded), gatewayResponse, createdAt`
6. **reviews** — `_id, orderId (unique), reviewerId, sellerId, listingId, rating (1–5), comment, createdAt`
7. **sellerApplications** — `_id, userId, businessName, businessDescription, nidOrDocument, status (pending|approved|rejected), reviewedBy, reviewedAt, createdAt`

**Relationships stated:** users own listings; listings belong to categories; orders reference buyer + seller + listing; payments reference an order; reviews reference a completed order. `sellerApplications` exists as its own collection to keep the approval workflow clean and auditable.

**T-005 — API behavior**
- Search/filter/sort/pagination implemented with MongoDB query operators in backend endpoints.
- Analytics implemented with MongoDB **aggregation pipelines**.
- Payment callback/verification routes on the backend.
- AI requests proxied through the backend.

**T-006 — Analytics (Challenge 4)**
- Total listings, orders, and revenue **per seller**.
- Monthly revenue trends.
- Distribution of listing statuses (active, pending, sold).
- Most popular categories by listing count.
- Monthly order trends.
- Platform-wide stats for the admin dashboard.
- Pending seller application counts and approval trends.
- Must use operators such as `$match, $group, $project, $lookup, $sort`.
- **All computed on the backend** — never in the browser.

> **Plain English — aggregation pipeline:** MongoDB's way of computing summaries (totals, averages, group-bys) inside the database. `$group` = "group rows and compute", `$lookup` = "join another collection", `$match` = "filter", `$sort` = "order".

**T-007 — Responsiveness:** works on mobile, tablet, desktop; dashboard tables usable on small screens; forms/cards/charts/nav adapt.

**T-008 — Performance/UX:** skeleton/spinner loading states; no blank screens; efficient queries.

**T-009 — Error handling:** custom 404 + unauthorized pages; friendly API-error messages; refresh-safe routes; auth re-check on load.

**T-010 — Payment integration:** Stripe **or** SSLCommerz; server-side verification; unique transaction IDs; separate payment/order status; duplicate-payment prevention.

**T-011 — AI integration:** Gemini (default) or another provider; keys backend-only; backend-proxied calls; safe data exposure; graceful errors.

---

## 7. Deliverables and Grading Requirements

These are pass/fail conditions in the assignment, not optional polish.

**D-001 — Commit history**
- **At least 20 meaningful client-side commits** and **12 meaningful server-side commits**.
- Descriptive commit messages.

**D-002 — README**
Must include: project name, purpose, **live URL**, key features, **test credentials for all three roles**, and **npm packages used**.

**D-003 — Environment variables**
- Frontend config keys secured via environment variables.
- MongoDB credentials and third-party API keys secured via environment variables.

**D-004 — Design quality**
- Professional, recruiter-attracting design; correct color contrast, alignment, spacing, consistency.
- No generic look; unique visual identity.
- **Copying a previous module/session/assignment design → 0 marks.**

**D-005 — Deployment**
- A broken deployment → **0 marks**.
- Server must work in production with **no CORS, 404, or 504** errors.
- Live link must load without errors.
- Refreshing any route must not error.
- Logged-in users must not be sent to login when refreshing a private route.
- Auth/authz must work in production for all three roles.
- Payments must work in the deployed environment.

**D-006 — Submission**
- Admin email
- Admin password
- Live site link
- GitHub repository (server)
- GitHub repository (client)

---

## 8. Optional Requirements (for distinction — no marks)

Add **2–5** of these to stand out:

- **O-001** Real-time messaging: in-app buyer↔seller chat on a listing.
- **O-002** Wishlist / Save for Later: save favorites; extend with **price-drop notifications**.
- **O-003** PDF invoice/receipt generation for successful orders.
- **O-004** Featured listings: sellers can promote a listing for visibility.
- **O-005** Email notifications: order confirmations, payment success, listing approvals, seller application decisions.

---

## 9. Design References (from the assignment)

- Marketplace references: Bikroy, OLX, eBay, Facebook Marketplace — study listing presentation, category structure, and UX; **do not copy layouts**.
- Asset/UI resources: uiverse.io, devmeetsdevs.com, the UX Collective free-resources collection, ThemeForest, CodeCanyon.
- AI docs: Google Gemini API documentation.
- Auth docs: BetterAuth JWT plugin documentation.

---

## 10. Unclear or Conflicting Requirements

These are **gaps in the assignment**, recorded so they get an explicit decision rather than a silent guess.

**U-001 — "8 collections" but only 7 listed.**
The assignment says 8 MongoDB collections but numbers them 1–6 then **8** (`sellerApplications`); collection **#7 is absent**. Do not invent it. Decide with your mentor whether a 7th collection is intended (e.g., notifications) or whether it is a typo.

**U-002 — "Implement pagination. ( Minimum in 2 page)".**
Wording is garbled. Working interpretation: pagination must exist and produce **at least 2 pages** of results. Page size is unspecified.

**U-003 — Missing User dashboard section "D" and no wishlist page.**
Sections go A, B, C, **E**, F, G. Section **D** is missing. The overview counts a **wishlist** and the user schema has `wishlist[]`, but no "My Wishlist" route is defined. Decide whether to add a wishlist page (natural home for section D).

**U-004 — Missing Admin dashboard section "H".**
Sections go A–G, **I**. Section **H** is absent. Do not invent its scope.

**U-005 — `listings.status` includes both `approved` and `active`.**
The enum is `pending | approved | rejected | sold | active`, yet dashboards count "active, pending, sold". The difference between `approved` and `active` is undefined. Pick one convention and document it.

**U-006 — Seller registration vs. `sellerApplications` data mismatch.**
Registration collects only name/email/password/image/role, but `sellerApplications` requires business name, description, and NID/document. The flow says the admin reviews "the seller application" after Sell-registration. It is unclear whether Sell-registration must also collect business/NID data or whether a separate application is created later. Needs a decision.

**U-007 — Admin "promote to seller" and `sellerStatus`.**
The assignment says admin can promote a user to seller at any time, but does not state the resulting `sellerStatus`. Presumably `approved`, but it is not written.

**U-008 — Notification delivery mechanism.**
"Notifications" are required (toasts, approval/rejection notices, order notices), but no channel (toast vs. persistent in-app vs. email) or storage is specified. Email is listed only as an *optional* feature. Decide what is required vs. optional.

**U-009 — Password policy vs. BetterAuth defaults.**
The requirement is **minimum 6 characters**. BetterAuth's default minimum password length is commonly 8; if so, it must be configured down to 6 to match the assignment. Verify in the BetterAuth version you use.

**U-010 — Google login "optional" ambiguity.**
"Implement Google social login (optional)" can mean (a) optional to build, or (b) available as an optional method. Treat as an optional extra, not a blocker.

**U-011 — Payment gateway and currency.**
"Stripe **or** SSLCommerz" — either is acceptable. The AI example uses **BDT**, but Stripe primarily settles in USD; SSLCommerz is Bangladesh-oriented. Decide the gateway and currency before building checkout.

**U-012 — "Featured listings" appears twice.**
Home page requires dynamically displaying **featured** listings, and admin can feature/unfeature them, while the optional list also offers "Featured Listings: sellers can promote a listing." Clarify whether seller-paid promotion is required or only admin featuring.

**U-013 — `views` increment behavior.**
Popularity sorting uses `views`, and `views` is a listing field, but when/how views increment (per page load? unique visitor?) is unspecified.

**U-014 — Contact page behavior.**
A Contact page is required but no form, validation, or delivery behavior is described. Treat as a static page unless your mentor says otherwise.

**U-015 — "Download payment receipt (optional)".**
Receipt download is optional; PDF invoice generation is also optional (O-003). If implemented, confirm it is PDF and available for paid orders only.

**U-016 — "Newsletter (UI only)".**
Explicitly UI-only — do not build backend subscription logic unless you choose to.

---

## 11. Requirement Index

| Area | IDs |
|---|---|
| Functional | FR-001 … FR-032 |
| Security | SR-001 … SR-013 |
| Workflows | W-001 … W-008 |
| Technical | T-001 … T-011 |
| Deliverables/Grading | D-001 … D-006 |
| Optional | O-001 … O-005 |
| Unclear/Conflicting | U-001 … U-016 |

**Assignment-specific numeric targets to remember**

- Roles: **3** (Admin, User, Seller)
- Collections listed: **7** (assignment claims 8 — see U-001)
- Minimum commits: **20 client / 12 server**
- Optional features: **2–5**
- Pagination: **at least 2 pages**

---

*Prepared from the assignment PDF for planning purposes. Where this document and the PDF disagree, the PDF wins.*
