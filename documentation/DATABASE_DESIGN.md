# Bechedaw.com — DATABASE DESIGN

> **Companion to:** `documentation/PROJECT_REQUIREMENTS.md`, `documentation/SYSTEM_ARCHITECTURE.md`, and `documentation/Assignment-10.pdf`.
>
> **Stage 3 design document.** It explains the MongoDB database using **Mongoose** (AD-02). It is a design document only: it contains **no application code**, installs no packages, and does not modify `bechedaw-client/` or `bechedaw-server/`.

**How to read the tags:**

| Tag | Meaning |
|---|---|
| ✅ **Assignment** | A collection, field, or rule that is explicitly listed in the assignment PDF (see T-004 and the assignment's Data Design section). |
| 💡 **Recommendation** | A good practice suggested by the architect. The assignment does not require it. Confirm with your mentor before treating it as fixed. |
| ⚠️ **Open decision** | The assignment is silent, contradictory, or the team has not decided yet. **Do not silently assume an answer.** |

**Where the collection list comes from:** the assignment says "8 MongoDB collections" but only lists **7** — numbered 1–6 and then **8** (`sellerApplications`). Collection **#7 is absent** (U-001, OD-06). This document designs the 7 listed collections, adds the auth tables required by Better Auth (AD-01/AD-02), and marks the eighth collection as **unresolved**. Nothing is invented to fill the gap.

---

## 1. Collection Inventory

### 1.1 Collections required by the assignment (T-004 / Data Design)

| PDF number | Collection | Purpose (from the assignment) | Status in this document |
|---|---|---|---|
| 1 | `users` | All platform accounts (admin, user, seller) | Designed in §4 |
| 2 | `categories` | Product categories such as Electronics, Furniture, Vehicles, Books, Fashion, Home Appliances | Designed in §5 |
| 3 | `listings` | Each product listing created by sellers | Designed in §6 |
| 4 | `orders` | Purchase orders placed by buyers | Designed in §7 |
| 5 | `payments` | Payment transaction records for each order | Designed in §8 |
| 6 | `reviews` | Buyer feedback for completed orders | Designed in §10 |
| **7** | **Missing — unresolved** | Not listed in the PDF at all | ⚠️ **Not designed / not invented** (U-001, OD-06) |
| 8 | `sellerApplications` | Seller registration requests awaiting admin approval | Designed in §11 |

> ⚠️ **The eighth-collection issue (U-001, OD-06):** the PDF claims 8 collections but only provides 7 definitions. It is **not** known whether #7 is a typo or an intended collection (for example notifications). Do not create or name a collection for #7 until your mentor confirms. The notification proposal in §13 is a **recommendation only** and is **not** claimed to be collection #7.

### 1.2 Collections required by approved architecture decisions

| Collection (conceptual name) | Owner | Why it exists | Decided? |
|---|---|---|---|
| `users` (shared) | Better Auth **and** Express Mongoose | Better Auth runs inside Next.js (AD-01) and uses the native MongoDB adapter; Express uses Mongoose (AD-02). Both connect to the **same Atlas database**. | ✅ **OD-04 APPROVED / CLOSED** — one shared `users` collection; technical adapter/naming/id compatibility verified during implementation (§4.4) |
| `session` / `sessions` | Better Auth only | Keeps users logged in across reloads (SR-002, W-007) | ✅ Required by Better Auth (exact name is version-dependent) |
| `account` / `accounts` | Better Auth only | Stores login methods, including the **hashed** password for email/password login (SR-001) | ✅ Required by Better Auth (exact name is version-dependent) |
| `verification` / `verifications` | Better Auth only | Temporary verification tokens (for example email verification or password reset) | ✅ Created by Better Auth when those features are enabled |

> **Exact Better Auth collection and field names depend on your installed Better Auth version and adapter configuration.** Treat the names above as conceptual. Confirm them in the docs for your version before writing models. The important design point: **Better Auth owns identity and credentials; Express owns marketplace data; both share one identity per person.**

### 1.3 Recommendation only — not required by the assignment

| Collection (proposed) | Status | Note |
|---|---|---|
| `notifications` | 💡 Recommendation only — pending OD-12 / U-008 | Only if the team chooses **persistent in-app notifications**. Toasts need no collection. This is **not** collection #7. See §13. |

### 1.4 Not designed (no requirement or explicitly unresolved)

| Feature | Why no collection is designed |
|---|---|
| Chat / real-time messaging (O-001) | Optional feature; no requirement selected. Do not build tables for it now. |
| Email delivery log (O-005) | Email is optional and the notification channel is unresolved (OD-12). |
| AI conversation history | The assignment requires AI chat behavior (FR-023 … FR-025) but does not require storing chat history. Do not invent a collection. |
| Newsletter subscribers | Explicitly **UI only** (U-016). Do not build backend storage. |
| Price-drop tracking (O-002) | Optional extension of wishlist; see §12 for the caveat. |

### 1.5 Approved architecture decisions that shape the database

| Decision | Effect on this database design |
|---|---|
| **AD-01** Better Auth lives in Next.js | Next.js owns auth collections; Express does not host login or signup. |
| **AD-02** Express uses Mongoose; Better Auth uses native adapter | Two clients, one database. They share **one `users` collection** (OD-04 approved) so no person has two identity records. |
| **AD-03** Cloudinary stores public product/profile images; private NID storage open | `listings.images[]` and `users.profileImage` store public image URLs. `sellerApplications.nidOrDocument` must store a **private** reference only; provider unresolved (OD-03). |
| **AD-04** Native `fetch` + `useState` | No direct schema effect; backend endpoints must return predictable paginated shapes. |
| **AD-05** Separate wishlist page | `users.wishlist[]` is the single embedded source for the wishlist page; see §12. Its non-unique multikey index is deferred until a reverse lookup is actually slow (§4.5). |
| **AD-06** Express.js + TypeScript | Mongoose models live in Express modules; TypeScript types mirror schemas conceptually. |
| **AD-07** Express verifies JWT via JWKS and reloads the user | Express reads the current user document on protected requests to get **current** `role`, `sellerStatus`, `isBanned`. The JWT subject (`sub`) must map to the same user id Express queries — **compatibility must be verified** before coding (see §4.4). |
| **AD-08** React Hook Form + Zod on client; Zod on server | Database validation (Mongoose + unique indexes) is the **last line of defense** after Zod validation; business rules stay in services. |

> **Approved decisions (AD) are not the same as unresolved database decisions (OD).** AD-01 (Better Auth runs in Next.js), AD-02 (Express uses Mongoose, Better Auth uses the native MongoDB adapter), and AD-07 (Express verifies JWTs and reloads the user) are **approved**. Two database decisions are now also **approved and closed**:
> - **OD-04 — CLOSED:** **one shared `users` collection** for Better Auth and Express/Mongoose. The separate-user-collection alternative is removed.
> - **OD-07 — CLOSED:** `listings.status` has **exactly four values** — `pending`, `approved`, `rejected`, `sold`; there is no `active` listing status.
>
> **Still genuinely open (do not silently assume):**
> - **OD-02** — payment gateway and currency;
> - **OD-03** — private NID/document storage;
> - **OD-05** — JWT transport;
> - **OD-06** — the missing eighth assignment collection;
> - **OD-09** — AI guest access;
> - **OD-10** — admin as buyer/reviewer;
> - **OD-12** — notification channel;
> - plus **U-006, U-007, U-013**, timer/attempt-cap and rejected-listing resubmission policy details.
>
> Where a section makes a non-approved recommendation (for example the optional `notifications` collection in §13), it is tagged 💡 and remains **pending mentor confirmation**. See §18 for the full register.

---

## 2. Mongoose Conventions Used in This Document

### 2.1 What the words mean

| Term | Plain-English meaning |
|---|---|
| **MongoDB database** | The whole filing cabinet for Bechedaw.com. |
| **Collection** | One drawer in the cabinet (for example, all listings). Similar to a table in SQL. |
| **Document** | One record inside a collection (for example, one listing). Similar to a row. |
| **Schema (Mongoose)** | The written shape and validation rules for documents in one collection. |
| **Model (Mongoose)** | The tool Express uses to query and save documents of one collection. |
| **ODM** | Object Data Modeling library — Mongoose. It maps JavaScript/TypeScript objects to MongoDB documents. |
| **`_id` / ObjectId** | MongoDB's automatic unique identifier for every document. |
| **Reference** | Storing another document's `_id` (plus Mongoose `ref`) instead of copying the whole document. |
| **`populate`** | Mongoose helper that replaces a stored `_id` with the referenced document when reading. |
| **`timestamps`** | A Mongoose option that automatically maintains `createdAt` and `updatedAt`. |

### 2.2 Money convention — ✅ Approved: integer minor units for storage

**What is approved vs open:** **integer minor units are the approved storage convention** for every money field: `listings.price`, `orders.amount`, `payments.amount`, and every `payments.paymentAttempts[].amount`. The **payment gateway and currency remain unresolved (OD-02)** — the currency is not chosen here, and no USD, BDT, Stripe, or SSLCommerz assumption is made.

**Approved convention: store money as integer minor units in a Mongoose `Number`.** Every money field uses the **same** convention: a whole number, no decimal point, no floating-point values. Validation requires a non-negative safe integer (price/payment amounts strictly `> 0`).

**Illustrative examples (assuming a currency whose minor unit has exponent 2, such as BDT or USD):**

| Real-world price | Stored value (`Number`, integer minor units) | Why |
|---|---|---|
| ৳1,500.00 (1,500 taka, 0 poisha) | `150000` | 1 taka = 100 poisha; 1,500 × 100 = 150,000 |
| ৳1,500.50 (1,500 taka, 50 poisha) | `150050` | 1,500 × 100 + 50 = 150,050 |
| $25.99 (if USD is chosen instead) | `2599` | 1 dollar = 100 cents; 25 × 100 + 99 = 2,599 |

> ⚠️ The examples only illustrate the arithmetic for a currency with a 2-decimal minor unit. **Do not decide USD or BDT now — OD-02 remains open.** Once the currency is chosen, record the ISO currency code in the `currency` fields on orders, payments, and attempts so old records stay unambiguous.

**Minor-unit exponent is currency-dependent (OD-02 remains open):** integer minor units are approved for storage, but the conversion factor between major and minor units and the number of decimal places shown to users depend on the **currency selected under OD-02** (the currency's ISO 4217 minor-unit exponent). Many currencies use exponent 2 (factor 100), but some use exponent 0 or 3. **Do not assume every currency is converted or formatted by dividing/multiplying by 100 or by showing two decimal places.** Once OD-02 selects a currency, record its exponent in one shared money utility and test conversion/display against it.

**Why not decimals?** Computers store `0.1` as an approximation; adding prices or splitting refunds can produce `1500.4999999999998` and break reconciliation. Whole numbers eliminate that class of bug.

**Conversion rules (server-side only):**
- **Database and API:** use integer minor units consistently. The frontend formats them for display by converting from minor units using the **selected currency's minor-unit exponent** (not necessarily dividing by 100) and applying the correct currency symbol/locale formatting — formatting happens at the edge, never stored. **Do not implement currency-specific conversion/display until OD-02 is resolved.**
- **Payment gateway boundary:** the payment adapter converts between minor units and whatever the chosen gateway/currency expects (some gateways take minor units, some take decimal strings; the exponent depends on the selected currency). This conversion happens **only** inside the provider adapter, only on the server, and is tested against the sandbox once OD-02 is resolved. ⚠️ Do not write conversion logic until the gateway is chosen.
- **Equality:** `orders.amount` (snapshot from `listings.price`) and the successful `payments.amount` must be **exactly equal integers**. No rounding tolerance.
- **No mixed currencies:** never sum amounts from different currencies; analytics totals assume one platform currency (OD-02).

### 2.3 Data types used in the field tables

| Type shown | Mongoose type | What it stores |
|---|---|---|
| `ObjectId` | `Schema.Types.ObjectId` | A 12-byte MongoDB id; usually a reference to another collection (declared with `ref`). |
| `String` | `String` | Text. We use `trim` and length limits where sensible. |
| `Number` | `Number` | Numeric value. For money: integer minor units (see §2.2); for rating/views: whole numbers. |
| `Boolean` | `Boolean` | `true` / `false`. |
| `Date` | `Date` | Timestamp; stored internally as UTC. |
| `[String]` | `[String]` | Array of text (for example image URLs). |
| `[ObjectId]` | `[Schema.Types.ObjectId]` | Array of references (for example wishlist listing ids). |
| `Mixed` | `Schema.Types.Mixed` | Free-form object whose shape is not fixed yet (for example sanitized gateway payload). Use sparingly and sanitize. |

**Date/time:** all timestamps are stored in UTC. `createdAt` and `updatedAt` are maintained automatically by Mongoose `timestamps`. Where the assignment lists only `createdAt`, adding `updatedAt` is marked 💡 recommendation.

### 2.4 Database vs application validation — three layers

| Layer | What it catches | What it **cannot** catch |
|---|---|---|
| **Zod on Express** (AD-08) | Missing/invalid request fields, wrong types, bad enums, caps | Database state, concurrency, direct DB mistakes |
| **Mongoose schema validation** | Required fields, enums, min/max, string length, custom format rules | Whether a referenced `_id` actually exists; cross-document business rules; race conditions |
| **MongoDB unique indexes and transactions** | Duplicate email, duplicate payment, duplicate review, concurrent writes | Business meaning (for example "order must be delivered before review") |
| **Service layer (Express)** | Ownership, role rules, allowed status transitions, cross-document checks, snapshots | — (it is the enforcement point for business rules) |

> **Plain English:** Mongoose validation is like a form-checker at the door of one collection. It does not know about other collections, and two requests arriving at the same instant can both pass the check. **Unique indexes** are the final lock in the database, and **transactions** keep multiple writes consistent.
>
> ⚠️ **Array caveat:** a unique **multikey** index only enforces uniqueness across separate documents, not between repeated elements inside one document's array. Duplicate `attemptId` / non-empty `transactionId` values inside the same `paymentAttempts[]` therefore also need Mongoose custom validation + service checks (§8.2, §8.5).

### 2.5 ObjectId references and "no foreign keys"

MongoDB does **not** enforce foreign keys. A document can store an `ObjectId` that points to a deleted or nonexistent document unless the application prevents it.

**Our rules:**
1. Store references as `ObjectId` with the correct Mongoose `ref`.
2. Validate the referenced document exists **in the service** before creating/updating (for example, category must exist before creating a listing).
3. Index reference fields that are queried often (`sellerId`, `buyerId`, `orderId`, `listingId`).
4. Prefer **banning** users over deleting them; preserve order and payment history.
5. Apply **delete guards** (for example, block deleting a category that still has listings — FR-019).
6. When a referenced record may change or disappear (listing title/image/price), store a **snapshot** in historical records (recommended for orders; see §7 and §17).

---

## 3. Relationships and ER Diagrams

### 3.1 Core marketplace ER diagram

> This diagram shows the **approved baseline** schema. Fields shown are the key ones; every field is defined in the collection sections. `categories.name` uniqueness is a recommendation (see §5).

```mermaid
erDiagram
    USERS ||--o{ LISTINGS : "sells / owns"
    CATEGORIES ||--o{ LISTINGS : "classifies"
    USERS ||--o{ ORDERS : "places as buyer"
    USERS ||--o{ ORDERS : "receives as seller"
    LISTINGS ||--o{ ORDERS : "is ordered in"
    ORDERS ||--o| PAYMENTS : "has zero or one payment document"
    PAYMENTS ||--o{ PAYMENT_ATTEMPTS : "embeds attempts (not a collection)"
    ORDERS ||--o| REVIEWS : "has zero or one review"
    USERS ||--o{ REVIEWS : "writes as reviewer"
    USERS ||--o{ REVIEWS : "receives as seller"
    LISTINGS ||--o{ REVIEWS : "is reviewed in"
    USERS }o--o{ LISTINGS : "wishlist embedded ids"

    USERS {
        ObjectId _id PK
        String name
        String email UK "unique and lowercase"
        String role "admin / user / seller"
        String sellerStatus "pending / approved / rejected"
        Boolean isBanned
        ObjectIdArray wishlist "listing ids"
        Date createdAt
        Date updatedAt
    }
    CATEGORIES {
        ObjectId _id PK
        String name
        String description
        String image
        Boolean isActive
        Date createdAt
    }
    LISTINGS {
        ObjectId _id PK
        ObjectId sellerId FK "refs USERS"
        ObjectId categoryId FK "refs CATEGORIES"
        String title
        String description
        StringArray images "Cloudinary URLs"
        Number price
        String condition "new / like-new / used / refurbished"
        String location
        String status "pending / approved / rejected / sold"
        Boolean isFeatured
        Number views
        Date createdAt
        Date updatedAt
    }
    ORDERS {
        ObjectId _id PK
        ObjectId buyerId FK "refs USERS"
        ObjectId sellerId FK "refs USERS"
        ObjectId listingId FK "refs LISTINGS"
        Number amount "snapshot from listing at purchase; integer minor units"
        String status "order workflow status"
        String paymentStatus "unpaid / paid / failed / refunded"
        String shippingAddress
        Date createdAt
        Date updatedAt
    }
    PAYMENTS {
        ObjectId _id PK
        ObjectId orderId FK "unique, refs ORDERS"
        Number amount "integer minor units"
        String currency "after OD-02 is selected"
        String status "pending / paid / failed / refunded (summary)"
        PaymentAttemptArray paymentAttempts "embedded history"
        Date createdAt
        Date updatedAt
    }
    PAYMENT_ATTEMPTS {
        String attemptId "unique per attempt: app validation within array, multikey index across documents"
        String transactionId "provider reference when available; same-array duplicates app-validated, partial multikey index across documents"
        String status "pending / paid / failed / refunded"
        Number amount "integer minor units"
        String currency "after OD-02 is selected"
        String method "when available"
        Mixed gatewayResponse "sanitized provider payload"
        String failureCode "when failed"
        String failureReason "sanitized, when failed"
        Date createdAt
        Date updatedAt
    }
    REVIEWS {
        ObjectId _id PK
        ObjectId orderId FK "unique, refs ORDERS"
        ObjectId reviewerId FK "buyer from order"
        ObjectId sellerId FK "copied from order"
        ObjectId listingId FK "copied from order"
        Number rating "1 to 5"
        String comment
        Date createdAt
    }
```

> **Diagram note:** `PAYMENT_ATTEMPTS` is **embedded inside `PAYMENTS.paymentAttempts[]`** — it is **not** a separate MongoDB collection. There is one `payments` document per order (`orderId` unique), and each retry appends a new attempt inside that document so failed attempts are preserved. Listing `status` has exactly four values: `pending`, `approved`, `rejected`, `sold`. **Duplicate `attemptId` and duplicate non-empty `transactionId` values inside one `paymentAttempts[]` require application-level validation**; unique multikey indexes protect across separate payment documents only (§8.2, §8.5).

### 3.2 Identity, Better Auth, and seller onboarding ER diagram

> This diagram shows the **approved shared `users` collection** (OD-04 APPROVED/CLOSED). Better Auth's exact collection names, fields, and id format depend on the installed version — treat `AUTH_SESSIONS`, `AUTH_ACCOUNTS`, and `AUTH_VERIFICATIONS` as conceptual. Verify adapter compatibility, collection naming, custom fields, and ID format during implementation (§4.4).

```mermaid
erDiagram
    USERS ||--o{ AUTH_SESSIONS : "has login sessions"
    USERS ||--o{ AUTH_ACCOUNTS : "signs in with"
    USERS ||--o{ SELLER_APPLICATIONS : "submits"
    USERS ||--o{ SELLER_APPLICATIONS : "reviews as admin"

    AUTH_VERIFICATIONS {
        ObjectId _id PK
        String identifier "email or token subject"
        String token "temporary and secret"
        Date expiresAt
    }
    USERS {
        ObjectId _id PK
        String name
        String email UK "one identity for auth and marketplace"
        Boolean emailVerified "Better Auth owned"
        String profileImage "mapped to auth image field"
        String phone
        String address
        String role "admin / user / seller"
        String sellerStatus "pending / approved / rejected"
        String businessName
        String businessDescription
        Boolean isBanned
        ObjectIdArray wishlist "refs LISTINGS"
        Date createdAt
        Date updatedAt
    }
    AUTH_SESSIONS {
        ObjectId _id PK
        ObjectId userId FK "Better Auth owned"
        String token UK "secret session token"
        Date expiresAt
        String ipAddress
        String userAgent
    }
    AUTH_ACCOUNTS {
        ObjectId _id PK
        ObjectId userId FK "Better Auth owned"
        String providerId "credential or oauth provider"
        String accountId
        String password "hashed credential only"
    }
    SELLER_APPLICATIONS {
        ObjectId _id PK
        ObjectId userId FK "refs USERS"
        String businessName
        String businessDescription
        String nidOrDocument "private storage reference only"
        String status "pending / approved / rejected"
        ObjectId reviewedBy FK "admin user"
        Date reviewedAt
        Date createdAt
    }
```

### 3.3 One-to-one and one-to-many relationships explained

> **Plain English — cardinality:** how many records on one side can match records on the other side. "One-to-many" means one parent can have many children, but each child belongs to one parent.

#### One-to-one (1 : 1)

One record on each side is paired.

| Relationship | How it is enforced | Why it is a separate collection |
|---|---|---|
| **Order ↔ Payment** (one payment document per order) | Unique index on `payments.orderId` | The payment document holds the authoritative money state and embeds every attempt in `paymentAttempts[]` (pending → paid/failed, retried safely). Keeping the payment document separate from the order lets the service update the payment document and order in one **transaction**, while the unique `orderId` blocks a second payment document for the same order (FR-022). |
| **Order ↔ Review** (at most one review per order) | Unique index on `reviews.orderId` | Reviews are created later (only after delivery), can be moderated, and are aggregated for seller ratings. The unique index enforces "once per order" (FR-032). |

Note: in an ER diagram the payment/review side is "zero or one" (`||--o|`) because an order may exist before a payment or review is created. A review exists only for a **delivered** order.

**Payment attempts are embedded, not a collection:** `payments.paymentAttempts[]` is a bounded history inside the one payment document. It is always read with the payment, and `orderId` stays unique. Cap the number of attempts per order (a 💡 recommendation to be confirmed) so the array can never grow without limit; 16 MB is the hard MongoDB document ceiling.

#### One-to-many (1 : N)

One parent document is referenced by many child documents.

| Relationship | Parent → Child | Reference field | What it supports |
|---|---|---|---|
| Seller → Listings | `users` → `listings` | `listings.sellerId` | Seller dashboard, ownership checks (SR-006), listing approval |
| Category → Listings | `categories` → `listings` | `listings.categoryId` | Browse by category (FR-011), delete guard (FR-019), popular categories analytics |
| Buyer → Orders | `users` → `orders` | `orders.buyerId` | User dashboard "My Orders" (FR-017) |
| Seller → Orders | `users` → `orders` | `orders.sellerId` | Seller dashboard "My Sales" (FR-018) |
| Listing → Orders | `listings` → `orders` | `orders.listingId` | Purchase history; preserving history after listing changes |
| Reviewer → Reviews | `users` → `reviews` | `reviews.reviewerId` | "My Reviews" page |
| Seller → Reviews | `users` → `reviews` | `reviews.sellerId` | Seller rating/trust, seller reviews |
| Listing → Reviews | `listings` → `reviews` | `reviews.listingId` | Reviews shown on a listing |
| Applicant/Admin → Applications | `users` → `sellerApplications` | `sellerApplications.userId` and `.reviewedBy` | Seller application workflow (FR-003, W-002) |
| User → Sessions / Accounts | `users` → Better Auth tables | Better Auth `userId` | Staying logged in, multiple login methods (Google optional) |

#### Many-to-many (N : M)

| Relationship | How it is stored | Explanation |
|---|---|---|
| **Users ↔ Listings (wishlist)** | Embedded array `users.wishlist` of Listing `ObjectId`s | One user can save many listings; one listing can be saved by many users. The assignment defines `wishlist (array of listing IDs)` on the user, so we keep it embedded and expose the page from AD-05. See §12 for rules and caveats. |

> **Why not a separate `wishlists` collection?** The assignment already places `wishlist[]` on `users`, and the page only needs "my saved listing ids." Embedding is simpler for a beginner. A separate collection becomes useful only if you need per-save data such as `addedAt` or price-drop notifications (optional O-002). Do not add it unless the team decides to.

### 3.4 Embed or reference? (design rules)

| Put it **inside** the parent document (embed) | Put it in a **separate collection** (reference) |
|---|---|
| Small, bounded lists that are always read with the parent | Entities with their own lifecycle, workflows, or dashboards |
| Examples: `listings.images[]` (image URLs), `users.wishlist[]` (listing ids) | Examples: users, listings, orders, payments, reviews, sellerApplications |
| Example: a **snapshot** of an order's item title/image at purchase time (recommended) | Example: the live listing itself — it can be edited, approved, or hidden |
| Example: sanitized `payments.paymentAttempts[].gatewayResponse` payload | Example: order history — never embed all orders inside a user |

**Rules of thumb for Bechedaw.com:**

1. **Reference live, changing things** (seller, category, listing) by `ObjectId` so there is one source of truth.
2. **Snapshot history-critical values** (price at purchase, recommended title/image on orders) so later edits or deletion of a listing do not rewrite the past (FR-018).
3. **Keep arrays bounded.** MongoDB documents have a 16 MB limit. `wishlist` is small in practice; cap images (💡 recommendation: 1–8 images per listing), cap `payments.paymentAttempts[]` per order (exact cap to confirm), and never store unbounded histories inside one document. For a growing list of status events, either a small bounded array or timestamps is fine; avoid storing thousands of entries in one array.
4. **Never embed secrets or private files.** NID documents stay in private storage; only a private reference is stored (§11, OD-03).

---

## 4. `users` Collection and Better Auth Integration

### 4.1 ✅ Approved and closed: one shared `users` collection (OD-04)

> **Final approved decision:** Better Auth and Express/Mongoose use **one shared `users` collection** in the same Atlas database. **OD-04 is APPROVED / CLOSED.** The separate "auth user table + separate marketplace `users` table" alternative is no longer an open option and is removed from the design.

| Area | Owner | What it covers | Rules |
|---|---|---|---|
| **Authentication and credentials** | **Better Auth** (Next.js, AD-01) | Signup/login identity, normalized `email`, email verification flag, sessions, hashed password/credentials, OAuth accounts (if enabled), verification tokens | Credential hashes live in Better Auth's `account` collection — **never** in the marketplace Mongoose model, API responses, or logs. |
| **Shared user document** | **One `users` collection** | `_id`, `name`, `email`, optional `profileImage`/image, timestamps | One person = one document = one `_id`. No duplicate profile record in another collection. |
| **Marketplace profile and permissions** | **Express/Mongoose** (AD-02, AD-06) | `role`, `sellerStatus`, `phone`, `address`, `businessName`, `businessDescription`, `isBanned`, `wishlist` | Express reads/writes only these marketplace fields with targeted updates. It never rewrites credentials or replaces the whole user document. |

**Why this is the approved design:** one identity record prevents two copies of a person's name, email, role, and status from drifting out of sync. The two apps still use two clients (Better Auth's native MongoDB adapter and Express Mongoose, AD-02) against the **same** `users` collection; this is explicitly approved, not an unresolved choice.

**Implementation verification is still mandatory:** approval of the data model does **not** prove that your installed Better Auth version configures cleanly. During implementation, verify Better Auth's actual MongoDB adapter compatibility, physical collection naming (`users`), custom-field support, `_id` format, JWT `sub` → user mapping, and index ownership using the checklist in §4.4. Record the verified version/config; do not assume ObjectId compatibility without testing.

### 4.2 How duplicate user identities are prevented

**The problem this solves:** the assignment lists one `users` collection that includes `password`, while Better Auth needs its own user record plus session/account/verification tables. With the approved shared collection, there is no second marketplace copy of the person.

1. **Single collection:** Better Auth and Mongoose point at the **same** `users` collection in the **same** database (AD-01, AD-02).
2. **Single unique email:** one unique index on the normalized (lowercased) email; no second copy of email exists in another collection (SR-003).
3. **Single credential store:** Better Auth stores the hashed password in its `account` collection. There is **no plain `password` field** in the Mongoose `users` schema (see §4.5); the assignment's password requirement is met by Better Auth's credential storage.
4. **Single `_id`:** the JWT subject (`sub`) issued by Better Auth must map to the same `users._id` Express loads on each protected request (AD-07). The exact mapping is verified in §4.4.
5. **Ownership boundaries:** Better Auth writes authentication fields and credentials. Express Mongoose writes marketplace fields using targeted updates. Neither side replaces the whole document.
6. **No `syncIndexes()` surprises:** do not run a Mongoose index-sync command that drops indexes owned by Better Auth. Create indexes deliberately (see §15).

### 4.3 Better Auth-owned collections (conceptual)

| Collection | Owner | Purpose | Key fields (conceptual — verify in your version) | Security rules |
|---|---|---|---|---|
| `users` (shared) | Better Auth + Express | One identity + marketplace profile fields | See §4.5 | Never return auth secrets |
| `session` (or version's name) | Better Auth | Active login sessions; keeps users logged in across reloads (SR-002, W-007) | `userId` → users, token/session id, `expiresAt`, IP/user agent (optional), timestamps | Session token is a secret; never expose in API responses or logs. Logout removes/invalidates the session. |
| `account` (or version's name) | Better Auth | Login methods: `credential` (hashed password) and optionally Google OAuth (U-010) | `userId` → users, provider id, provider account id, password hash for credential accounts, OAuth tokens if Google added | Password hash is **never** returned or sent to model/AI; never log. |
| `verification` (or version's name) | Better Auth | Short-lived tokens for email verification or password reset if enabled | identifier, token, `expiresAt` | Tokens are secrets; expire quickly. Email verification is recommended **off** initially (see architecture §6.8). |

> **Plain English:** Better Auth is a separately maintained security system for "who are you?" Express Mongoose is the business system for "what can you do and what do you own?" They share the same `users` record so there is no confusion about identity, but each side touches only its own fields.

### 4.4 MongoDB ObjectId compatibility and JWT `sub` → `users._id` mapping (AD-07)

> ⚠️ **Do not assume ObjectId compatibility.** OD-04 is approved (shared `users` collection), but the **technical compatibility** of your installed Better Auth version with that collection must still be verified during implementation. If an item on the checklist fails, pause and resolve the implementation/configuration issue with your mentor before writing auth models or middleware; do not fall back to a second user collection.

**Why there is a mismatch to check:** a JWT always carries its subject (`sub`) as a **string**, while a Mongoose model normally has an **ObjectId** `_id`. Even when they represent the same user, `"65f1..."` (text) and `new ObjectId("65f1...")` (an ObjectId value) are different JavaScript types. Express cannot compare or query them reliably unless it converts deliberately.

**What must be true for the approved shared collection:**

1. **One id format.** Better Auth's MongoDB adapter must generate/store the **same id type** that Mongoose expects for the user document — ideally a MongoDB `ObjectId` in the `_id` field. Confirm this in the docs for your exact installed version and adapter configuration.
2. **JWT `sub` equals the user `_id`.** The `sub` claim issued by Better Auth must be that user's `_id` (as a string on the wire). If your version uses a different id for the JWT than it stores in `_id`, you must not guess a mapping — raise it with your mentor.
3. **Collection name matches.** Better Auth must read/write the same physical collection Express uses (`users`). Its default name is often singular (`user`); confirm whether your version allows configuring the collection name to `users`. Do not create two collections as a workaround.
4. **No blind cast.** Express should validate that `sub` looks like a 24-character hexadecimal ObjectId before converting it, using a try/catch around `new ObjectId(sub)`. An invalid `sub` is a **401 Unauthorized**, not a server crash and never a reason to scan for a user by email or name.
5. **Fresh reload on every protected request (AD-07).** After conversion, Express loads the user by `_id` from MongoDB. If no user is found, deny with **401**. Then check `isBanned` (deny), role, and `sellerStatus` from the **database**, not from JWT claims.
6. **Never trust any id from the request body** as the user id. Only the verified `sub` identifies the caller.

**Step-by-step mapping flow (inside the Express authentication middleware):**

1. Read the `Authorization` header (or cookie, depending on OD-05) and verify the JWT signature using Better Auth's JWKS endpoint (AD-07). Reject invalid/expired tokens with 401.
2. Take the verified `sub` string. Reject with 401 if it is missing, is not a string, or is not a valid 24-hex ObjectId string.
3. Convert once: `userId = new ObjectId(sub)` (inside try/catch).
4. Query the current user: `users` document by `_id: userId`. If not found, reject with 401.
5. Reject/deny if `isBanned` is true. Attach the fresh database document (or safe fields) to the request context.
6. Authorization checks (`role`, `sellerStatus`, ownership checks against `buyerId`/`sellerId`) use the fresh document — never the token's possibly stale claims.

```mermaid
sequenceDiagram
    participant B as Browser
    participant E as Express API
    participant M as MongoDB (users)

    B->>E: Request + Bearer JWT
    E->>E: Verify signature via JWKS (AD-07)
    alt invalid or expired token
        E-->>B: 401 Unauthorized
    else signature valid
        E->>E: Validate sub is a 24-hex ObjectId string
        E->>M: Find user by _id (ObjectId)
        alt user missing
            E-->>B: 401 Unauthorized
        else user exists
            E->>E: Check fresh isBanned, role, sellerStatus
            E-->>B: Continue to authorization / endpoint
        end
    end
```

> **If verification fails:** do **not** silently switch to string ids, cast anything, or duplicate the user record into a second collection. Pause implementation and resolve the technical mapping/configuration issue with your mentor. The rest of this document assumes the approved shared `users` collection with verified id mapping.

**Verification checklist before coding (record the answers in your README or a short ADR):**

| # | Check | Pass condition |
|---|---|---|
| 1 | Better Auth adapter and version | Documented version and configuration that connects to the same Atlas database. |
| 2 | User `_id` type created by Better Auth | Confirm the stored id type; for ObjectId compatibility it is a MongoDB `ObjectId`. If it differs, document the verified alternative and update the mapping/validation before coding — never create a second user collection. |
| 3 | Physical collection name | Confirmed as `users` (or documented Better Auth rename/configuration that writes to `users`). |
| 4 | JWT `sub` value | Verified in a decoded test token to equal `String(user._id)`. |
| 5 | Middleware conversion + reload test | A protected test route loads the fresh user by its verified id; invalid `sub` returns 401; banned user is rejected. |
| 6 | Index ownership | Confirm which side creates the `users` indexes so `syncIndexes()` cannot drop Better Auth's indexes (§15.3). |

### 4.5 The `users` collection

**Collection name:** `users`
**Purpose:** stores every platform account (admin, user, seller) — the single identity record shared by Better Auth and the marketplace. ✅ Assignment + AD-01/AD-02.

#### Assignment fields

| Field | Mongoose type | Required? | Default | Source | Validation / notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | Auto | new ObjectId | ✅ | Primary key. JWT `sub` must map to this id for Express user reload (AD-07). |
| `name` | String | Yes | — | ✅ | `trim`; non-empty; 💡 max 100 characters. |
| `email` | String | Yes | — | ✅ | `trim`, lowercase, valid email format; **unique** (SR-003); max 254. Owned by Better Auth; do not duplicate in another collection. |
| `password` | **Not stored in `users`** | — | — | ✅ Field listed; storage handled by Better Auth | **Never store plain text (SR-001).** Better Auth stores the **hashed** credential in its `account` collection. Do **not** add a duplicate `password` field to the Mongoose model. API responses must never include it (SR-001). Password policy: min 6 chars, ≥1 uppercase, ≥1 lowercase (U-009 — configure Better Auth). |
| `profileImage` | String | No | none | ✅ | Public Cloudinary secure URL (AD-03). 💡 Keep **one** physical image field: if your Better Auth version's built-in field is named `image`, map it to the API's `profileImage` instead of creating both. |
| `phone` | String | No | none | ✅ | `trim`; 💡 max 20 chars, basic phone character validation (digits, spaces, `+`, `-`). PII — restrict exposure. |
| `address` | String | No | none | ✅ | `trim`; 💡 max 300 chars. PII — restrict exposure. |
| `role` | String (enum: `admin`, `user`, `seller`) | Yes | `user` | ✅ | Buy registration → `user`; Sell registration → `seller`. **Never accepted from profile-update input.** Only Better Auth signup logic or an admin-only service may change it (SR-004). |
| `sellerStatus` | String (enum: `pending`, `approved`, `rejected`) | Conditional: required **only when** `role = seller` | none (undefined for non-sellers) | ✅ | Only meaningful for sellers. Sell registration → `pending`; admin approval → `approved`; pending sellers **cannot** create listings or call seller APIs (SR-005). ⚠️ Resulting status when an admin directly promotes a user to seller is not stated in the assignment (U-007) — do not hard-code a guess. |
| `businessName` | String | No (expected for sellers) | none | ✅ | `trim`; 💡 max 120. Copied from the approved seller application (recommended) and editable by the seller/admin. |
| `businessDescription` | String | No (expected for sellers) | none | ✅ | `trim`; 💡 max 2,000. |
| `isBanned` | Boolean | Yes | `false` | ✅ | Admin-only. Express re-loads the user on every protected request, so a ban takes effect immediately (AD-07, SR-004). Banned users are denied access. |
| `wishlist` | [ObjectId] ref `Listing` | Yes | `[]` | ✅ | Array of listing ids; no duplicates (use idempotent add/remove in the service; see §12). Backs `/dashboard/user/wishlist` (AD-05). |
| `createdAt` | Date | Auto | now | ✅ | Mongoose timestamp. |
| `updatedAt` | Date | Auto | now | ✅ | Mongoose timestamp. |

#### Better Auth fields (do not duplicate)

| Concept | Where it lives | Rule |
|---|---|---|
| Email verification flag | Better Auth user field (commonly `emailVerified`), boolean | Managed by Better Auth; keep email verification off initially (architecture §6.8). |
| Profile image built-in | Better Auth user field (commonly `image`) | Use **one** physical field; map to `profileImage` in API responses if names differ. |
| Credential hash | Better Auth `account` collection | Never copied to `users`; never returned; never logged. |
| Auth timestamps / id | Better Auth user record | If they share `createdAt`/`updatedAt` with the assignment's fields, do not create a second pair. |

> ⚠️ **Confirm collection naming:** Better Auth's default collection name is often singular (`user`). If your version supports configuring the physical collection name to `users`, do that so it matches the assignment. If it does not, confirm with your mentor how to handle the assignment's `users` name rather than quietly renaming or duplicating.

#### Relationships

- **1 : N** `listings` as the seller (`listings.sellerId`).
- **1 : N** `orders` as buyer (`orders.buyerId`) and **1 : N** `orders` as seller (`orders.sellerId`).
- **1 : N** `reviews` as reviewer (`reviews.reviewerId`) and **1 : N** `reviews` as seller (`reviews.sellerId`).
- **1 : N** `sellerApplications` as applicant (`sellerApplications.userId`) and **1 : N** as reviewing admin (`sellerApplications.reviewedBy`).
- **N : M** `listings` through the embedded `wishlist` array (users ↔ listings).
- **1 : N** Better Auth `session` and `account` documents (Better Auth-managed).

#### Validation rules

- `email`: required, valid format, lowercase/trimmed, **unique** (SR-003). Enforced by Better Auth validation + unique index.
- `name`: required, trimmed, non-empty; length cap 💡.
- `role`: required enum, default `user`; only signup flow or admin service can change it.
- `sellerStatus`: only `seller` should have a value; `pending` on Sell registration; `approved` only by admin approval; `rejected` after rejection. Pending sellers are blocked from seller actions by middleware/service (SR-005).
- `isBanned`: boolean, default `false`; admin only; blocks protected requests immediately.
- `profileImage`: optional URL string from Cloudinary (AD-03); reject non-URL/garbage strings 💡.
- `wishlist`: array of valid ObjectIds; default `[]`; reject duplicates; only the logged-in user may modify **their own** list; clean up or hide references to removed listings (§12).
- **Mass-assignment allowlist:** profile update may change only `name`, `profileImage`, `phone`, `address` (and seller business fields for sellers). Never accept `role`, `sellerStatus`, `isBanned`, `email`, or `wishlist` through the profile endpoint; use dedicated admin/wishlist endpoints.
- **Delete policy:** do not hard-delete users who have orders/reviews/applications; use `isBanned` instead (💡 recommendation to preserve financial history).
- **Password rules** are enforced at the Better Auth boundary (min 6, uppercase/lowercase; hashed) — Mongoose schema has no password field (SR-001, U-009).

#### Indexes

**Initial indexes (keep these):**

| Index | Type | Why it exists |
|---|---|---|
| `email` | Unique | SR-003 uniqueness and login lookup. Normalize lowercase before saving. (Better Auth may create this index — do not create a conflicting duplicate.) |
| `(role ↑, sellerStatus ↑)` | Compound | Admin "Manage Sellers" filters by role/seller approval status (FR-019) and the pending-seller queue. Also supports seller-role queries by status. |

**Deferred / optional indexes (add only when a real query is slow):**

| Index | Why it is deferred |
|---|---|
| `wishlist` | Non-unique multikey index for "which users saved this listing" and future price-drop alerts (O-002). Not needed initially: the wishlist page reads the user's own document by `_id`, and no required feature performs reverse lookups. Never make it unique. |
| `(name text, email text)` | Admin user search (FR-019, W-006) can wait until search is implemented and slow; full-text index adds write overhead. Only one text index per collection. |
| `(role ↑, createdAt ↓)` | Admin users sorted newest; the users collection is small initially and this list can be added after measuring slow queries. |

> **Index direction key:** ↑ ascending, ↓ descending. "Compound" = one index over several fields in a fixed order; it can serve queries that filter on its **leftmost** fields first. "Multikey" = MongoDB indexes each item of an array field. "Text" = full-text search index; only one text index per collection.

---

## 5. `categories` Collection

**Collection name:** `categories`
**Purpose:** stores product categories (for example Electronics, Furniture, Vehicles, Books, Fashion, Home Appliances) used for browsing, filtering, and analytics. ✅ Assignment.

### 5.1 Fields and data types

| Field | Mongoose type | Required? | Default | Source | Validation / notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | Auto | new ObjectId | ✅ | Primary key. |
| `name` | String | Yes | — | ✅ | `trim`, non-empty; 💡 2–60 characters. 💡 **Unique (case-insensitive)** — see §5.4. |
| `description` | String | No | none | ✅ | `trim`; 💡 max 500 characters. Optional because the assignment does not say it is mandatory. |
| `image` | String | No | none | ✅ | Public image URL (💡 Cloudinary secure URL, same public-image approach as AD-03); 💡 max 2,048 chars. Reject non-URL strings. Never store private documents here. |
| `isActive` | Boolean | Yes | `true` | ✅ | Only active (not deactivated) categories are shown publicly. Admin can deactivate without deleting (protects history). This is a category field, unrelated to listing status. |
| `createdAt` | Date | Auto | now | ✅ | Mongoose timestamp. |
| `updatedAt` | Date | Auto | now | 💡 | Recommended for auditing category edits (assignment lists only `createdAt`). |
| `slug` | String | No (conditionally recommended) | none | 💡 | Not listed in the assignment. The architecture route `/categories/[slug]` (SYSTEM_ARCHITECTURE §3.3) implies a URL-friendly unique slug, or the route can use the category `_id` instead. If added: lowercase, URL-safe, **unique**, max 60, derived from `name`. Confirm with your mentor. |

### 5.2 Relationships

- **1 : N** from `categories` to `listings` via `listings.categoryId`.
- A category with **zero listings** may be deleted (FR-019).
- A category with **any listings** (`pending`, `approved`, `rejected`, or `sold`) must **not** be deleted — the service checks `listings` before deleting and returns a clear error.

### 5.3 Validation rules

- `name`: required, trimmed, non-empty; case-insensitive uniqueness is a 💡 recommendation (the assignment does not say "unique category names" explicitly, but duplicates like "Electronics" and "electronics" would break navigation and analytics).
- `description`, `image`: optional strings; trimmed; length caps; valid URL for images 💡.
- `isActive`: boolean, default `true`.
- **Delete guard (FR-019):** service counts listings referencing this category and refuses deletion if any exist. Prefer setting `isActive = false` to hide a category while keeping history. Admin-only CRUD (SR-004).
- `slug` (if adopted): generate once from `name`, lowercase, unique, URL-safe; avoid changing slugs after launch, or keep redirects.
- Do not accept arbitrary fields from the client beyond name/description/image/isActive (service allowlist).

### 5.4 Indexes

**Initial indexes (keep these):**

| Index | Type | Why it exists |
|---|---|---|
| `name` with case-insensitive collation | Unique 💡 | Prevents duplicate category names differing only by case/whitespace. Trim/normalize before save. |
| `slug` (if the optional slug field is adopted) | Unique 💡 | Fast route lookup `/categories/[slug]` and no duplicate slugs. |

**Deferred / optional index:**

| Index | Why it is deferred |
|---|---|
| `isActive` | The categories collection is small (a few dozen entries); filtering a small collection does not justify an extra index initially. Add it if category lists become measurably slow. |

> **Public listing category pages** use `listings` indexes on `(status, categoryId, price)` (see §6.6); a category's own document is fetched by `_id` (built-in index) or `slug`.

---

## 6. `listings` Collection

**Collection name:** `listings`
**Purpose:** stores each product listing created by an approved seller, including images, price, category, condition, status, featured flag, and view count. ✅ Assignment. Listings are created as `pending` and become publicly visible after admin approval (FR-018, W-003).

### 6.1 Fields and data types

| Field | Mongoose type | Required? | Default | Source | Validation / notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | Auto | new ObjectId | ✅ | Primary key. |
| `title` | String | Yes | — | ✅ | `trim`, non-empty; 💡 3–120 characters. Used by search (FR-013). |
| `description` | String | Yes | — | ✅ | `trim`, non-empty; 💡 max 5,000 characters. Used by search and AI safe data. |
| `images` | [String] | Yes (at least 1) | none | ✅ | Array of public image URLs from Cloudinary (AD-03). FR-029 requires image validation. 💡 1–8 images; each must be a non-empty https URL from the configured Cloudinary account; first image acts as the card/thumbnail. Validate file type/size on the server before upload. |
| `price` | Number | Yes | — | ✅ | Must be a **safe integer `> 0`** (FR-029). ✅ **Approved money convention:** integer minor units, identical across `listings.price`, `orders.amount`, `payments.amount`, and every attempt's `amount` (see §2.2). 💡 Set a sensible max. ⚠️ **Currency is pending OD-02** — the unit convention is approved; the currency is not chosen. **Never trust a client-supplied price at checkout** (FR-029, SR-007). |
| `categoryId` | ObjectId, ref `Category` | Yes | — | ✅ | Must reference an existing category (service check). Prefer active category at creation 💡. Never accept a category name string; store the id. |
| `condition` | String (enum: `new`, `like-new`, `used`, `refurbished`) | Yes | — | ✅ | Exact enum values from the assignment (note the hyphen in `like-new`). |
| `location` | String | Yes | — | ✅ | `trim`, non-empty; 💡 max 100 characters (for example "Dhaka"). Used by the location filter (FR-014). |
| `sellerId` | ObjectId, ref `User` | Yes | — | ✅ | Derived from the authenticated user (JWT), **never** from the request body. Must be a user with `role = seller` and `sellerStatus = approved` (SR-005). 💡 Treat as immutable after creation — transferring ownership is not a feature. |
| `status` | String (enum: `pending`, `approved`, `rejected`, `sold`) | Yes | `pending` | ✅ | Exactly four values (OD-07 ✅ APPROVED/CLOSED). New listings start `pending` (FR-018). `approved` = publicly visible and available to purchase. Only the admin workflow or the order service changes it — never the seller. See §6.3. |
| `isFeatured` | Boolean | Yes | `false` | ✅ | Admin-only "feature/unfeature" (FR-019). Home page shows featured listings with `status = approved` (FR-008; §6.3). 💡 Reject featuring a listing that is not `approved`. |
| `views` | Number | Yes | `0` | ✅ | Non-negative integer (`min: 0`, integer validation 💡). Only the server increments it. ⚠️ **U-013:** when/how views increment (per page load vs per unique visitor) is unspecified; do not choose silently. |
| `createdAt` | Date | Auto | now | ✅ | Mongoose timestamp; used for "newest" sort (FR-015). |
| `updatedAt` | Date | Auto | now | ✅ | Mongoose timestamp. |

### 6.2 Relationships

- **N : 1** `categories`: `listings.categoryId` → `categories._id`; category cannot be deleted while listings exist (FR-019).
- **N : 1** `users` (seller): `listings.sellerId` → `users._id`; only owner seller or admin can edit (SR-006).
- **1 : N** `orders`: each order references one listing (`orders.listingId`). In practice a pre-owned item should produce at most one claiming/successful order; cancelled orders may exist as history. Historical orders keep their own snapshot even if the listing changes (FR-018; see §7 and §17).
- **1 : N** `reviews`: `reviews.listingId` references the listing reviewed through a delivered order.
- **N : M** with `users` through `users.wishlist[]` (embedded listing ids).

### 6.3 Listing status — ✅ Approved four-value workflow (OD-07 closed)

> **Final approved decision:** `listings.status` uses **exactly four values** — `pending`, `approved`, `rejected`, `sold`. The former ambiguous `active` value has been **removed entirely** from the enum, queries, indexes, transitions, diagrams, and examples. OD-07 is **APPROVED / CLOSED** (§18).

| Value | Plain-English meaning | Publicly visible / purchasable? | Who sets it |
|---|---|---|---|
| `pending` | Newly submitted (or edited and sent back for moderation); awaiting admin review. Default. | No | Server default on seller create. |
| `approved` | Admin approved the listing; it is **live, publicly visible, and available to purchase**. | **Yes** | Admin approval (or safe order-cancellation restore, below). |
| `rejected` | Admin declined the listing. | No | Admin only. |
| `sold` | The item has been claimed by an order and is **no longer available**. | Not available to buy; still reachable for order/seller/admin history | Order service only, inside a transaction (§7.6). |

**How queries and dashboards use the four values:**

- **Public browse, category, search, featured home, listing detail:** filter `status = "approved"` (and `isFeatured = true` for featured home listings). Never query a public-status array or alias.
- **Seller "My Listings" and admin moderation queue:** filter by the exact status value (`pending`, `approved`, `rejected`, `sold`) as needed.
- **Dashboard listing counts:** the UI label "active listings" (FR-018) counts **`status = "approved"`** listings. There is no `active` database value; the count is `approved`.
- **Indexes:** public-facing indexes are designed around `status = "approved"` (§6.6).

**Allowed transitions:**

| From | To | Trigger | Guard / notes |
|---|---|---|---|
| *(new)* | `pending` | Seller creates listing | Server forces `pending`; seller cannot choose a status. |
| `pending` | `approved` | Admin approves | Public immediately; featured flag stays a separate admin choice. |
| `pending` | `rejected` | Admin rejects | Not public. |
| `approved` | `sold` | Buyer creates an order | Atomic conditional claim (`status = approved → sold`) + order creation in **one transaction** (§7.6). If the claim modifies 0 documents, return `409 Conflict` — never create the order. |
| `sold` | `approved` | Unpaid order cancelled or expires before payment | Only through a safe conditional transaction: verify the order is still `pending` and unpaid, cancel/expire it, then restore `sold → approved` only if this order still owns the claim and no other claiming order exists (§7.6). Never restore after verified payment, delivery, refund, or a newer claim. |
| `rejected` | `pending` | Optional seller resubmission after edits | ⚠️ Not specified by the assignment — confirm whether resubmission is allowed before implementing. |

> **Seller edits to an `approved` listing:** 💡 Recommendation (confirm policy): significant edits (price, images, description) should either return the listing to `pending` for re-moderation or be restricted once an order exists. Always preserve existing order snapshots regardless.

### 6.4 Validation rules

**Field-level (Mongoose + Zod):**
- `title`, `description`, `location`: required, trimmed, length limits.
- `price`: required safe integer Number `> 0` in **approved minor units** (§2.2) (FR-029). Currency remains unresolved until OD-02.
- `images`: array of strings, **at least one**; each a valid Cloudinary URL; 💡 at most 8; reject empty strings and non-URLs.
- `condition`: must be one of the four enum values.
- `categoryId`, `sellerId`: valid ObjectId format; existence checked in service.
- `status`: must be one of the four enum values (`pending`, `approved`, `rejected`, `sold`); default `pending`.
- `isFeatured`: boolean default `false`; `views`: integer default `0`, `min 0`.

**Business rules (service layer — Mongoose cannot enforce these alone):**
- **Who may create:** only `role = seller` **and** `sellerStatus = approved` (FR-004, FR-018, SR-005). Pending sellers receive `403`. Do not rely on the dashboard UI hiding the button.
- **Ownership:** edit/delete only by `sellerId` matching the authenticated user, or by an admin. Query scoped by `_id + sellerId` to prevent IDOR (SR-006); return 404 if not theirs.
- **Status control:** seller creates as `pending` and **cannot** set `status`, `isFeatured`, `views`, or `sellerId`. Only admin endpoints change moderation/feature status; only the order service changes `approved → sold` (and `sold → approved` on a safe pre-payment cancellation/expiry). See §6.3 and §7.6.
- **Edit with existing orders (FR-018):** orders store their own `amount` snapshot; 💡 also snapshot title/image in the order. Never rewrite existing orders/payments/reviews when a listing is edited. 💡 Restrict price changes once an order is pending/confirmed.
- **Delete with existing orders (FR-018):** deleting a listing must **not** damage historical records. MongoDB cannot cascade safely here. 💡 Recommended approach: do **not** hard-delete a listing that has any orders or reviews — hide/archive it (adding an `archivedAt`/`isDeleted` flag is a 💡 recommendation not listed in the assignment; confirm with mentor). Do not invent any extra listing status outside the approved four values (`pending`, `approved`, `rejected`, `sold`). If a hard delete is required for listings with no history, also clean `wishlist` references or hide missing ones.
- **Category existence:** verify `categoryId` exists before create/update; check category delete guard from the categories side.
- **Views:** increment server-side only, never accept a client `views` value. U-013 unresolved.
- **Featured display:** home page queries `{ isFeatured: true, status: "approved" }` (FR-008). Never feature `pending`, `rejected`, or `sold` listings.

### 6.5 Recommended additions (not in the assignment)

| Addition | Status | Why |
|---|---|---|
| Order snapshot fields (`listingTitle`, `listingImage` in `orders`) | 💡 Recommendation | Keeps order history readable after a listing is edited or removed (FR-018). See §7.4. |
| Optional archive/soft-hide flag for listings with history | 💡 Recommendation | Avoids hard-deleting records referenced by orders/reviews. Do not add without mentor confirmation, because it extends the assignment enum/fields. |
| Image count/size limits (1–8 images) | 💡 Recommendation | Protects request size and UI consistency (FR-029). |

### 6.6 Indexes

**Initial indexes (keep these):**

| Index | Type | Why it exists / query served |
|---|---|---|
| `(status ↑, categoryId ↑, price ↑)` | Compound | Category browse/filter with price sort/range for `status = approved` (FR-011, FR-014). Equality fields first, range/sort field last. |
| `(status ↑, createdAt ↓)` | Compound | Newest-first public browse/home for `status = approved` (FR-015) and pagination. |
| `(status ↑, views ↓)` | Compound | Popularity sort for `status = approved` (FR-015). |
| `(sellerId ↑, status ↑)` | Compound | Seller "My Listings" and dashboard counts by status, including counting `approved` listings as the dashboard's "active listings" (FR-018). |
| `(isFeatured ↑, status ↑)` | Compound | Home page featured query `{ isFeatured: true, status: "approved" }` (FR-008). |
| `(title text, description text)` | Text | Required title/description search (FR-013). Weight `title` higher than `description`. Only **one** text index per collection. |

**Deferred / optional indexes (add only after measuring a slow query):**

| Index | Why it is deferred |
|---|---|
| `categoryId` (single-field) | Category delete guard counts listings regardless of status (FR-019), but admin category deletion is rare and the guard can scan until listing volume makes it slow. Add this single-field index then. |
| `(status ↑, location ↑)` | Optional location filter (FR-014). Many filter combinations exist; do not pre-build every combination. Add if location filtering is slow. |
| `(status ↑, condition ↑)` | Optional condition filter (FR-014). Same reasoning: add only on measured need. |

> **Beginner note — compound index order matters:** an index on `(status, categoryId, price)` helps a query that filters `status = "approved"` and `categoryId` and sorts/filters `price`. It does **not** efficiently help a query that only filters `price` or `categoryId` alone. Every extra index speeds some reads but adds work to writes, so start with the initial list and promote a deferred index only when a real query is slow.

---

## 7. `orders` Collection

**Collection name:** `orders`
**Purpose:** tracks purchase orders placed by buyers: which buyer bought which listing from which seller, the amount, shipping address, order status, and payment status. ✅ Assignment.

### 7.1 Fields and data types

| Field | Mongoose type | Required? | Default | Source | Validation / notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | Auto | new ObjectId | ✅ | Primary key. The order ID shown in dashboards. |
| `buyerId` | ObjectId, ref `User` | Yes | — | ✅ | The authenticated buyer (from JWT), never from the request body. Indexed for "My Orders" (FR-017). |
| `sellerId` | ObjectId, ref `User` | Yes | — | ✅ | Copied from the listing at order creation; must be an approved seller at that moment. Never accepted from the request. Indexed for "My Sales" (FR-018). |
| `listingId` | ObjectId, ref `Listing` | Yes | — | ✅ | The listing being purchased. Must exist and be **available** when the order is created; availability is claimed atomically (§7.6). |
| `amount` | Number | Yes | — | ✅ | **Server reads the price from the listing in the database** and stores it here as the order-time snapshot (FR-022, SR-007). Must be a safe integer **`> 0`** using the **approved integer minor units** convention, identical to `listings.price`, `payments.amount`, and every attempt's `amount` (§2.2). Never accept an amount from the buyer. Later listing price edits must not change existing orders. **Currency pending OD-02.** |
| `status` | String (enum: `pending`, `confirmed`, `shipped`, `delivered`, `cancelled`, `refunded`) | Yes | `pending` | ✅ | Order workflow status only. Changed only by the order service after allowed transitions (FR-032; see §9). Never accept from the client. |
| `paymentStatus` | String (enum: `unpaid`, `paid`, `failed`, `refunded`) | Yes | `unpaid` | ✅ | **Separate from `status`.** A fast-read summary mirror of the single payment document and its latest/settled attempt; updated **only in the same transaction** as the authoritative `payments` document and `paymentAttempts[]` (§8, §9). Never accept from the client. |
| `shippingAddress` | String | Yes | — | ✅ | `trim`, non-empty; 💡 max 500 chars. PII: visible only to the buyer, the seller of the order, and admins. 💡 Treat as immutable once the order is confirmed/shipped. |
| `createdAt` | Date | Auto | now | ✅ | Mongoose timestamp. |
| `updatedAt` | Date | Auto | now | ✅ | Mongoose timestamp. |

### 7.2 Recommended additions (not in the assignment)

| Field | Mongoose type | Required? | Default | Status | Why |
|---|---|---|---|---|---|
| `listingTitle` | String | Recommended at creation | — | 💡 | Snapshot of the listing title at purchase time so order history survives listing edits/deletion (FR-018). |
| `listingImage` | String | Recommended at creation | — | 💡 | Snapshot of the cover image URL at purchase time for order cards/history. |
| `listingPrice` | **Not needed separately** — `amount` already is the price snapshot | — | — | — | Do not copy the price twice. `amount` is the single order-time price snapshot. |
| `statusHistory` | Array of subdocuments: status (String), changedAt (Date), changedBy (ObjectId ref User), note (String, optional) | Recommended | `[]` | 💡 | Order Details requires an order **timeline** (FR-017); this records who changed the status and when. Alternative: dedicated `shippedAt` / `deliveredAt` / `cancelledAt` timestamps. |
| `currency` | String | Recommended once OD-02 decided | — | 💡 | Records the currency used at purchase so historical amounts stay unambiguous. **Do not choose a value now — OD-02 is open.** |
| `cancellationReason` | String | No | none | 💡 | Audit trail when cancelled/refunded. |

> These fields are **recommendations** and are not listed in T-004. Confirm with your mentor before adding them. If they are not added, store at least the order-time amount (already a required field) and never recalculate order totals from the current listing price.

### 7.3 Relationships

- **N : 1** `users` as buyer (`buyerId`).
- **N : 1** `users` as seller (`sellerId`).
- **N : 1** `listings` as the purchased item (`listingId`).
- **1 : 1** (zero or one) with `payments` via the unique `payments.orderId`. One payment document is created per order on first checkout; its embedded `paymentAttempts[]` holds every attempt, including failed retries (see §8).
- **1 : 0..1** `reviews` via `reviews.orderId` (unique index on the review side; one review only after delivery).

### 7.4 Validation rules

**Field-level (Mongoose + Zod):**
- `buyerId`, `sellerId`, `listingId`: valid ObjectIds, required.
- `amount`: required safe integer Number `> 0` in approved minor units (§2.2); must equal the listing price read by the server at creation.
- `status`: required enum, default `pending`.
- `paymentStatus`: required enum, default `unpaid`.
- `shippingAddress`: required non-empty trimmed string, length capped 💡.

**Business rules (service layer):**
- **Derive, never trust the client:** `buyerId` comes from the verified JWT; `sellerId`, `listingId`, and `amount` come from the server-side listing lookup. Reject a request that tries to supply `status`, `paymentStatus`, `amount`, or `sellerId` directly.
- **Buyer ≠ seller (💡 recommendation):** prevent buying your own listing to avoid fake sales/reviews. The assignment does not state this explicitly; mark as a recommendation, not a requirement.
- **Prevent double-selling:** a pre-owned listing is a single item. The service must atomically claim the listing (conditional update + order creation inside one MongoDB transaction) so two buyers cannot both create orders for the same item. A partial unique index on `orders.listingId` for claiming statuses is an optional database-level extra safeguard. See §7.6 for the full flow and failure cases.
- **Shipping address:** required before payment (checkout confirms shipping details per FR-021). Treat as PII; never expose in public endpoints, logs, or AI prompts.
- **Order status transitions:** only allowed transitions from §9.1; performed by the right actor (seller ships, buyer confirms delivery, admin cancels/refunds). Mongoose enum validation only checks legal values — it does **not** check whether a transition is allowed.
- **Payment status:** only the payment service (after server-side gateway verification) may set `paid`, `failed`, or `refunded`; this happens in the same MongoDB transaction as the payment write (§9.4). A browser redirect or client request is never proof of payment (SR-007).
- **No payment for invalid orders:** service rejects checkout when `status` is `cancelled` or `refunded`, or when payment is already `paid` (FR-022).
- **History is immutable:** no API deletes orders. Editing/removing a listing must not change existing order documents. Preserve amount, line-item snapshot recommendations, status timeline, and every payment attempt (§7.6).
- **Ownership scoping (SR-006):** buyer queries filter by `buyerId = authenticated user`; seller queries filter by `sellerId = authenticated user`; admins may query all. Never fetch an order by `_id` alone for a non-admin user.

### 7.5 Indexes

**Initial indexes (keep these):**

| Index | Type | Why it exists / query served |
|---|---|---|
| `(buyerId ↑, createdAt ↓)` | Compound | Buyer "My Orders" and recent orders (FR-017). |
| `(sellerId ↑, createdAt ↓)` | Compound | Seller "My Sales" and recent orders (FR-018). |
| `(status ↑, createdAt ↓)` | Compound | Admin Manage Orders filter by status + date, newest first (FR-019). |
| `(paymentStatus ↑, createdAt ↓)` | Compound | Admin filter by payment status, newest first (FR-019). |
| `listingId` | Single-field | Full order history for a listing across all statuses (FR-018). |
| `listingId` partial unique, filter `{ status: { $in: ["pending", "confirmed", "shipped", "delivered"] } }` | Partial unique | Database-level safeguard: at most one claiming order per listing while cancelled/refunded history remains possible. This is a second seatbelt behind the atomic claim/transaction (§7.6). Test the partial filter on your MongoDB version. |

**Deferred / optional indexes:**

| Index | Why it is deferred |
|---|---|
| `createdAt ↓` (single-field) | Admin unfiltered "all orders newest first" can be added if that default view becomes slow; admin views normally filter by status/payment/date. |
| `(sellerId ↑, status ↑, paymentStatus ↑)` | Seller "pending shipments"/sales summaries can rely on `(sellerId, createdAt ↓)` initially; add this compound index only if those filtered seller queries are measurably slow. |

---

### 7.6 Order consistency — atomic availability, transactions, and history preservation

**The problem in plain English:** a pre-owned item exists once. If two buyers press "Buy Now" at the same moment, a naive service can run two separate checks: both see `status: "approved"`, both create an order, and the same item is sold twice. Mongoose validation cannot stop this because each request is individually valid. We need an **atomic claim** and a **transaction**.

#### A. The atomic listing availability check

The availability check and the state change must be **one database operation** — not "read, think, then write later."

- **Bad pattern:** `find listing → if status is approved → create order → update listing`. Between the read and the update, another request can sneak in.
- **Good pattern:** inside a transaction, run a **conditional update** on the listing:

  > "Update the listing **only if** its `_id` matches, its status is `approved`, and optionally the buyer is not the seller. Set `status = sold`."

  Then check `modifiedCount === 1` (or the equivalent "was it actually changed?" result). If `0`, the listing was not available — stop and return `409 Conflict` ("listing is no longer available"). Only after that successful claim do you create the order.

This single-document conditional update is atomic: MongoDB guarantees only one matching update can win for that document. The order creation then happens in the **same transaction** as the claim, so either both the claim and the order exist, or neither does.

#### B. Transaction flow when a buyer creates an order

> **Requirement:** MongoDB transactions need a **replica set**. MongoDB Atlas provides one; a standalone local server does not. Confirm your local dev setup supports transactions. Pass the transaction session to **every** read/write in the transaction.

1. **Start a transaction** on a session.
2. **Read the listing** by `_id` (with the session) to get seller, price, and snapshot fields. Verify it exists (404 if not) and the buyer is not the seller (💡 recommendation). Also verify the seller is currently approved if required by policy.
3. **Claim the listing with a conditional update** (`_id` + `status = approved` → `status = sold`). Check that it actually modified one document. If not, abort and return `409`.
4. **Create the order** (same session) with: `buyerId` from the verified JWT; `sellerId`, `listingId`, and `amount` from the **database listing**, not the request; `status = pending`; `paymentStatus = unpaid`; snapshots (`listingTitle`, `listingImage` 💡); `currency` once OD-02 is resolved; `shippingAddress` from the buyer's validated input.
5. **Commit** the transaction. If commit fails with a transient/unknown-commit error, retry the transaction as a whole.

> **Do not keep a transaction open while calling the payment gateway.** External network calls are slow and can leave locks open. The order creation transaction only touches the database; payment happens in later requests/events (§8.6).

#### C. What happens when two buyers race

| Step | Buyer A | Buyer B |
|---|---|---|
| Both start | Both see listing available | Both see listing available |
| Claim | Conditional update wins and sets `sold` | Conditional update conflicts with A's write / matches 0 after A commits |
| Result | Order created and committed | Transaction aborts; retry sees listing no longer available → `409 Conflict` |

**How MongoDB transactions prevent double-selling:**

- **Atomic commit:** the listing claim and the order insert commit together or roll back together.
- **Write conflict detection:** if two transactions try to modify the same listing document at the same time, MongoDB aborts one with a write conflict instead of letting both succeed.
- **Retry rule:** transient errors (for example write conflict, network hiccup) may be retried from the **start** of the transaction with a small bound on attempts. A business failure (listing already sold, buyer is seller, validation error) must **not** be retried blindly.
- **Extra database safeguard (💡 optional):** a **partial unique index** on `orders.listingId` covering the order statuses that claim the listing (`pending`, `confirmed`, `shipped`, `delivered`). This makes it impossible at the database level to have two claiming orders for one listing while still allowing cancelled/refunded history. Define the partial filter carefully and test it on your MongoDB version. The atomic claim + transaction remains the primary mechanism; the index is a second seatbelt.

#### D. Cancelling or expiring an unpaid order — restore `approved` safely

If the buyer cancels, the payment fails and they never retry, or an unpaid order expires, the item must not stay unavailable forever. The release must be transactional and conditional (approved status workflow, §6.3):

- In one transaction: verify the order is still `pending` and **not paid**; set the order to `cancelled`; then set the listing from `sold` back to `approved` **only if** it was claimed by this order and no other claiming order exists. The partial unique index on `orders.listingId` plus conditional updates prevent releasing a listing that a newer order now owns.
- **Never restore** a listing to `approved` after verified payment (`confirmed` or later), on a delivered/refunded order, or if a newer order owns the claim.
- **Both changes commit or roll back together**; if the listing conditional update matches nothing, abort instead of leaving a cancelled order with an inconsistent listing.

> 💡 **Timer detail needs a team decision:** the event “unpaid order cancelled or expired” is approved, but the assignment does not specify the timeout duration or cleanup mechanism (for example a scheduled job or lazy check). Do not hard-code a timeout as if it were a requirement. If a timed window is chosen, an optional `reservationExpiresAt` field can be added later.

#### E. When does a listing become `sold`? (consistent with the approved four-value status)

The listing becomes `sold` when the order **claims** it at order creation (even though payment is still pending). This follows from the approved status model:

- The assignment's enum has no `reserved` status; it has exactly `pending`, `approved`, `rejected`, `sold` (§6.3).
- Leaving the listing `approved` while an unpaid order claims it would show it as available to other buyers and create confusing failures.
- If the order is cancelled or expires before payment, the same conditional transaction restores `sold → approved` (§D above).

Payment confirmation therefore confirms the order (`pending → confirmed`, `paymentStatus: unpaid → paid`) without changing the listing's status again — the item was already claimed. Never move `sold` back to `approved` after verified payment.

#### F. Preserving historical order information (FR-018)

Once an order exists, later listing edits must **never rewrite the past**:

| Protection | Status | Why |
|---|---|---|
| `orders.amount` snapshot (required assignment field) | ✅ Assignment | The price paid at order time, copied from the listing by the server. Never recalculate from the current listing. |
| Snapshot `listingTitle`, `listingImage` on the order | 💡 Recommendation | The listing may be renamed, get new photos, or be hidden later. Order cards still make sense. |
| `statusHistory` timeline (or dedicated `shippedAt`/`deliveredAt`/`cancelledAt` dates) | 💡 Recommendation | Order Details needs to show how and when the order moved. |
| `currency` recorded once OD-02 is decided | 💡 Recommendation | Keeps old amounts unambiguous if currency rules ever change. |
| No API deletes orders; no cascade deletes from listings, users, or payments | ✅ Design rule | Financial and review history are records of truth (FR-018, FR-032). |
| A listing with orders/reviews is hidden/archived instead of hard-deleted | 💡 Recommendation | Prevents broken references and destroyed history. Archive flag/field needs mentor approval. |
| Users are banned (`isBanned`) instead of deleted | 💡 Recommendation | Preserves their reviews, sales, and applications for audit. |
| Failed payment attempts preserved | ✅ Approved design | Stored inside `payments.paymentAttempts[]` (one payment document per order) so retry history and disputes are visible (§8). |

---

## 8. `payments` Collection

**Collection name:** `payments`
**Purpose:** stores **one payment document per order** (enforced by unique `orderId`). The document keeps the overall payment summary and an embedded **`paymentAttempts[]`** array that preserves every attempt in order, including failed ones. It is the **authoritative record of money movement**. ✅ Assignment fields, updated by the approved payment-retry design.

> ⚠️ **OD-02 (U-011) — gateway and currency remain unresolved.** Stripe vs SSLCommerz and USD vs BDT are **not** decided here. The schema does not hard-code USD, BDT, Stripe, or SSLCommerz; `method` values and `gatewayResponse` shape stay provider-neutral until OD-02 is selected.

> **Approved design shift:** one payment document per order (`orderId` **unique**), with **many attempts inside `paymentAttempts[]`**. Failed attempts are never deleted or overwritten. A second **successful** attempt is impossible: the payment document can hold at most one verified successful attempt, and an order already paid/refunded cannot start another attempt. Retry flow: §8.6.

### 8.1 Top-level fields and data types

| Field | Mongoose type | Required? | Default | Source | Validation / notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | Auto | new ObjectId | ✅ | Primary key. |
| `orderId` | ObjectId, ref `Order` | Yes | — | ✅ | **Unique** — exactly one payment document per order (FR-022). Retries append to `paymentAttempts[]` in this same document; they never create a second payment document. Must reference an existing order. |
| `amount` | Number | Yes | — | ✅ | Safe integer **`> 0`** in minor units (§2.2); must exactly equal `orders.amount` and every attempt's `amount` (SR-007). Never accepted from the client. |
| `currency` | String | Conditional — required once OD-02 selects a currency | none | ✅ field adapted / ⚠️ OD-02 | Same currency code as `orders.currency` and every attempt's `currency`. **Do not hard-code USD, BDT, or any code now.** Not required until the currency decision is finalized. |
| `status` | String (enum: `pending`, `paid`, `failed`, `refunded`) | Yes | `pending` | ✅ | **Overall summary of the payment document**, always kept consistent with the latest/settled attempt: `paid` only after a verified success; `refunded` after an admin-approved refund of the paid attempt; `pending` while the current attempt awaits the gateway; `failed` when the current/latest attempt failed and no paid/refunded attempt exists. Never accepted from the client. |
| `paymentAttempts` | `[PaymentAttempt]` subdocuments | Yes | `[]` | ✅ Approved retry design | Append-only, time-ordered history. Each attempt preserves its own gateway reference, status, amount, currency (when decided), method, timestamps, sanitized response, and failure info. **The last array element is the current/latest attempt.** Failed attempts stay in the array forever. |
| `createdAt` | Date | Auto | now | ✅ | Mongoose timestamp for the payment document. |
| `updatedAt` | Date | Auto | now | 💡 | Recommended audit timestamp; the attempt itself also has `updatedAt` (required by the retry design). |

> **Where did top-level `transactionId`, `method`, and `gatewayResponse` go?** Under the approved retry design, each attempt has its own provider reference, method, and response, so they live inside `paymentAttempts[]` (fields in §8.2). A single required top-level `transactionId` is intentionally **not** used because a failed attempt may have a different reference (or none yet) and retries must not overwrite it. Provider-reference uniqueness is enforced across separate payment documents by a **partial unique multikey index**, while duplicate non-empty references within the same `paymentAttempts[]` are rejected by **application-level validation** (§8.2, §8.5). The assignment's payment `status`, `amount`, `orderId`, and timestamp needs remain at the top level as the per-order summary.

### 8.2 Embedded `paymentAttempts[]` fields

Each object in `paymentAttempts[]` is a subdocument, **not** a separate collection. Define it as a Mongoose subdocument schema with its own validation.

| Field | Mongoose type | Required? | Default | Status | Validation / notes |
|---|---|---|---|---|---|
| `attemptId` | String | Yes | server-generated | ✅ Approved design | Unique immutable ID for this attempt (for example a server-generated UUID). Reject client-supplied values. Must be unique **within the same `paymentAttempts[]` array** and **across separate payment documents**. A unique multikey index enforces uniqueness only across separate documents, not between multiple elements inside one document's array, so **application-level validation must reject duplicate `attemptId` values inside the same `paymentAttempts[]`** (Mongoose custom array/subdocument validator + service check/conditional update filter) while the unique multikey index adds cross-document protection. |
| `transactionId` | String | Conditional — **required when available; must exist for `paid`/`refunded` attempts** | omitted | ✅ Approved design (assignment's provider reference, moved per attempt) | Provider transaction/session/reference ID when the gateway supplies one. `trim`, non-empty, max 255 chars. Never generated by or accepted from the browser. **If unavailable at first, omit the field entirely** — do not store `null` or `""`. Must be unique **within the same `paymentAttempts[]`** and **across separate payment documents** where present. The **partial unique multikey index** provides cross-document protection only; **application-level validation must reject duplicate non-empty `transactionId` values inside the same `paymentAttempts[]`** (Mongoose custom validator + service check/conditional update filter). Duplicate webhook deliveries carrying the same reference remain idempotent/rejected by the conditional/idempotent service flow. |
| `status` | String (enum: `pending`, `paid`, `failed`, `refunded`) | Yes | `pending` | ✅ Approved design | Lifecycle of **this attempt** only. Allowed transitions: `pending → paid` (after server-side verification), `pending → failed` (declined, expired, cancelled before completion, verification failure), `paid → refunded` (verified admin refund). `failed` and `refunded` are terminal for that attempt; old attempts are never reused or overwritten for a new retry. |
| `amount` | Number | Yes | — | ✅ Approved design | Safe integer **`> 0`** in minor units (§2.2). Must exactly equal top-level `payments.amount` and `orders.amount`; never accepted from the client. |
| `currency` | String | Conditional — required once OD-02 selects a currency | none | ✅ Approved design / ⚠️ OD-02 | Must match top-level `currency` and `orders.currency`; do not hard-code USD/BDT. Required for attempts created after the currency decision; no guessed default. |
| `method` | String | Conditional — when available | omitted | ✅ Approved design | Provider-reported payment method (for example card, mobile banking, bank transfer, wallet). Required for a `paid` attempt; optional earlier if the provider reports it late. Allowed values come from the selected gateway after OD-02; do not hard-code Stripe/SSLCommerz enums. |
| `createdAt` | Date | Yes | now (when attempt is appended) | ✅ Approved design | When this attempt started. Array order is append order; never reorder. |
| `updatedAt` | Date | Yes | now | ✅ Approved design | Updated whenever this attempt's status/fields change on a verified transition. |
| `gatewayResponse` | Mixed | No | none | ✅ Approved design | Sanitized subset of **this attempt's** gateway response needed for reconciliation/audit. **Never store card numbers, CVV, bank credentials, API secrets, raw HTML pages, or unsanitized PII.** Keep small; exact shape depends on OD-02. |
| `failureCode` | String | No — set when `status = failed` if the provider/code is known | none | ✅ Approved design | Short machine-readable failure category (for example `declined`, `expired`, `verification_failed`; exact provider codes after OD-02). Trim, max 100 chars. |
| `failureReason` | String | No | none | ✅ Approved design | Short **sanitized** human-readable failure description when failed; max 500 chars. Never include secrets, tokens, or card data. |
| `paidAt` | Date | No — set when verified paid | none | 💡 Audit recommendation | Verification timestamp; useful for revenue trend aggregation. |
| `failedAt` | Date | No — set when failed | none | 💡 Audit recommendation | When the attempt reached `failed`. |
| `refundedAt` | Date | No — set when refunded | none | 💡 Audit recommendation | Verified refund timestamp. |
| `refundedBy` | ObjectId, ref `User` | No — required if `status = refunded` | none | 💡 Audit recommendation | Admin who initiated the verified refund (FR-019, architecture §9.8). |
| `refundReason` | String | No | none | 💡 Audit recommendation | Optional internal audit note; max 500 chars; never shown publicly. |

> **Attempt array invariants:** at most one attempt may be `pending`, `paid`, or `refunded` at a time; only **failed** attempts may accumulate before a new attempt is appended; a `paid` or `refunded` attempt blocks any further attempt for the order. Failed attempts are preserved forever. **Duplicate `attemptId` values and duplicate non-empty `transactionId` values inside the same `paymentAttempts[]` are forbidden and must be rejected by application-level validation** (Mongoose custom validator + service check/conditional filter), because unique multikey indexes guarantee uniqueness across separate documents only. Cap attempts per order (💡 recommendation to be confirmed) so the embedded array stays bounded well below MongoDB's 16 MB document limit.

### 8.3 Relationships

- **1 : 1** with `orders`: **one payment document per order** via unique `payments.orderId` (FR-022). The payment document embeds all attempts.
- **Embedded 1 : N** inside the document: `payments.paymentAttempts[]` holds the attempt history. This is **not a separate collection**; the last element is the current/latest attempt.
- Buyer and seller are **not duplicated** in `payments`; dashboards reach them through the order (`orderId` → `orders.buyerId` / `orders.sellerId`). This avoids contradictory copies.
- **1 : 0..1** refund audit link to admin `users` through an attempt's `refundedBy` (💡 recommendation).
- **`payments.status` ↔ `orders.paymentStatus`:** the order's field is a fast-read summary of the payment document; both are updated together in one transaction (§8.6, §9.3).

### 8.4 Validation rules and business rules

**Field-level (Mongoose subdocument schema + Zod):**
- `orderId`: required valid ObjectId; unique index; existence checked in service.
- Top-level `status`: required enum (`pending`, `paid`, `failed`, `refunded`), default `pending`.
- Top-level `amount`: required safe integer `> 0` in minor units (§2.2).
- `currency`: optional until OD-02 is selected, then required and matching `orders.currency`; trim/uppercase ISO code once chosen.
- `paymentAttempts`: array of validated subdocuments, default `[]`.
- Each attempt:
  - `attemptId`: required non-empty string, immutable, server-generated; **application-level validation must reject duplicate `attemptId` values inside the same `paymentAttempts[]`** (custom Mongoose array/subdocument validator + service pre-check). Do not rely on a unique multikey index for same-document uniqueness; the unique multikey index is retained for cross-document uniqueness across separate payment documents.
  - `transactionId`: optional until the provider supplies it; if present, trimmed non-empty, max 255 chars. Required before an attempt can become `paid` or `refunded`. Omit absent values — **never store `null` or `""`** in this field. **Application-level validation must reject duplicate non-empty `transactionId` values inside the same `paymentAttempts[]`**; the partial unique multikey index protects across separate payment documents only.
  - `status`: required enum, default `pending`; only allowed transitions enforced by the service.
  - `amount`: required safe integer `> 0`; must equal top-level `payments.amount` and `orders.amount`.
  - `currency`: required for new attempts once OD-02 is selected; must match top-level/order currency.
  - `method`: optional while unknown; required when `paid`; provider allowlist configured after OD-02.
  - `createdAt`, `updatedAt`: required Dates; `updatedAt` must not precede `createdAt`.
  - `gatewayResponse`: optional Mixed, sanitized and size-limited 💡.
  - `failureCode` (max 100), `failureReason` (max 500): optional trimmed strings, sanitized.
  - If an attempt has `status = refunded`, recommended `refundedAt` and `refundedBy` are required; keep `refundedBy` an admin user check in the service.

**Business rules (service layer + transactions):**
- **One payment document per order; attempts append-only.** Never create a second `payments` document for an order on retry. Never overwrite, reorder, or delete an existing attempt to represent a new retry. Failed attempts stay as historical records forever; the new attempt is appended to `paymentAttempts[]` with a new `attemptId`, its own `createdAt`, and (when available) its own `transactionId`.
- **Current/latest attempt = the last element of `paymentAttempts[]`** (append order, also latest `createdAt`). Do not maintain a separate pointer field that could drift out of sync; if the service needs the current attempt index, it reads the array tail. The service must never reorder the array.
- **No duplicate attempt IDs or provider references within one document:** before appending a new attempt or setting an attempt's `transactionId`, the service must verify the new `attemptId` and any non-empty `transactionId` do not already appear in that document's `paymentAttempts[]`, and the Mongoose custom array/subdocument validator must reject violations on save. Include the same condition in the conditional single-document update filter (for example `paymentAttempts.attemptId: { $ne: newAttemptId }` and, when a reference is present, `paymentAttempts.transactionId: { $ne: newTransactionId }`) so a concurrent update cannot introduce a same-array duplicate. This is mandatory because unique multikey indexes enforce uniqueness **across separate documents only**, not between multiple elements of one document's array.
- **Only one live-or-settled attempt at a time.** A new attempt may be appended **only when**:
  1. the order exists, is `pending`, and has no successful payment;
  2. the payment document has **no** attempt whose status is `pending`, `paid`, or `refunded` (only failed attempts may already exist); and
  3. the retry limit (💡 recommendation, configurable) has not been reached.
  This append is one atomic single-document conditional update (for example filter on no attempt with status in `["pending","paid","refunded"]`, then push the new attempt and set top-level `status: pending`). If the condition fails, re-read and reuse the existing `pending` attempt or reject with a friendly conflict — never append a second pending attempt.
- **Retry start is not a new order:** the order stays `pending` with `paymentStatus` `failed` until the new attempt begins; when a new pending attempt is appended, top-level `payments.status` becomes `pending` and `orders.paymentStatus` becomes `unpaid` in the same transaction. The listing remains `sold` (claimed); do not re-claim it.
- **No client-created or client-updated payments:** only the backend checkout/webhook flow creates attempts or changes statuses. The browser cannot POST a `paid` payment, `amount`, `currency`, `transactionId`, `attemptId`, or `paymentAttempts`.
- **Amount and currency integrity (SR-007, FR-022):** every attempt's `amount` (integer minor units) must exactly equal top-level `payments.amount` and `orders.amount` read from the database. `currency` must be the same across all three once OD-02 is selected; never mix currencies.
- **Verification before status change (FR-021, SR-007):** set an attempt to `paid` **only after** server-side gateway verification (signature/validation API). Redirect query parameters are never proof of payment. Set `failed` only from verified failure/expiry/cancellation information or your own server-side timeout decision.
- **Prevent a second successful payment (FR-022):**
  1. There is only one payment document per order (`payments.orderId` unique).
  2. Inside that document, only a `pending` attempt can become `paid`; the whole transition uses a **conditional single-document update** requiring that the matched attempt is still `pending` and that **no other attempt is `paid` or `refunded`**. MongoDB applies the update atomically on the document, so two concurrent success updates cannot both win.
  3. Attempt IDs and provider references are unique where required: **application-level validation** rejects duplicate `attemptId` values and duplicate non-empty `transactionId` values within the same `paymentAttempts[]`, while the **unique multikey `attemptId` index** and **partial unique multikey `transactionId` index** enforce uniqueness across separate payment documents. Together they prevent the same gateway transaction from being attached to two attempts or two orders.
  4. An order with any `paid`/`refunded` attempt is ineligible for any new attempt; a successful payment is terminal for attempts (only the controlled refund of **that same successful attempt** is allowed).
  5. If a second verified gateway transaction somehow targets an already-paid order, the conditional update matches nothing; **do not** mark it paid or overwrite the winning attempt. Log ids, keep the first successful attempt, and route the extra captured charge to refund/manual reconciliation (exact procedure depends on OD-02).
- **Idempotent webhook handling:** verify the event and locate the payment by server-verified `orderId`/attempt metadata (or by `paymentAttempts.transactionId`). If the target attempt is already in the requested final state (for example a duplicate `paid` event for an already `paid` attempt), acknowledge success and change nothing. If the event tries to mark `paid` when another attempt is already `paid`, do not mutate; acknowledge/reconcile. Never create a new payment document or append a new attempt from a webhook. Concurrent duplicate events are resolved by the conditional update + transaction write conflict: one commits, the other re-reads and returns idempotent success. Application-level validation ensures a non-empty `transactionId` appears at most once inside that document's `paymentAttempts[]`, and the partial unique multikey index guards against reuse in any other payment document.
- **Late success for an old failed attempt:** a failed attempt is terminal and must remain recorded as failed (do not rewrite history to `paid`). If the provider later reports that an old failed attempt actually captured money, verify server-side, block any new attempt, and handle it as a reconciliation/refund case. Do not mark a different attempt paid or create a second successful payment. Exact gateway reconciliation depends on OD-02.
- **Payment + order transaction (Atlas replica set required):**
  - **Verified success:** in one transaction, update the pending attempt to `paid` (with required provider fields, `paidAt`), set top-level `payments.status = paid`, set `orders.paymentStatus = paid`, and move `orders.status` from `pending` to `confirmed` (unless an already-shipped edge case applies). The listing was already `sold` at order claim (§7.6) and stays `sold`.
  - **Verified failure:** in one transaction, update the pending attempt to `failed` with `failedAt`/`failureCode`/`failureReason`, set top-level `payments.status = failed` if there is no paid/refunded attempt, and set `orders.paymentStatus = failed`. Keep `orders.status = pending` so the buyer can retry or cancel/expire the order (§7.6D). Do not delete the attempt.
  - **Refund (admin only):** verify the provider refund first, then in one transaction update the paid attempt to `refunded` with `refundedAt`/`refundedBy`/`refundReason`, set top-level `payments.status = refunded`, `orders.paymentStatus = refunded`, and `orders.status = refunded` (FR-019). The listing stays `sold` unless a separate admin decision relists it; a refunded order can never start a new attempt.
- **No parallel pending attempt race:** because there is one payment document per order and appends are conditional single-document updates, two simultaneous "Retry" clicks cannot both append pending attempts. The loser re-reads and is redirected to the existing pending attempt (or receives a conflict). Never rely on a UI button being disabled.
- **Attempt cap (💡 recommendation):** define a small maximum number of attempts per order and enforce it in the append condition; this keeps `paymentAttempts` bounded and prevents abuse. The exact cap is a product decision to confirm.
- **PII/card safety:** never store raw card data, CVV, bank credentials, or gateway secrets in any attempt or log. `gatewayResponse` is sanitized per attempt. Logs contain order id, attempt id, and provider reference only.

### 8.5 Indexes

**Initial indexes (keep these):**

| Index | Type | Why it exists / query served |
|---|---|---|
| `orderId` | Unique | Enforces **one payment document per order** (FR-022) and makes order → payment lookup fast. Retries use the embedded array, not new documents. |
| `paymentAttempts.attemptId` | Unique multikey | Guarantees every attempt ID is unique **across separate payment documents** (and supports audit/reconciliation lookup by attempt ID). **Does not** detect duplicate `attemptId` values between multiple elements of the same `paymentAttempts[]` — application-level validation covers that. |
| `paymentAttempts.transactionId` | **Partial unique multikey** | Enforces provider-reference uniqueness **across separate payment documents and only for attempts where the reference exists**; prevents the same gateway transaction from being attached to two different payment documents/orders (SR-008) and supports webhook lookup. **Does not** detect duplicate non-empty `transactionId` values within the same `paymentAttempts[]` — application-level validation covers that. Suggested partial filter: `{ "paymentAttempts.transactionId": { $type: "string" } }`; attempts without a reference must omit the field. Verify partial multikey syntax/behavior on your MongoDB version with an integration test. |
| `(status ↑, createdAt ↓)` | Compound | Admin Manage Transactions filter by top-level status, newest first (FR-019); `status = paid` also starts revenue summaries. |

**Deferred / optional indexes (add only when needed):**

| Index | Why it is deferred |
|---|---|
| `createdAt ↓` (top level) | Admin unfiltered "all transactions newest first" can be added if that view becomes slow; most admin views filter by status. Avoid keeping both unfiltered sorts and filtered indexes before measuring. |
| `(paymentAttempts.status ↑, paymentAttempts.createdAt ↑)` | Only needed if a timed-expiry/cleanup job must find stale `pending` attempts across orders (§7.6D timer policy). Not required until that policy is chosen. |

> ⚠️ **Unique multikey indexes are not same-document duplicate checks.** MongoDB unique multikey indexes enforce uniqueness across **separate documents**, but do not guarantee uniqueness between multiple elements inside the same document's array. The `paymentAttempts.attemptId` and partial `paymentAttempts.transactionId` unique multikey indexes are retained for cross-document protection. To prevent duplicate `attemptId` values and duplicate non-empty `transactionId` values **inside the same `paymentAttempts[]`**, the application must run Mongoose custom array/subdocument validation **and** service-level checks/filters before append or update (§8.2, §8.4). Conditional single-document updates, webhook idempotency, and unique `orderId` remain additional safeguards; tests must cover both within-document and cross-document duplicates.

> **Why a partial unique index instead of a plain unique index?** A `pending` attempt may start before the gateway returns its transaction/reference ID. A plain unique index on a missing/`null` field would either reject multiple such attempts or treat missing values as duplicates. The partial unique index covers only real string references across **separate payment documents**; the application still requires a reference before `paid`/`refunded`, omits the field when unavailable, and rejects duplicate non-empty references within the same document's `paymentAttempts[]`. Test on your target MongoDB version and never store `""` or `null` as a placeholder.

### 8.6 Retry flow and webhook idempotency — beginner-friendly walkthrough

**The journey of one order's payment document:**

| Step | Who acts | `orders.status` | `orders.paymentStatus` | Top-level `payments.status` | `paymentAttempts[]` (oldest → newest) |
|---|---|---|---|---|---|
| Order created, no checkout yet | Buyer/order service | `pending` | `unpaid` | *(no payment doc yet)* | — |
| Attempt 1 starts | Backend creates payment doc | `pending` | `unpaid` | `pending` | `[ attempt#1 pending ]` |
| Attempt 1 fails | Gateway webhook, verified | `pending` | `failed` | `failed` | `[ attempt#1 failed ]` — **kept** |
| Buyer retries → Attempt 2 | Backend appends conditionally | `pending` | `unpaid` | `pending` | `[ attempt#1 failed, attempt#2 pending ]` ← current = last |
| Attempt 2 succeeds | Gateway webhook, verified, transaction | `confirmed` | `paid` | `paid` | `[ attempt#1 failed, attempt#2 paid ]` ← current |
| Duplicate success webhook | Backend | `confirmed` | `paid` | `paid` | unchanged — idempotent no-op |
| Later "retry" request | Backend | `confirmed` | `paid` | `paid` | rejected — order already paid |
| Admin refund | Admin + verified provider refund, transaction | `refunded` | `refunded` | `refunded` | `[ attempt#1 failed, attempt#2 refunded ]` |
| After refund | Backend | `refunded` | `refunded` | `refunded` | no new attempt ever |

**Step-by-step at a glance (no code):**

1. **Start attempt:** backend verifies the order is `pending`, unpaid, and has no `pending`/`paid`/`refunded` attempt. It generates a new `attemptId` (and verifies it and any returned non-empty `transactionId` do not already exist in that document's `paymentAttempts[]`, per §8.4), creates a gateway session/reference using an idempotency key (external call **outside** the DB transaction), then atomically appends a `pending` attempt (including `transactionId` if returned, otherwise omitting it) to the single payment document (creating it with unique `orderId` if this is the first attempt). If the conditional append loses a race, reuse the existing pending attempt or return a conflict.
2. **While pending:** a second "Pay" click reuses the existing pending attempt / gateway session; it must not append a second attempt. If the session truly expires, first mark attempt #1 `failed` through the verified failure flow, then allow a retry.
3. **Success webhook:** verify signature/server-to-server as required; find the payment by verified order/attempt metadata or provider reference; transactionally update **only** the matching pending attempt to `paid` (conditional on no paid/refunded attempt), top-level status to `paid`, and order to `paymentStatus = paid`, `status = confirmed`. Commit. A replay finds the attempt already `paid` and returns success without changes.
4. **Failure webhook or server-detected expiry:** transactionally update only the matching pending attempt to `failed` (keep it in the array), set top-level status to `failed` when no paid/refunded attempt exists, set `orders.paymentStatus = failed`, keep order `pending`. A failure webhook that arrives late for an attempt already `paid` is ignored (paid is terminal for attempts); never downgrade a successful attempt.
5. **Retry:** only after the current attempt is `failed`; append attempt #2 with a new `attemptId` and new provider reference (if available). Previous attempts remain untouched.
6. **No double success:** there is one payment document; only one pending attempt may exist at a time; only it may transition to `paid`; the conditional single-document update, application-level within-array duplicate checks for `attemptId`/non-empty `transactionId`, cross-document unique multikey indexes, and the order check block a second successful payment. Any conflicting verified charge is reconciled/refunded, never marked as a second successful attempt.
7. **Refund:** only the successful `paid` attempt can transition to `refunded` after admin approval and provider verification, in a transaction with the order fields; keep all other attempts (including failures) as they were.

> **What if an attempt was marked failed but the provider later sends a success event?** The old attempt stays `failed` (history is not rewritten). Verify the event server-side; treat it as a late/duplicate charge needing reconciliation/refund, and do not start or mark a second successful attempt silently. The exact gateway procedure is resolved with OD-02.

---

## 9. Order Status and Payment Status — Designed Separately

✅ **FR-032 and T-010 require order status and payment status to be tracked separately.** They answer two different questions:

- **Order status (`orders.status`)** = "Where is the physical item in the fulfilment journey?"
- **Payment status** = "What happened to the money?"

They live in different fields (and payments also have their own `payments.status`) because one can change without the other: an order can be `confirmed` while unpaid? No — `confirmed` means payment was verified — but a `confirmed` order can later become `refunded`, a `pending` order can sit `unpaid`, and a payment can `fail` while the order remains `pending` for another attempt. Collapsing them into one field would lose history and make dashboards wrong.

### 9.1 Order status (`orders.status`) — allowed values and transitions

✅ Enum from the assignment: `pending | confirmed | shipped | delivered | cancelled | refunded`.

| Value | Plain-English meaning | Who triggers | Allowed next values | Notes / guards |
|---|---|---|---|---|
| `pending` | Order created, awaiting verified payment | Buyer creates order | `confirmed`, `cancelled` | Default. Payment is allowed while pending and unpaid. |
| `confirmed` | Payment verified; seller should prepare shipment | System (payment service) | `shipped`, `cancelled` (admin, per architecture diagram) | Set **only** after server-side payment verification. If cancelled after money was captured, a refund must follow the refund path. |
| `shipped` | Seller handed the item to delivery | Seller (owner of the sale) | `delivered` | Seller action only; admin can assist per policy. |
| `delivered` | Buyer confirmed receipt | Buyer (owner of the order) | `refunded` (admin) or terminal | Review becomes allowed (FR-032). |
| `cancelled` | Order stopped before fulfilment | Buyer/admin before payment; admin per rules | Terminal | No payment may start (FR-022). No review allowed. |
| `refunded` | Money returned after admin-approved refund | System (after verified provider refund) | Terminal | Only via the refund flow; `payments.status` must be `refunded`. |

> These transitions mirror the architecture state diagram (§9.3 of `SYSTEM_ARCHITECTURE.md`). **They are business rules enforced by the order/payment service, not by Mongoose.** Mongoose enum validation only checks that the string is one of the six allowed values.

### 9.2 Payment status — two fields, one truth

| Field | Enum values | Role |
|---|---|---|
| `payments.status` | `pending | paid | failed | refunded` | **Overall summary** of the single payment document for the order. Derived from `paymentAttempts[]`: `paid` if the one successful attempt is verified paid; `refunded` if that attempt was refunded; `pending` if the current/latest attempt awaits the gateway; `failed` if the latest attempt failed and none is paid/refunded. |
| `paymentAttempts[].status` | `pending | paid | failed | refunded` | **Per-attempt lifecycle** and the detailed history. Failed attempts stay recorded; transitions are `pending → paid`, `pending → failed`, `paid → refunded`. The last array element is the current/latest attempt. |
| `orders.paymentStatus` | `unpaid | paid | failed | refunded` | **Denormalized summary** on the order for fast dashboard filters and labels; updated in the same transaction as the payment document. |

**Mapping between the summaries:**

| Payment state | `orders.paymentStatus` | Plain meaning |
|---|---|---|
| No payment document yet | `unpaid` | Order exists; checkout never started |
| Top-level `payments.status = pending` (current attempt pending) | `unpaid` | Checkout in progress / awaiting verified gateway result |
| Top-level `payments.status = paid` (a successful attempt exists) | `paid` | Server-side verification succeeded |
| Top-level `payments.status = failed` (current/latest attempt failed, none paid/refunded) | `failed` | Last attempt declined, expired, cancelled before completion, or failed verification |
| Top-level `payments.status = refunded` (successful attempt refunded) | `refunded` | Refund verified and issued |

**Why `orders.paymentStatus` exists at all:** dashboards filter orders by payment state (FR-017, FR-018, FR-019) without reading every embedded attempt. **Why the payment document remains the truth:** it carries the unique per-order record, every attempt, provider references, sanitized responses, and refund audit on the successful attempt. The top-level `payments.status` is itself a summary of `paymentAttempts[]`. If any summary disagrees, treat the payment document/verified attempt state as authoritative and repair the order field through a controlled transaction/reconciliation — never let the browser decide.

### 9.3 Consistency rules for every payment-related event

| Event | Actor | `payments.status` / attempt | `orders.paymentStatus` | `orders.status` | Atomic? |
|---|---|---|---|---|---|
| Order created | Buyer (order service) | no payment document yet | `unpaid` | `pending` | Single document write; listing claimed `approved → sold` in same transaction (§7.6) |
| Checkout initiated | Backend payment service | Create single payment doc if needed; append `pending` attempt; top-level `pending` | `unpaid` | `pending` | Conditional single-document append (no pending/paid/refunded attempt already); order remains unpaid |
| Gateway success **verified** on server | Backend (webhook/callback verification) | Matching `pending` attempt → `paid`; top-level `paid` | `paid` | `confirmed` | ✅ Payment document + Order updated in **one MongoDB transaction**; listing already `sold` stays `sold` |
| Gateway failure / verification failure | Backend | Matching `pending` attempt → `failed` (kept); top-level `failed` | `failed` | Remains `pending` for retry/cancel/expiry | ✅ Payment document + Order in one transaction |
| Retry after failure | Backend | Append **new** `pending` attempt; old failed attempt untouched; top-level `pending` | `unpaid` | `pending` | Conditional append (only when no pending/paid/refunded attempt exists) + Order update in one transaction |
| Duplicate webhook / repeated "Pay" click | Backend | Duplicate success: no change (attempt already `paid`); repeated Pay while pending: reuse existing pending attempt, no new attempt | stays `paid` or `unpaid` | unchanged | Idempotent conditional updates; unique `orderId`; cross-document unique multikey indexes for `attemptId`/present `transactionId`; application-level validation preventing duplicate `attemptId` and non-empty `transactionId` inside the same `paymentAttempts[]` |
| Admin refund (provider confirms) | Admin → Backend | The one `paid` attempt → `refunded`; top-level `refunded`; failed attempts stay `failed` | `refunded` | `refunded` | ✅ Payment document + Order in one transaction |
| Cancel/expire before payment | Buyer/Admin/system | If a `pending` attempt exists, mark it `failed` (reason cancelled/expired); top-level `failed`; no attempt stays pending. No payment doc at all → no payment update | stays `unpaid` if no attempt; `failed` if a pending attempt was cancelled | `cancelled` | ✅ Payment doc (when present) + Order + Listing (`sold → approved`) in one conditional transaction (§7.6D) |
| Buyer returns from gateway redirect | Browser | **No status change on its own** | unchanged | unchanged | Verification must happen server-side first |

**Hard rules (FR-022, SR-007, SR-008, T-010):**
1. Amount always comes from the database (`orders.amount`, originally copied from `listings.price`, integer minor units), never from the request; every attempt's amount must match exactly.
2. Never mark anything `paid` from a browser redirect or client request — only after server-side verification. Never downgrade a paid attempt or delete a failed attempt.
3. There is **one payment document per order** (`payments.orderId` unique); retries append to `paymentAttempts[]` and never create a second payment document. Never start a new attempt for a cancelled, refunded, or already-paid order; never allow a second successful payment.
4. Payment document and order updates for the same event happen in **one MongoDB transaction** (requires a replica set; Atlas provides one).
5. Uniqueness/safeguards: unique `payments.orderId`; unique multikey `paymentAttempts.attemptId` and partial unique multikey `paymentAttempts.transactionId` for **cross-document** uniqueness; **application-level validation** rejecting duplicate `attemptId` and duplicate non-empty `transactionId` values inside the same `paymentAttempts[]`; conditional single-document transitions allowing only one `pending`/`paid`/`refunded` attempt; idempotent webhook handling. These together are the last defense against concurrent duplicate webhooks and retries.
6. The client can never submit `orders.status`, `orders.paymentStatus`, `payments.status`, `paymentAttempts`, `amount`, `currency`, `attemptId`, or `transactionId`.
7. Enforce allowed transitions in the service before saving; reject invalid jumps with a clear `409 CONFLICT` style error.

### 9.4 Possible state combinations (sanity check)

| `orders.status` | `orders.paymentStatus` | Sensible? | Who creates it |
|---|---|---|---|
| `pending` | `unpaid` | ✅ | New order, or a new retry attempt is pending |
| `pending` | `failed` | ✅ | Latest attempt failed; order not yet cancelled; retry allowed |
| `pending` | `paid` | ❌ (should be `confirmed`) | Service must update both together |
| `confirmed` | `paid` | ✅ | Verified payment |
| `shipped` / `delivered` | `paid` | ✅ | Fulfilment progressing |
| `cancelled` | `unpaid` | ✅ | Cancelled before any payment attempt started |
| `cancelled` | `failed` | ✅ | Pending attempt was cancelled/expired; listing restored to `approved` only via §7.6D transaction |
| `cancelled` | `paid` | ⚠️ Do not leave inconsistent — resolve through the verified refund flow | Admin/refund service |
| `refunded` | `refunded` | ✅ | Refund completed; successful attempt marked `refunded` |
| any | `refunded` while status is not `refunded` | ❌ | Service must update both together |

---

## 10. `reviews` Collection

**Collection name:** `reviews`
**Purpose:** stores buyer feedback for completed (delivered) orders: rating 1–5, comment, and links to the order, reviewer, seller, and listing. ✅ Assignment (FR-032, W-005).

### 10.1 Fields and data types

| Field | Mongoose type | Required? | Default | Source | Validation / notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | Auto | new ObjectId | ✅ | Primary key. |
| `orderId` | ObjectId, ref `Order` | Yes | — | ✅ | **Unique** — one review per order (FR-032 "only once per order"). Order must exist and have `status = delivered` at review creation. |
| `reviewerId` | ObjectId, ref `User` | Yes | — | ✅ | The buyer who wrote the review. Derived from JWT / `order.buyerId`; **never accept from the body**. |
| `sellerId` | ObjectId, ref `User` | Yes | — | ✅ | Copied from `order.sellerId` at creation (denormalized for seller rating aggregation); never accepted from the request. |
| `listingId` | ObjectId, ref `Listing` | Yes | — | ✅ | Copied from `order.listingId` at creation; never accepted from the request. |
| `rating` | Number | Yes | — | ✅ | Integer **1 to 5** inclusive (`min: 1`, `max: 5`, integer validator). Fractional values rejected (for example 4.5) — 💡 confirm if half-stars are ever wanted; assignment says 1–5. |
| `comment` | String | Yes | — | ✅ | `trim`, non-empty (W-005 says "rating 1–5 + comment"); 💡 max 1,000 characters. Reject whitespace-only text. |
| `createdAt` | Date | Auto | now | ✅ | Mongoose timestamp. |

### 10.2 Recommended additions — moderation without losing the one-review rule

The assignment says an admin can **remove abusive/fraudulent reviews** (FR-019) but does not define what happens to the unique "one review per order" rule after a hard delete: if the document is erased, the buyer could submit a second review for the same order.

| Field | Mongoose type | Required? | Default | Status | Why |
|---|---|---|---|---|---|
| `isRemoved` | Boolean | Recommended | `false` | 💡 | Admin "removal" hides the review from all public/seller views and rating aggregates instead of erasing it; the unique `orderId` index still blocks re-review. |
| `removedBy` | ObjectId, ref `User` | Conditional (when `isRemoved = true`) | none | 💡 | Which admin removed it (audit). |
| `removedAt` | Date | Conditional (when `isRemoved = true`) | none | 💡 | When it was removed. |
| `removedReason` | String | Optional | none | 💡 | Moderation note (not shown publicly); max 500 chars. |

**Trade-off to confirm with your mentor:** if a true hard delete is required, accept that the unique guarantee is lost after deletion and add a service-level guard; soft removal is the safer data-consistency recommendation. Do not add these fields without confirmation — they are not in T-004.

### 10.3 Relationships

- **1 : 1** (at most one) with `orders` through `orderId` (unique).
- **N : 1** `users` as reviewer (`reviewerId`).
- **N : 1** `users` as seller (`sellerId`).
- **N : 1** `listings` (`listingId`).
- A seller's average rating is **computed by aggregation** from non-removed reviews — not stored on `users` (avoiding stale duplicate totals). If performance ever requires a cached average, that is a later 💡 optimization.

### 10.4 Validation rules

**Field-level (Mongoose + Zod):**
- `orderId`, `reviewerId`, `sellerId`, `listingId`: valid required ObjectIds.
- `rating`: required integer 1–5.
- `comment`: required trimmed non-empty string; length cap 💡.
- `isRemoved` (if adopted): boolean default `false`.

**Business rules (service layer):**
- **Delivered only:** the referenced order must exist and have `status = delivered`; orders that are `pending`, `confirmed`, `shipped`, `cancelled`, or `refunded` cannot be reviewed (FR-032, W-005).
- **Once per order:** enforced by unique `orderId` index **and** an existence check for a friendly `409` message. A duplicate-key error from the database must never create a second review.
- **Reviewer is the buyer:** `reviewerId` must equal `order.buyerId`; a seller cannot review their own sale; a third party cannot review someone else's order (SR-006).
- **Server-derived fields:** `sellerId`, `listingId`, and `reviewerId` are taken from the order/JWT, never from the request body.
- **Admin removal only:** only admins can set `isRemoved` (or delete if hard delete chosen). Sellers/buyers cannot edit ratings or remove reviews.
- **Historical stability:** reviews stay attached to their order/seller/listing references. If a listing is hidden/deleted later, keep the review for the seller's rating history; when displaying listing title, handle a missing listing gracefully (💡 or use the order snapshot title).

### 10.5 Indexes

| Index | Type | Why |
|---|---|---|
| `orderId` | Unique | One review per order (FR-032). |
| `(sellerId ↑, createdAt ↓)` | Compound | Seller's received reviews list; seller rating stats. |
| `(reviewerId ↑, createdAt ↓)` | Compound | User dashboard "My Reviews" (FR-017). |
| `(listingId ↑, createdAt ↓)` | Compound | Reviews shown on a listing. |
| `(sellerId ↑, rating ↑)` | Compound 💡 | Seller average rating / rating distribution aggregation. |
| `createdAt ↓` | Single-field 💡 | Admin recent reviews list (FR-019); filters can also exclude `isRemoved: true` if adopted. |

---

## 11. `sellerApplications` Collection

**Collection name:** `sellerApplications`
**Purpose:** stores seller registration/upgrade requests awaiting admin approval, keeping the approval workflow clean and auditable. ✅ Assignment (FR-003, W-002).

### 11.1 Fields and data types

| Field | Mongoose type | Required? | Default | Source | Validation / notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | Auto | new ObjectId | ✅ | Primary key. |
| `userId` | ObjectId, ref `User` | Yes | — | ✅ | The applicant. Must reference an existing user. Indexed. A user may have at most **one pending** application (💡 recommendation; see §11.5). |
| `businessName` | String | Yes | — | ✅ | `trim`, non-empty; 💡 max 120 characters. |
| `businessDescription` | String | Yes | — | ✅ | `trim`, non-empty; 💡 max 2,000 characters. |
| `nidOrDocument` | String | Yes | — | ✅ | **Private storage reference only** (a storage key/id or private access locator) — **never** a public Cloudinary delivery URL, never a base64 blob, never raw file bytes inside MongoDB. ⚠️ **OD-03 unresolved:** the private storage provider is not chosen. Do **not** build NID upload until OD-03 is confirmed. Access limited to the applicant and authorized admins (FR-003, security review §17). |
| `status` | String (enum: `pending`, `approved`, `rejected`) | Yes | `pending` | ✅ | New applications always start `pending`. Only an admin may change it to `approved` or `rejected`. Clients cannot submit a different status. |
| `reviewedBy` | ObjectId, ref `User` | No (conditional: **required** when `status` is `approved` or `rejected`) | none (null/undefined) | ✅ | The admin who reviewed the application. Must reference a user whose role is `admin` (service check). Cleared/absent while pending. |
| `reviewedAt` | Date | No (conditional: **required** when reviewed) | none | ✅ | Set together with `reviewedBy` at the moment of decision; must not be earlier than `createdAt`. |
| `createdAt` | Date | Auto | now | ✅ | Mongoose timestamp. |

### 11.2 Recommended additions (not in the assignment)

| Field | Mongoose type | Required? | Default | Status | Why |
|---|---|---|---|---|---|
| `updatedAt` | Date | Auto | now | 💡 | Audit of the decision change (assignment lists only `createdAt`). |
| `reviewNote` | String | No | none | 💡 | Optional admin note/rejection reason, useful for the rejection notification (FR-003). Not shown publicly; max 500 chars. |

### 11.3 Relationships

- **N : 1** `users` as applicant (`userId`). Under the **approved shared `users` collection (OD-04)**, this points to the same `users` record Better Auth creates.
- **N : 1** `users` as reviewing admin (`reviewedBy`, optional until reviewed).
- Approval updates the **same user record**: `role → seller`, `sellerStatus → approved`, and (💡 recommendation) copies `businessName`/`businessDescription` from the application onto `users` as the seller's current profile. Rejection keeps the user as a regular user and notifies them (FR-003).

### 11.4 Validation rules

**Field-level (Mongoose + Zod):**
- `userId`: required valid ObjectId.
- `businessName`, `businessDescription`: required trimmed strings; length caps 💡.
- `nidOrDocument`: required non-empty string containing a **private** storage reference; reject values that look like public URLs (`https://res.cloudinary.com/...` delivery links) or raw data URIs.
- `status`: required enum, default `pending`.
- `reviewedBy`, `reviewedAt`: required together when `status` is not `pending`; forbidden/absent while `pending`.
- `reviewedAt >= createdAt` (custom validator 💡).

**Business rules (service layer):**
- **Create:** applicant submits through the Become a Seller flow; server sets `status = pending` regardless of any client value.
- **Review:** admin-only; allowed only from `pending` → `approved` or `pending` → `rejected`; a reviewed application cannot be reviewed again.
- **`reviewedBy` must be an admin:** verify the reviewer's current role from the database (AD-07), not from a token claim alone.
- **Approval consistency (transaction):** updating the application to `approved` and updating the user's `role`/`sellerStatus` (and business fields) must happen together in one MongoDB transaction, so an admin cannot approve without granting seller access.
- **Rejection (transaction):** mark application `rejected`, set `reviewedBy`/`reviewedAt`, keep the user as `user` (FR-003), and notify through the chosen notification channel.
- **⚠️ U-006 unresolved:** registration as "Sell" creates a `role = seller`, `sellerStatus = pending` account, but registration does not collect business name/description/NID. The assignment does not say whether Sell-registration must also collect those fields or whether a separate `sellerApplications` record is created later. The schema supports either flow (user can have pending seller status and an application), but **do not assume which one** until your mentor decides.
- **⚠️ U-007 unresolved:** the resulting `sellerStatus` when an admin directly promotes a user to seller is not stated. Do not encode a default for that action.
- **Privacy (OD-03):** `nidOrDocument` is **never** returned in public seller profiles, listings, AI prompts, or general logs. Only the applicant (own application) and admins may read it through an authorized endpoint. Store only the private reference; access to the file itself requires a private/authenticated mechanism decided in OD-03.
- **Mass assignment:** client cannot set `status`, `reviewedBy`, or `reviewedAt`.

### 11.5 Indexes

| Index | Type | Why |
|---|---|---|
| `userId` where `status = pending` | Partial unique 💡 | Prevents a user from submitting two pending applications at once while keeping historical approved/rejected records. (The assignment does not state a lifetime "one application ever" rule; this partial rule is safer and still auditable.) |
| `(status ↑, createdAt ↑)` | Compound | Admin pending queue, oldest first; count of pending applications and approval trends. |
| `(userId ↑, createdAt ↓)` | Compound | Applicant's application history/status on Become a Seller page (FR-017). |
| `reviewedBy` | Single-field 💡 | Optional: admin review lookup/audit. |

---

## 12. Wishlist Storage (✅ Assignment + AD-05)

**Where the data lives:** `users.wishlist` — an embedded array of `ObjectId` references to `listings`, default `[]`. The assignment explicitly lists `wishlist` on `users`, and AD-05 approved a separate user-dashboard page at `/dashboard/user/wishlist`. This is the **single source of truth** for saved listings.

**Why embedded here (and not a separate collection):**

- Each user's wishlist is read as a whole when opening the wishlist page or user dashboard.
- It is an array of lightweight ids, not full listing copies, so listing prices/titles stay current.
- The assignment already defines the field, and a beginner can implement it with simple guarded updates.
- It represents a many-to-many relationship (users ↔ listings) without a join collection.

**How the page and endpoints use it (described, not code):**

| Action | Database effect | Rules |
|---|---|---|
| View wishlist | Fetch the user's document, then resolve listing ids (populate or `$lookup`) to publicly visible listings with `status = approved` | Return full listing cards only for listings the user is allowed to see; hide or mark unavailable (`pending`, `rejected`, `sold`, or removed) listings gracefully |
| Add to wishlist | Add `listingId` to the user's array **only if not already present** (atomic `$addToSet`-style update) | Idempotent: clicking save twice does not duplicate. Listing must exist. User can only modify their own document (id from JWT). |
| Remove from wishlist | Pull the `listingId` out of the user's own array | Removing a non-existent id is harmless (idempotent). |
| Wishlist count | `wishlist.length` (via `$size` in projection/aggregation) | Used on the user dashboard overview (FR-017). |
| Listing removed/hidden | If a listing is hard-deleted (allowed only without order history), remove its id from wishlists or filter it out when displaying | Avoid dangling ids shown as broken cards. |

**Relationships and constraints:**

- `wishlist` elements are `ObjectId` refs to `listings`.
- **No unique index on the array itself:** a unique multikey index would allow a listing to be saved by only one user — wrong. A **non-unique multikey index** on `wishlist` is still useful for reverse lookups ("how many users saved this listing") and future price-drop notifications.
- **Duplicates are prevented per user's array** by using an idempotent add operation + optional validator checking no repeated ids 💡. MongoDB's unique indexes do not enforce "no duplicate values inside one array" globally.
- **Ownership:** the wishlist update endpoint must use the authenticated user's `_id`, never accept a `userId` or arbitrary `wishlist` from the request body (SR-006).
- **Size:** actual wishlists are small; MongoDB's 16 MB document limit is far away. If a product decision later allows thousands of saved items **and** needs metadata such as "saved at" time or price-drop alerts (optional O-002), a separate `wishlists` collection with `(userId, listingId)` unique and `addedAt` would be the better model. That is a 💡 future option contingent on choosing O-002 — **do not add it now**.

---

## 13. Notifications Storage — 💡 Recommendation Only

> **Status:** 💡 **Recommendation.** ⚠️ **OD-12 and U-008 are unresolved.** The assignment requires notification behavior (FR-026: toasts for success/failure, sellers notified when listing approved/rejected, users notified when seller application approved/rejected, sellers notified when an order is placed, buyers notified when payment succeeds, order status updates in dashboards), but it does **not** define the delivery channel or require a notifications collection. **This proposal does not decide OD-12, does not fill the missing eighth collection (OD-06), and must not be built until your mentor approves persistent in-app notifications.**

**First decide the channel (OD-12):**

| Channel | Needs database storage? | Notes |
|---|---|---|
| Toast in the browser | ❌ No | Ephemeral feedback after an action; already an FR-026 requirement. No collection needed. |
| Persistent in-app notification center | ✅ Yes — this proposal | Allows unread badges and history across reloads. |
| Email notifications | 💡 Optional (O-005) | Would need an email provider; the notification channel decision is still open. No email collection designed here. |

### 13.1 Proposed `notifications` collection (if persistent in-app is chosen)

**Collection name:** `notifications` (proposed)
**Purpose:** stores per-user in-app notifications for marketplace events so users see an unread badge and a history. 💡 Recommendation only.

| Field | Mongoose type | Required? | Default | Source | Validation / notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | Auto | new ObjectId | 💡 | Primary key. |
| `userId` | ObjectId, ref `User` | Yes | — | 💡 | Recipient. Always derived by the backend event handler from the event, not from the client. Indexed. |
| `type` | String (controlled enum) | Yes | — | 💡 | Suggested values: `listing_approved`, `listing_rejected`, `seller_application_approved`, `seller_application_rejected`, `order_placed`, `payment_succeeded`, `order_shipped`, `order_delivered`, `order_cancelled`, `order_refunded`, `review_removed`. Validate with an enum or central constants so the UI can map icons/labels. |
| `title` | String | Yes | — | 💡 | `trim`, non-empty; max 120 chars. Short heading (for example "Listing approved"). |
| `message` | String | Yes | — | 💡 | `trim`, non-empty; max 500 chars. Never include secrets, NID details, full shipping address, or tokens. |
| `link` | String | No | none | 💡 | Relative in-app route (for example `/dashboard/seller/listings`). Reject external URLs and `javascript:` schemes 💡; keep navigation inside the app. |
| `relatedModel` | String (enum: `listing`, `order`, `sellerApplication`, `payment`, `review`) | No | none | 💡 | Type of the related record for deep-link/context. |
| `relatedId` | ObjectId | No | none | 💡 | Id of the related record (polymorphic reference, so no single Mongoose `ref`; validate the pair in the service). |
| `isRead` | Boolean | Yes | `false` | 💡 | Unread badge count filters on `false`. |
| `readAt` | Date | No | none | 💡 | Set when marked read; required only when `isRead` is `true`; clear if marked unread 💡. |
| `createdAt` | Date | Auto | now | 💡 | Ordering and retention. |

### 13.2 Rules and indexes

- **Backend-created only:** notification documents are created by event handlers inside the same service/transaction as the triggering event where practical (for example, when an admin approves a listing). Clients may only mark **their own** notifications as read (`userId` scoped to the JWT) — never create notifications.
- **Who receives what (FR-026):**
  - Listing approved/rejected → the listing's seller.
  - Seller application approved/rejected → the applicant.
  - Order placed → the seller of the listing.
  - Payment succeeded → the buyer.
  - Order status updated (shipped/delivered/cancelled/refunded) → the other party.
- **No sensitive data** in title/message/link; links are internal routes only.
- **Indexes:** `(userId ↑, isRead ↑, createdAt ↓)` for unread badge/count and recent inbox; `(userId ↑, createdAt ↓)` for the full notification list. An optional TTL index on `createdAt` (for example expire after 90 days) is a 💡 recommendation to control growth — confirm retention needs first.
- **Relationship:** N : 1 to `users`; optional logical link to a related document through `relatedModel` + `relatedId` (not a strict foreign key).

**Reminder:** this section is a proposal. If OD-12 chooses toasts only, do **not** create this collection. If the missing eighth collection (OD-06) is later confirmed to be something else, this proposal does not conflict with it.

---

## 14. Validation Rules and Unique Constraints — Summary

### 14.1 The three enforcement layers (recap)

1. **Zod on Express + React Hook Form on the client (AD-08):** reject malformed input early and show friendly field errors.
2. **Mongoose schema validation:** required fields, enums, types, min/max, string length, simple format checks, conditional required fields (for example `reviewedBy` when application is reviewed). Runs on every Mongoose create/update (use validators on updates too).
3. **MongoDB unique indexes + transactions + service rules:** prevent duplicate emails/payments/reviews under concurrency, enforce cross-document rules (role approval, order delivered before review, amount from DB, payment/order transaction).

> **Never rely on the frontend alone.** Frontend validation is only for user experience (FR-029, SR-011).

### 14.2 Unique constraints

| Collection.field | Constraint | What it guarantees | Source |
|---|---|---|---|
| `users.email` | Unique (normalized lowercase) | One account per email (SR-003). Shared with Better Auth's identity record; do not create conflicting indexes. | ✅ Assignment / Better Auth |
| `payments.orderId` | Unique | Exactly one payment document per order; blocks a second payment document on retry or duplicate processing (FR-022). Retries append to `paymentAttempts[]` inside that document. | ✅ Assignment rule + approved retry design |
| `payments.paymentAttempts.attemptId` | Unique multikey — **cross-document only** | Rejects the same `attemptId` appearing in **separate payment documents**. Does **not** detect duplicate `attemptId` values between multiple elements of the same `paymentAttempts[]`; application-level validation (Mongoose custom validator + service check/conditional filter) must reject those (§8.2, §8.4). | ✅ Approved retry design |
| `payments.paymentAttempts.transactionId` | Partial unique multikey — **cross-document only** (only when present as a string) | Rejects the same non-empty provider transaction reference across **separate payment documents/attempts** (FR-022, SR-008). Does **not** detect duplicate non-empty `transactionId` values inside the same `paymentAttempts[]`; application-level validation must reject those. Attempts without a reference omit the field entirely; never use `null`/`""`. Verify partial multikey behavior on the target MongoDB version. | ✅ Approved retry design + assignment provider reference |
| `reviews.orderId` | Unique | One review per order, only for delivered orders (enforced together with service check) (FR-032). | ✅ Assignment |
| `categories.name` | Unique with case-insensitive collation | Prevents duplicate category names. | 💡 Recommendation (not explicitly stated in assignment) |
| `categories.slug` (if added) | Unique | Clean category URLs. | 💡 Recommendation |
| `sellerApplications.userId` partial on `status = pending` | Partial unique | At most one pending application per user while keeping history. | 💡 Recommendation |
| `orders.listingId` partial unique on claiming statuses (`pending`, `confirmed`, `shipped`, `delivered`) | Partial unique | Optional extra safeguard against double-selling one pre-owned item while cancelled/refunded history remains possible; the primary guard is the atomic conditional claim + transaction (§7.6). | 💡 Recommendation |
| Better Auth tables (`session` token, `account` provider identity, etc.) | Managed by Better Auth | Duplicate sessions/accounts blocked. | ✅ Better Auth; do not redefine |

**Not a unique index:** `users.wishlist` items. Many users may save the same listing, so the array field gets a **non-unique multikey index**; duplicates within one user's list are prevented by an idempotent add operation (for example an add-to-set update) and optional validation.

> ⚠️ **Why a unique multikey index is not enough for embedded arrays:** a unique multikey index enforces uniqueness across **separate documents**, not between multiple array elements in the same document. Therefore the unique multikey indexes on `paymentAttempts.attemptId` and `paymentAttempts.transactionId` protect against duplicates across different payment documents, while **application-level validation** (Mongoose custom array/subdocument validator + service pre-check/conditional filter) must reject duplicate `attemptId` values and duplicate non-empty `transactionId` values inside one `paymentAttempts[]`.

> **Plain English — unique index vs service check:** a service check is like a receptionist reading a list before adding your name. If two people check at the exact same moment, both can pass. A unique index is a locked rule inside the database: the second write fails no matter how fast it arrives. Use both, and translate duplicate-key errors into friendly `409 Conflict` messages.

### 14.3 Cross-document business rules that Mongoose cannot enforce

| Rule | Where enforced | Why not schema-level |
|---|---|---|
| Only approved sellers create listings | Middleware + `listings` service reads current user (AD-07) | Depends on another collection (`users`) and must use current DB state |
| Only owner or admin edits a listing | Service query scoped by `_id` + `sellerId` (or admin role) | Imported from JWT/session, not document fields |
| Category cannot be deleted while listings exist | `categories` service count on `listings` | Cross-collection check (FR-019) |
| Order amount is copied from listing price | `orders` service reads listing | Server must be source of truth (SR-007) |
| Only delivered orders can be reviewed; reviewer is the buyer | `reviews` service checks order | Cross-collection state (FR-032) |
| Order creation claims listing `approved → sold`; unpaid cancel/expiry restores `sold → approved` safely | MongoDB transaction across `orders` + `listings` with conditional `status = approved` / `status = sold` updates (§7.6) | Multi-document atomicity plus race-safe conditional updates |
| Payment / order statuses move only through allowed transitions | `orders` / `payments` services | Enums allow any valid value; transitions are workflow rules |
| Payment success updates payment document (including attempt) and order in one step | MongoDB transaction across `payments` + `orders` | Multi-document atomicity (Atlas replica set) |
| Order is ineligible for another attempt once paid/refunded | Service checks + conditional single-document append/transition in `payments.paymentAttempts[]` | Embedded-array state and workflow rule |
| Admin approval updates application + user role | MongoDB transaction across `sellerApplications` + `users` | Multi-document atomicity |
| NID file reference stays private | Service projections + authorization + private storage (OD-03) | Security policy cannot be expressed as a Mongoose type |
| Listing deletion preserves order history | Service snapshot/delete guard (§6.4, §7.4) | Referential history is an application policy |
| Listings with existing orders not silently changed in a way that alters past records | Service rules + order snapshots | Historical integrity |

### 14.4 Mutable fields and default values at a glance

| Collection | Key defaults | Conditional requirements |
|---|---|---|
| `users` | `role = user`, `isBanned = false`, `wishlist = []`; `sellerStatus` absent unless seller | `sellerStatus` required only when `role = seller` |
| `categories` | `isActive = true` | — |
| `listings` | `status = pending`, `isFeatured = false`, `views = 0`; `images` min 1 | `price > 0` integer minor units; status exactly `pending | approved | rejected | sold`; seller must be approved (service); `approved` is the public/purchasable state |
| `orders` | `status = pending`, `paymentStatus = unpaid` | `shippingAddress` required; derived amounts/ids; `amount` integer minor units; currency after OD-02 |
| `payments` | Top-level `status = pending`, `paymentAttempts = []` | Unique `orderId` (one document per order); `amount` integer minor units and equal to order/attempts; `currency` after OD-02; each attempt: `attemptId` unique within the same `paymentAttempts[]` via application-level validation and across separate payment documents via unique multikey index; `transactionId` only when present (non-empty; no duplicate inside the same array via application validation; unique across separate payment documents where present via partial unique multikey index); `method` required when `paid`; status lifecycle enforced by service |
| `reviews` | `isRemoved = false` (if adopted) | `orderId` unique; order must be delivered (service) |
| `sellerApplications` | `status = pending` | `reviewedBy` + `reviewedAt` required when status is approved/rejected |
| `notifications` (💡) | `isRead = false` | `readAt` set when read; only if OD-12 chooses persistent in-app |

---

## 15. Index Strategy Summary

### 15.1 Index types in plain English

| Type | Meaning | Example here |
|---|---|---|
| **Single-field** | Index on one field | `users.role` |
| **Compound** | Index on several fields in a fixed order; serves queries using the leftmost fields | `listings (status, categoryId, price)` |
| **Unique** | Rejects duplicate values (including concurrent writes) | `reviews.orderId`, `users.email` |
| **Partial** | Indexes only documents matching a filter | `sellerApplications.userId` where `status = pending` |
| **Multikey** | Indexes each element of an array | `users.wishlist` |
| **Unique multikey (limitation)** | Unique index over an array field; enforces uniqueness **across separate documents only**, not between multiple elements of the same document's array. Same-array duplicates require application-level validation. | `payments.paymentAttempts.attemptId`, partial `payments.paymentAttempts.transactionId` (cross-document protection) + custom validators/service checks (within-array duplicates) |
| **Text** | Full-text word search; one text index per collection | `listings (title, description)` |
| **TTL** (time-to-live) | MongoDB automatically deletes documents after a time | optional for old `notifications` (💡) |

### 15.2 Master index plan

| Collection | Index | Phase | Serves | Source |
|---|---|---|---|---|
| `users` | `email` unique (normalized lowercase) | **Initial** | Login and uniqueness (SR-003); owned/created once with Better Auth coordination | ✅ |
| `users` | `(role ↑, sellerStatus ↑)` | **Initial** | Admin seller filters, pending sellers (FR-019) | 💡 |
| `users` | `wishlist` non-unique multikey | **Deferred** | Future saved-by-listing reverse lookup (O-002); wishlist page reads own user by `_id` | 💡 |
| `users` | `(name text, email text)` | **Deferred** | Admin user search (FR-019, W-006) once search is implemented and slow | 💡 |
| `users` | `(role ↑, createdAt ↓)` | **Deferred** | Recent users admin list once user volume makes it slow | 💡 |
| `categories` | `name` unique, case-insensitive collation | **Initial** | Prevent duplicate category names | 💡 |
| `categories` | `slug` unique (only if optional slug adopted) | **Initial** | Clean category route lookup | 💡 |
| `categories` | `isActive` | **Deferred** | Category collection is small; add only if filtering becomes slow | 💡 |
| `listings` | `(status ↑, categoryId ↑, price ↑)` | **Initial** | Browse/filter `status = approved` by category and price (FR-011, FR-014) | ✅ core |
| `listings` | `(status ↑, createdAt ↓)` | **Initial** | Newest-first public browse/home for `status = approved` (FR-015) | ✅ core |
| `listings` | `(status ↑, views ↓)` | **Initial** | Popular sort for `status = approved` (FR-015) | ✅ core |
| `listings` | `(sellerId ↑, status ↑)` | **Initial** | Seller "My Listings" and status counts, including `approved` as dashboard "active listings" (FR-018) | ✅ core |
| `listings` | `(isFeatured ↑, status ↑)` | **Initial** | Home featured query `{ isFeatured: true, status: "approved" }` (FR-008) | ✅ core |
| `listings` | text `(title, description)` | **Initial** | Search (FR-013) | ✅ core |
| `listings` | `categoryId` single-field | **Deferred** | Category delete guard across all statuses (FR-019); add when listing volume makes it slow | 💡 |
| `listings` | `(status ↑, location ↑)` | **Deferred** | Optional location filter (FR-014); add only on measured need | 💡 |
| `listings` | `(status ↑, condition ↑)` | **Deferred** | Optional condition filter (FR-014); add only on measured need | 💡 |
| `orders` | `(buyerId ↑, createdAt ↓)` | **Initial** | My Orders (FR-017) | ✅ core |
| `orders` | `(sellerId ↑, createdAt ↓)` | **Initial** | My Sales (FR-018) | ✅ core |
| `orders` | `(status ↑, createdAt ↓)` | **Initial** | Admin order filters by status + date (FR-019) | ✅ core |
| `orders` | `(paymentStatus ↑, createdAt ↓)` | **Initial** | Admin order filter by payment status (FR-019) | ✅ core |
| `orders` | `listingId` single-field | **Initial** | Full order history for a listing across all statuses | ✅ core |
| `orders` | `listingId` partial unique where `status in [pending, confirmed, shipped, delivered]` | **Optional safeguard** | Extra database-level guard against two claiming orders for one listing while cancelled/refunded history remains possible | 💡 |
| `orders` | `createdAt ↓` single-field | **Deferred** | Admin unfiltered newest-first list if it becomes slow | 💡 |
| `orders` | `(sellerId ↑, status ↑, paymentStatus ↑)` | **Deferred** | Seller pending-shipment/summary filters if measured slow | 💡 |
| `payments` | `orderId` unique | **Initial** | Exactly one payment document per order (FR-022) | ✅ |
| `payments` | `paymentAttempts.attemptId` unique multikey | **Initial** | Unique attempt IDs across **separate payment documents** only; same-document `paymentAttempts[]` duplicates rejected by application-level validation | ✅ approved design |
| `payments` | `paymentAttempts.transactionId` partial unique multikey | **Initial** | Unique provider reference across **separate payment documents** only where present; omits attempts without a reference; same-document non-empty duplicates rejected by application-level validation. Verify partial multikey behavior on target MongoDB version | ✅ approved design / SR-008 |
| `payments` | `(status ↑, createdAt ↓)` | **Initial** | Admin Manage Transactions by top-level status, newest first (FR-019); `paid` feeds revenue summaries | ✅ core |
| `payments` | `createdAt ↓` top-level single-field | **Deferred** | Admin unfiltered newest-first transactions if it becomes slow | 💡 |
| `payments` | `(paymentAttempts.status ↑, paymentAttempts.createdAt ↑)` | **Deferred** | Timed-expiry/cleanup lookup for stale pending attempts once that policy is chosen | 💡 |
| `reviews` | `orderId` unique | **Initial** | One review per order (FR-032) | ✅ |
| `reviews` | `(sellerId ↑, createdAt ↓)`, `(reviewerId ↑, createdAt ↓)`, `(listingId ↑, createdAt ↓)` | **Initial** | Seller reviews, My Reviews, listing reviews | ✅ core |
| `reviews` | `(sellerId ↑, rating ↑)`, `createdAt ↓` | **Deferred** | Rating aggregation and admin list if slow | 💡 |
| `sellerApplications` | partial unique `userId` where `status = pending` | **Initial** | At most one pending application per user | 💡 |
| `sellerApplications` | `(status ↑, createdAt ↑)`, `(userId ↑, createdAt ↓)` | **Initial** | Admin queue oldest-first, applicant history | ✅ core |
| `notifications` (💡 only if persistent in-app chosen) | `(userId ↑, isRead ↑, createdAt ↓)`, `(userId ↑, createdAt ↓)` | **Conditional on OD-12** | Unread badge and notification inbox | 💡 |
| Better Auth tables | Adapter-defined | **Better Auth-managed** | Sessions/accounts/verifications | ✅ Better Auth |

### 15.3 Index management recommendations 💡

- **Create indexes through an explicit deployment/initialization step** (for example a documented startup/setup script or migration) so every environment has the same indexes.
- **Do not auto-sync/drop indexes blindly** on a shared Better Auth collection; let Better Auth own its indexes and keep custom Mongoose indexes additive.
- **Avoid over-indexing:** every index consumes storage and slows writes. Start with the core indexes above; add optional filter indexes only when real queries are slow.
- **Match indexes to query shape:** filter on equality fields first, then range/sort fields. Use `explain()` during development to see whether a query uses an index.
- **Do not rely on unique multikey indexes for duplicates inside one array:** they protect across separate documents only. Keep the `paymentAttempts.attemptId` and partial `paymentAttempts.transactionId` unique multikey indexes for cross-document protection, and enforce no duplicate `attemptId` / non-empty `transactionId` within the same `paymentAttempts[]` through application-level validation and conditional updates/tests.
- **Indexes are not authorization:** an index makes a query fast; it does not stop IDOR. Every protected query must also filter by the authenticated user's ownership (SR-006).

---

## 16. Aggregation Pipelines for Dashboards (✅ T-005, T-006)

> **Plain English — aggregation pipeline:** a series of stages that transforms documents one step at a time, like an assembly line. `$match` filters, `$group` bundles and computes totals/counts/averages, `$sort` orders results, `$lookup` joins another collection (like a SQL join), `$project` picks/renames fields, `$unwind` flattens an array, `$facet` runs several summaries in one query, and `$dateToString` turns dates into month buckets.
>
> ✅ The assignment requires dashboard statistics to be computed on the **backend with MongoDB aggregation pipelines** — never by loading all records into the browser (T-005, T-006).

### 16.1 General pipeline rules for beginners

1. **`$match` first.** Filter on indexed fields (`sellerId`, `buyerId`, `status`, `paymentStatus`, date range) so the pipeline touches as few documents as possible.
2. **Choose the right source of truth:**
   - Order counts and workflow states → `orders`.
   - Money totals (revenue) → `payments` with verified top-level `status = paid` (net of `refunded` where needed), because the single payment document and its verified successful attempt are authoritative.
   - Listing counts/status distribution → `listings`; use the approved statuses (`pending`, `approved`, `rejected`, `sold`) and treat dashboard "active listings" as `approved`.
   - Seller trust/ratings → `reviews` (exclude removed reviews).
2. **Use `$group` with `_id: null`** for a single platform-wide total (for example total revenue), or `_id: "$sellerId"` to group per seller.
3. **Monthly trends:** bucket by year-month using `$dateToString` on `createdAt` (or verified `paidAt` for revenue). Store UTC dates; decide one reporting timezone (💡 recommendation: Asia/Dhaka if the business reports in local time) so months do not shift.
4. **Use `$lookup` after the summary,** not before: aggregate to a small result set, then join user/listing/category names for display, and `$project` only safe fields.
5. **Never `$sum` across mixed currencies** — OD-02 currency must be resolved first.
6. **Match the aggregation to indexes:** `$match` uses the same indexes as `find` (for example `{sellerId, createdAt}`).

### 16.2 Dashboard metrics → collections → pipeline shape

| Dashboard | Metric | Collections | Pipeline idea (described) |
|---|---|---|---|
| **Admin overview** | Total users | `users` | `$match role = user` → `$count` |
| | Total sellers (pending + approved) | `users` | `$match role = seller, sellerStatus in [pending, approved]` → `$group` by sellerStatus → counts |
| | Total listings by status (pending, approved, rejected, sold) | `listings` | `$group` by `status` → counts; the dashboard's "active listings" metric is the count of `status = approved` (FR-018). No `active` status exists |
| | Total orders | `orders` | `$count` or `$group _id: null` |
| | Total revenue | `payments` | `$match status = paid` (top-level summary of a verified successful attempt) → `$group _id: null` → `$sum amount` |
| | Monthly listing trends | `listings` | `$group` by year-month of `createdAt` → `$sum: 1` → `$sort` by month |
| | Monthly order trends | `orders` | `$group` by year-month of `createdAt` → `$sum: 1` → `$sort` by month |
| | Monthly revenue trends | `payments` | `$match status in [paid, refunded]` (or as policy requires) → group by year-month of the successful attempt's `paidAt` (💡) or document `createdAt` → `$sum amount`; do not count failed attempts as revenue |
| **Admin analytics (T-006)** | Listing status distribution | `listings` | `$group` by status → `$sum: 1` |
| | Most popular categories by listing count | `listings` → `categories` | `$group` by `categoryId` → `$sum: 1` → `$sort` count descending → `$limit` → `$lookup` category name/image → `$project` |
| | Pending seller application counts | `sellerApplications` | `$match status = pending` → `$count` |
| | Seller application approval trends | `sellerApplications` | `$match status in [approved, rejected]` → `$group` by year-month of `reviewedAt` and status → counts |
| **Admin management** | Order filters by status/payment/date | `orders` | `$match` filter (status/paymentStatus/date range) → `$sort createdAt ↓` → pagination; `$lookup` buyer/seller/listing names |
| | Transactions monitor | `payments` → `orders` | `$match` top-level status/date → `$sort createdAt ↓` → `$lookup` order → buyer/seller; `$project` safe summary fields plus attempt count/last attempt status — never full `gatewayResponse` or secrets |
| **Seller dashboard** | Totals per seller (listings, orders, revenue) | `listings`, `orders`, `payments` | See dedicated multi-collection recipe below; or combine with `$facet` |
| | Listings by status for seller | `listings` | `$match sellerId = me` → `$group` by status → counts |
| | Seller revenue / orders received | `payments` → `orders` | `$match` verified paid payments → `$lookup` order by `orderId` → `$match order.sellerId = me` → `$group` → `$sum amount`, `$sum: 1`; `amount` is integer minor units and currency is not mixed (OD-02) |
| | Pending shipments | `orders` | `$match sellerId = me, status = confirmed` → count/list (`paymentStatus = paid`) |
| | Seller recent orders | `orders` | `$match sellerId = me` → `$sort createdAt ↓` → `$limit` → `$lookup` buyer/listing |
| | Seller rating (trust) | `reviews` | `$match sellerId = me, isRemoved = false` → `$group` → `$avg rating`, `$sum: 1`; optional distribution by rating |
| **User dashboard** | Total orders placed | `orders` | `$match buyerId = me` → `$count` |
| | Total amount spent | `orders` | `$match buyerId = me, paymentStatus = paid` → `$group _id: null` → `$sum amount` |
| | Wishlist count | `users` | Read own user document → `$size` of `wishlist` (no heavy aggregation needed) |
| | Recent orders | `orders` | `$match buyerId = me` → `$sort createdAt ↓` → `$limit` → `$lookup` listing title/image |
| | Recent reviews | `reviews` | `$match reviewerId = me` → `$sort createdAt ↓` → `$limit` |

### 16.3 Example recipe — total listings, orders, and revenue per seller (T-006)

Goal: one row per seller with total listing count, total orders, and total revenue.

1. Start from the authoritative money collection `payments`, `$match` verified top-level `status = paid` (the document with the successful attempt; do not count failed attempts).
2. `$lookup` the matching `orders` document by `orderId`, then `$group` by `order.sellerId`: total orders (`$sum: 1`) and total revenue (`$sum: "$amount"` in integer minor units).
3. `$lookup` `users` by `sellerId` to get name/business name; `$lookup` `listings` by `sellerId` (or a separate `listings` `$group` by `sellerId` then `$lookup` into the result) to compute total listings (count by status and derive "active listings" as `approved`); `$unwind` if needed.
4. `$project` only safe fields (business name, counts, revenue — **no** email/phone/address unless the viewer is authorized).
5. `$sort` by revenue descending for ranking.

> 💡 For a single seller's own dashboard, add `$match { sellerId: currentUser }` as the **first** stage so the index `(sellerId, ...)` is used and one seller cannot trigger a platform-wide scan. For admin analytics, keep date-range filters early and paginate large result sets.

### 16.4 Performance tips for pipelines

- Keep `$match` before `$group` and before `$lookup`; use indexes on the `$match` fields.
- Use `$project` early to drop sensitive and unused fields (for example never carry `gatewayResponse`, `shippingAddress`, or NID references into dashboard results).
- For monthly trends, bound the date range (for example last 12 months) so the pipeline does not scan the entire history.
- Use `$facet` only after an initial `$match` when the dashboard needs several summaries from the same filtered set; test performance with realistic data.
- Cache later only if dashboards become slow; no extra collections or caching layers are needed for the assignment's scale.

---

## 17. Security and Data-Consistency Review

> This section checks the design like a reviewer would: **what sensitive data exists, who can touch it, and where inconsistencies could creep in.** The database design supports security; the backend service and middleware actually enforce it (SR-004 … SR-012).

### 17.1 Sensitive data map

| Data | Where stored | Sensitivity | Rules |
|---|---|---|---|
| Passwords | Better Auth `account` (hashed credential only) | **Critical** | Never plain text; never in `users`; never in API responses, logs, or AI prompts (SR-001). Min 6 chars + upper/lower enforced at auth boundary (U-009). |
| Sessions / tokens | Better Auth `session` / `verification` | **Critical** | Secret; never returned by marketplace APIs; never logged; logout invalidates session (SR-002). |
| Email | `users.email` | PII | Unique; returned only where needed; not exposed to AI prompts; not shown publicly to other users. |
| Phone / address | `users.phone`, `users.address` | PII | Optional; visible to the owner and admins only; never public in listing cards or AI prompts. |
| Shipping address | `orders.shippingAddress` | PII | Visible only to the buyer of that order, its seller, and admins. Never in public endpoints, logs, AI prompts, or other users' orders (SR-006). |
| NID / document | `sellerApplications.nidOrDocument` (**private reference only**) | **Highly sensitive** | Never public URL; never returned by public seller APIs or AI; only applicant and authorized admins (OD-03 decides storage/access). Never log the document or its storage key. |
| Business name/description | `users`, `sellerApplications` | Public (once approved seller) | Approved seller business info appears on listings; application history and `reviewNote` are not public. |
| Payment transaction data | Top-level `payments.orderId`, `amount`, `currency` (after OD-02), `status`; embedded `payments.paymentAttempts[]` fields `attemptId`, `transactionId` (when present), `amount`, `currency`, `method`, `status`, `gatewayResponse`, failure details | Confidential | `gatewayResponse` sanitized **per attempt**; **never** card numbers/CVV/bank credentials/API secrets. Payment document and all attempt history shown only to the order's buyer, seller, and admins as appropriate. |
| Wishlist | `users.wishlist` | Private preference | Only the owner sees it; admin analytics use counts only if needed. |
| Reviews | `reviews.comment` | Public user content | Display after output encoding to prevent XSS; moderation state (`isRemoved`) hides abusive reviews (FR-019). |
| Roles / ban state / featured flag | `users.role`, `sellerStatus`, `isBanned`; `listings.isFeatured` | Security-sensitive metadata | Admin-only changes; JWT reloads current DB state so changes apply immediately (AD-07). |

### 17.2 Mass assignment — fields the client must never set directly

| Collection | Fields clients must never supply (or change) directly | Who may change them |
|---|---|---|
| `users` | `role`, `sellerStatus`, `isBanned`, `email` (except through Better Auth), `wishlist` (except through wishlist endpoints for own account), password (auth service only) | Better Auth (signup/credentials), admin-only service (role/sellerStatus/ban), dedicated wishlist endpoints |
| `listings` | `sellerId`, `status` (approval/sold), `isFeatured`, `views` | Seller creates pending listing; admin approves/rejects/features; server increments views |
| `orders` | `buyerId`, `sellerId`, `listingId`, `amount`, `status`, `paymentStatus` | Derived server-side at creation; order/payment services for lifecycle |
| `payments` | `orderId`, top-level `amount`, `currency`, `status`, `paymentAttempts[]`, and every attempt field (`attemptId`, `transactionId`, attempt `status`/`amount`/`currency`/`method`, provider references, `gatewayResponse`, failure/refund fields) | Payment service only after server-side gateway verification; retries append conditionally inside the one document |
| `reviews` | `reviewerId`, `sellerId`, `listingId`, `orderId` (derived from the user's own delivered order) | Buyer creates for own delivered order; admin can moderate only |
| `sellerApplications` | `status`, `reviewedBy`, `reviewedAt`, `nidOrDocument` (upload via controlled endpoint once OD-03 resolved) | Applicant submits details; admin reviews decisions |
| `notifications` (💡) | `userId`, `type`, `title`, `message`, `link`, `relatedId`, `relatedModel` | Backend event handlers only; user may only mark own as read |

> **Plain English — mass assignment:** if an API blindly copies the whole request body into the database document, a malicious user can add `"role": "admin"` or `"status": "delivered"` or `"amount": 1` to the JSON. The fix is an explicit allowlist of fields per endpoint plus server-side derivation of privileged fields.

### 17.3 Consistency and concurrency safeguards

| Risk | Safeguard in this design | Where |
|---|---|---|
| Two people register the same email | Unique index on lowercase `users.email`; handle duplicate-key error as friendly conflict | §4, §14.2 |
| Duplicate user identities | **Approved OD-04:** one shared `users` collection for Better Auth + Mongoose; one credential in Better Auth `account`; JWT `sub` → `users._id` mapping verified during implementation | §4.1, §4.4 |
| Banned user keeps access with old token | Express reloads user by `_id` on every protected request and checks `isBanned`, `role`, `sellerStatus` (AD-07); exact id mapping verified in §4.4 | §4, architecture §6.4 |
| Pending seller creates listings via API | `requireApprovedSeller` middleware + service re-check on current DB user | §6.3, §6.4 |
| Buyer changes amount in request | Server reads listing price → stores `orders.amount` integer minor units; payment service requires top-level `payments.amount` and every attempt's `amount` to exactly equal `orders.amount` | §7.4, §8.4 |
| Double-selling one pre-owned listing | Atomic conditional claim (`approved → sold`) + order creation in one transaction; optional partial unique index on claiming orders; safe conditional `sold → approved` restore on unpaid cancel/expiry | §7.5, §7.6 |
| Paying a cancelled/refunded order | Payment service refuses unless order is `pending` and `paymentStatus` is `unpaid`/`failed` and no paid/refunded attempt exists | §8.4, §9.3 |
| Duplicate payment for one order | Unique `payments.orderId` ensures one payment document; retries append to `paymentAttempts[]` only when no pending/paid/refunded attempt exists | §8.5 |
| Second successful attempt for one order | Conditional single-document update allows only a `pending` attempt to become `paid` when no paid/refunded attempt exists; paid/refunded order cannot start a new attempt | §8.4 |
| Failed attempt hidden or overwritten on retry | `paymentAttempts[]` is append-only; failed attempts remain recorded forever; application-level validation rejects duplicate `attemptId` and duplicate non-empty `transactionId` within the same array; unique multikey indexes protect `attemptId`/present `transactionId` across separate documents; latest attempt is the last array element | §8.2, §8.4, §8.5 |
| Duplicate/replayed gateway webhook | Server verification; idempotent conditional update only when state changes; application-level validation prevents duplicate `attemptId` and non-empty `transactionId` inside the same `paymentAttempts[]`; unique multikey `paymentAttempts.attemptId` and partial unique multikey `paymentAttempts.transactionId` protect across separate payment documents where present; conditional updates and webhook idempotency remain additional safeguards | §8.4, §8.5, §9.3 |
| Browser redirect claims success | Never trust client redirect; status changes only after server-side verification | §9.3 |
| Order updated but payment fails (or vice versa) | One MongoDB transaction for payment document (including attempt) + order writes (Atlas replica set) | §8.4, §9.3 |
| Duplicate review for one order | Unique `reviews.orderId` + delivered-order service check | §10.4 |
| User reviews someone else's order | `reviewerId` derived from JWT; must equal `order.buyerId`; ownership-scoped queries | §10.4 |
| Seller edits/deletes listing and breaks order history | Order-time `amount` (required) + recommended title/image snapshot; restrict/soft-hide deletion; no cascading rewrite of orders/reviews/payments | §6.3, §7.2 |
| Deleting a category in use | Service delete guard counting listings; prefer deactivation | §5.3 |
| Duplicate wishlist entries | Idempotent add operation; optional validator; non-unique multikey index only | §12 |
| Broken wishlist references after listing removal | Hide missing listings on read; clean references when hard-deleting an order-free listing | §12 |
| Admin approves application but user stays `user` (or reverse) | Single transaction updating `sellerApplications` + `users` | §11.4 |
| Refund without audit trail | Recommended `refundedAt`/`refundedBy`/`refundReason` on the successful attempt; provider verification before update; other failed attempts stay unchanged | §8.2, §8.4 |
| IDOR — user edits another user's URL id | Ownership-scoped queries in every service; admin override only via role check; return 404 when not owned | §7.4, architecture §7.6 |
| Orphan references | No DB foreign keys; service existence checks + delete guards + soft-hide over delete | §2.5 |
| Mixed currencies in totals | OD-02 must be resolved before building checkout/analytics; never sum mixed currencies | §2.2, §16.1 |

### 17.4 Security rules for the database layer

- **Least exposure:** API responses must use safe projections/DTOs; never return full user documents (password/account fields), full application documents containing NID references, or unsanitized gateway payloads to the browser.
- **Least privilege for DB access:** Express and Next.js use MongoDB connection strings from environment variables (never committed); separate dev/prod databases (SR-012, D-003).
- **Do not log secrets:** no passwords, tokens, NID references/documents, full gateway payloads, or complete shipping addresses. Log ids and error codes; redact sensitive fields.
- **No raw file bytes in MongoDB:** NID/documents live in private storage (OD-03); MongoDB stores only the private reference.
- **XSS / injection hygiene:** user-generated fields (`name`, `title`, `description`, `comment`, `businessDescription`) are stored as plain strings, not HTML; the frontend renders them safely; backend validates types/lengths.
- **Soft moderation / deletion:** preserve financial and review history; hard-delete only where no downstream history exists (or where the mentor approves retention rules for NID documents).
- **Banned user content:** banning a seller should prevent new listings/actions; existing listings/sales remain for order history and admin review per policy. Decide whether listings of a banned seller stay visible (not specified — ask mentor if needed).

### 17.5 Retention and audit notes 💡

- **Users:** never hard-delete; use `isBanned`.
- **Orders / payments / reviews:** keep as financial and trust history; do not cascade delete.
- **Seller applications:** keep decisions for audit; whether rejected applicants' NID documents are deleted after a retention period is part of OD-03.
- **Listings with history:** hide/archive rather than erase.
- **Notifications (if built):** optional TTL retention (for example 90 days) to avoid unbounded growth.

---

## 18. Open Decisions That Affect the Schema

These are **not decided** here. Each one is a guardrail against silently guessing. **OD-04 and OD-07 are now APPROVED / CLOSED** and are no longer open decisions. Payments/currency, private NID storage, JWT transport, notification channel, and the eighth collection remain unresolved.

### 18.1 Approved and closed decisions (no longer open)

| ID / ref | Decision | Status | What was finalized | Where reflected |
|---|---|---|---|---|
| **OD-04** | Shared identity collection | ✅ **APPROVED / CLOSED** | **One shared `users` collection** for Better Auth and Express/Mongoose in the same Atlas database. Better Auth owns authentication fields/credentials; Express manages marketplace fields. The separate-user-collection alternative is removed. Implementation must still verify Better Auth MongoDB adapter compatibility, collection naming, custom fields, ID format, and JWT `sub` mapping. | §1.2, §1.5, §4, §14.2, §17.3, §19.2, §20.2 |
| **OD-07** (U-005) | Listing status values and workflow | ✅ **APPROVED / CLOSED** | **Exactly four statuses:** `pending`, `approved`, `rejected`, `sold`. `active` is removed from the enum, examples, queries, indexes, transitions, and documentation. `approved` = publicly visible and available to purchase. Dashboard "active listings" counts `approved`. Order creation atomically claims `approved → sold`; cancelling/expiring an unpaid order restores `sold → approved` only through a safe conditional transaction. | §3.1, §6.1–§6.6, §7.6, §9, §12, §14.4, §16, §19.2, §20.2 |
| **Payment retry design** | One payment document per order | ✅ **APPROVED** | One `payments` document per order with unique `orderId`; embedded append-only `paymentAttempts[]` preserves every attempt (unique `attemptId`, provider `transactionId` when available, status, amount/currency, method when available, timestamps, sanitized response, failure info). Retry appends; failed attempts are never overwritten. Last array element = current/latest attempt. Application-level validation rejects duplicate `attemptId` and duplicate non-empty `transactionId` values inside the same `paymentAttempts[]`; unique multikey indexes provide cross-document protection only. Conditional updates prevent a second successful attempt; webhooks are idempotent; payment + order writes are transactional; no required top-level `transactionId`; partial unique index for provider references where present. | §8, §9, §14.2, §15.2, §17.3, §19.2 |
| **Money convention** | Integer minor units | ✅ **APPROVED** | `listings.price`, `orders.amount`, `payments.amount`, and every `payments.paymentAttempts[].amount` store **integer minor units** (safe integers, `> 0`). Currency remains unresolved (OD-02); no USD, BDT, Stripe, or SSLCommerz is hard-coded. Once a currency is selected, conversion exponent and display formatting must follow that currency's minor-unit exponent — not an assumption of dividing by 100 or two decimal places. | §2.2, §6, §7, §8, §14.4, §16 |

### 18.2 Still-open decisions (do not silently assume)

| ID / ref | Decision | Status | What is NOT decided yet | Schema impact / what we did |
|---|---|---|---|---|
| **OD-02** (U-011) | Payment gateway (**Stripe or SSLCommerz**) + **currency** (USD vs BDT) | ⚠️ **Unresolved** | Provider, currency, exact allowed `payments.paymentAttempts[].method` values, exact shape of `gatewayResponse`, provider conversion rules, the selected currency's minor-unit exponent and display formatting | `amount` fields are approved integer minor units `Number`; no currency value chosen; `currency` fields required only after OD-02; `method` values/provider-neutral until provider chosen; conversion/display formatting must use the selected currency's exponent rather than assuming divide-by-100; **do not build checkout** |
| **OD-03** | Private **NID/document storage** provider/access | ⚠️ **Unresolved** (public product/profile images are Cloudinary per AD-03) | Where private files live, how admins access them, retention/deletion | `nidOrDocument` stores a **private reference only**; value format/upload flow blocked until OD-03; never public URL |
| **OD-05** | JWT transport (Bearer header vs cookie) | ⚠️ **Open** | How tokens travel; CSRF approach if cookie | Minimal schema impact; Better Auth `session` remains; do not store long-lived tokens in `localStorage` |
| **OD-06** (U-001) | **Missing eighth collection** (#7) | ⚠️ **Unresolved** | Whether #7 exists and what it is (possibly a typo) | 7 assignment collections + Better Auth tables only; **no eighth collection invented**; notifications proposal is not #7 |
| **OD-09** | AI access: guests vs logged-in only | ⚠️ **Open** | Who can call AI; rate limits | No AI chat history collection designed; AI receives only safe listing fields |
| **OD-10** | Can an admin act as buyer/reviewer? | ⚠️ **Open** | Whether admin can create orders/reviews | No schema change; service rule pending; do not add DB constraint assuming an answer |
| **OD-12** (U-008) | Notification channel (toast / persistent in-app / email) | ⚠️ **Open** | Whether storage is needed at all | `notifications` collection is a 💡 proposal only; toasts need no storage; email optional O-005 |
| **U-006** | Sell-registration vs `sellerApplications` data mismatch | ⚠️ **Open** | Whether Sell signup also collects business/NID or a later application is created | Schema supports `role=seller, sellerStatus=pending` and applications; do not assume the flow |
| **U-007** | Resulting `sellerStatus` on admin "promote to seller" | ⚠️ **Open** | Whether promoted seller is `approved` immediately | Do not hard-code; service decision pending |
| **U-013** | When/how `listings.views` increments | ⚠️ **Open** | Definition of a "view" (page load vs unique visitor) | Field exists default `0`, integer min 0; increment policy pending |
| **Payment policy details** | Timer duration, attempt cap, rejected-listing resubmission | ⚠️ **Unconfirmed** | Whether unpaid orders expire after a timeout and after how long; max attempts per order; whether rejected listings may be edited and resubmitted | Retry/attempt-cap conditional append is designed without inventing a number; optional cleanup index deferred until timer policy chosen; rejected→pending resubmission not enabled by assumption |
| **O-002 / O-005** | Price-drop notifications / email notifications | Optional — not selected | Whether these features are built | Not designed; separate wishlist metadata collection would be needed only if O-002 chosen |

**Summary of unresolved headline gaps:** **payment gateway and currency (OD-02)**, **private NID storage (OD-03)**, **JWT transport (OD-05)**, **the missing/eighth collection (OD-06)**, **AI access (OD-09)**, **admin as buyer/reviewer (OD-10)**, **notification channel (OD-12)**, plus **U-006/U-007/U-013 and timer/attempt-cap/resubmission policy details** remain **unresolved**; this design does not assume answers for them.

---

## 19. Requirement Coverage Checklist

### 19.1 Your Stage 3 instructions → where answered

| # | Requested item | Where |
|---|---|---|
| 1 | Identify every required collection from the assignment | §1.1 |
| 2 | Identify the unresolved eighth collection without inventing it | §1.1, §18, §19 |
| 3 | Design users + Better Auth integration without duplicate identities | §4 |
| 4 | Design categories | §5 |
| 5 | Design listings | §6 |
| 6 | Design orders | §7 |
| 7 | Design payments | §8 |
| 8 | Design reviews | §10 |
| 9 | Design sellerApplications | §11 |
| 10 | Design wishlist storage | §12 |
| 11 | Propose notification storage clearly marked as recommendation | §13 |
| 12 | Define fields, data types, required fields, default values | §4 – §11 field tables |
| 13 | Define MongoDB ObjectId references | §2.5, §3.1, §3.2, each collection's field table |
| 14 | Explain one-to-one and one-to-many relationships | §3.3, §3.4 |
| 15 | Define validation rules and unique constraints | Each collection + §14 |
| 16 | Recommend database indexes | Each collection + §15 |
| 17 | Explain what is embedded vs referenced | §3.4, §2.5 |
| 18 | Design order and payment status separately | §9 |
| 19 | Explain MongoDB aggregation for admin and seller dashboards | §16 |
| 20 | Provide Mermaid ER diagrams | §3.1 (core marketplace), §3.2 (identity/auth/onboarding) |

### 19.2 Assignment requirement traceability

| Requirement | What the database design provides |
|---|---|
| **T-004 collections/fields** | All 7 listed collections and every listed field are present with matching names in §4–§11. Extra fields are marked 💡; missing #7 stays unresolved. |
| **FR-001 / FR-002 (registration, login)** | `users` identity fields + Better Auth `session`/`account`; role defaults (`user` / `seller+pending`). |
| **FR-003 (become a seller)** | `sellerApplications` with `businessName`, `businessDescription`, `nidOrDocument` (private ref), `status`, `reviewedBy`, `reviewedAt`; approval updates `users`. |
| **FR-004 / SR-004 … SR-006 (RBAC, ownership)** | `role`, `sellerStatus`, `isBanned` reloaded from `users`; indexed/ownership-scoped reference fields (`sellerId`, `buyerId`, `reviewerId`, etc.). |
| **FR-008 (featured home listings)** | `listings.isFeatured` + `(isFeatured, status)` index. |
| **FR-013 … FR-016 (search/filter/sort/pagination)** | Text index on title/description; compound indexes on status/category/price/createdAt/views; location/condition optional indexes; stable sorted pagination. |
| **FR-017 (user dashboard)** | `orders.buyerId`, `reviews.reviewerId`, `users.wishlist`; indexes for buyer orders, reviews, wishlist multikey. |
| **FR-018 (seller dashboard)** | `listings.sellerId`, `orders.sellerId`, `orders.status/paymentStatus`; history snapshot recommendations. |
| **FR-019 (admin dashboard + moderation)** | Admin indexes on role/status/createdAt/paymentStatus; soft moderation recommendations; refund audit recommendations; category delete guard. |
| **FR-020 … FR-022, T-010 (payments)** | One `payments` document per order with unique `orderId`; embedded append-only `paymentAttempts[]` preserving failed attempts; per-attempt `attemptId` with application-level validation preventing duplicates inside the same `paymentAttempts[]` and a unique multikey index for cross-document uniqueness; optional `transactionId` with application-level validation preventing duplicate non-empty values inside the same array and a partial unique multikey index where present for cross-document uniqueness; sanitized per-attempt `gatewayResponse`; top-level payment summary + `orders.paymentStatus`/`status`; approved integer minor units; server-side amount source; transaction with order; separate status design (§8, §9). |
| **FR-026 / U-008 (notifications)** | FR-026 events mapped to optional notifications proposal §13; no assumption about channel. |
| **FR-029 / SR-011 (validation)** | Mongoose field validation + Zod + unique indexes + service rules (§14). |
| **FR-032 (business rules)** | Separate order/payment status (§9); exactly four listing statuses with approved as public/purchasable and atomic approved→sold claim + safe sold→approved restore (§6.3, §7.6); one review per delivered order via unique `reviews.orderId`; duplicate payment prevention via one document + conditional attempt updates + application-level same-array duplicate checks + unique multikey indexes for cross-document duplicates. |
| **T-005 / T-006 (aggregation analytics)** | §16 recipes for all listed admin/seller/user metrics; indexed `$match` first. |
| **SR-001 / SR-003 (password, unique accounts)** | Hashed credentials in Better Auth `account`; never plain password in `users`; unique normalized `users.email`. |
| **SR-002 / W-007 (sessions survive reload)** | Better Auth `session` collection (AD-01). |
| **SR-007 / SR-008 (payment security/integrity)** | Database-derived integer minor-unit amounts, application-level validation rejecting duplicate `attemptId` and duplicate non-empty `transactionId` within the same `paymentAttempts[]`, cross-document unique multikey attempt-ID index and partial unique multikey provider-reference index where present, unique `payments.orderId` one-document-per-order, conditional single-document attempt transitions, idempotent webhook handling, transactions with order update. |
| **SR-012 / D-003 (secrets)** | No secrets or credentials stored in collections; connection strings/keys live in server environment variables. |
| **T-003 / AD-01 / AD-02 / AD-07** | **OD-04 approved:** one shared `users` collection; verify Better Auth native adapter compatibility, collection naming, custom fields, ID format, and Express JWT `sub` → user `_id` mapping during implementation; Express Mongoose reads current role/ban state. |
| **AD-03** | `profileImage` and `listings.images` store Cloudinary public URLs; NID reference remains private/blocked. |
| **AD-05** | `users.wishlist[]` actively used and indexed; separate wishlist page supported (§12). |

---

## 20. Glossary and Suggested Next Steps

### 20.1 Beginner glossary (database terms used here)

| Term | Plain-English meaning |
|---|---|
| **ODM / Mongoose** | Library that defines document shapes/validation and talks to MongoDB for Express. |
| **Schema / Model** | Schema = written shape and rules; model = tool to query one collection. |
| **ObjectId** | MongoDB's automatic unique id for a document; used to reference other documents. |
| **Reference / `populate`** | Storing another document's `_id`; `populate` fetches the referenced document for display. |
| **Embedding** | Putting data inside the parent document (for example `images[]` or `wishlist[]`). |
| **Snapshot** | A copy of a value at a moment in time (for example order amount/title) so later edits do not rewrite history. |
| **Denormalization** | Intentionally storing a copy of data for speed/history (for example `orders.paymentStatus`, `reviews.sellerId`); must be kept consistent by service/transaction. |
| **Validation** | Checking data shape/rules before saving (types, required, enum, min/max). |
| **Enum** | A fixed list of allowed string values. |
| **Index** | A lookup structure that speeds queries. |
| **Compound index** | Index on several fields in a defined order. |
| **Unique index** | Index that rejects duplicate values across separate documents (for example email, payment order id). |
| **Unique multikey index** | A unique index over an array field. It enforces uniqueness across **separate documents only**, not between multiple array elements inside the same document; duplicate elements within one document's array require application-level validation. |
| **Shared `users` collection** | The approved OD-04 design: one `users` collection used by both Better Auth (authentication/credentials) and Express Mongoose (marketplace profile/permissions). |
| **Payment attempt** | One gateway try stored inside `payments.paymentAttempts[]`; failed attempts remain for history and retries append a new attempt. The last element is the current/latest attempt. |
| **Partial index** | Index that only covers documents/array entries matching a filter (for example only pending seller applications, or attempts whose `transactionId` is a present string). |
| **Multikey index** | Index over each element of an array field (for example `wishlist`). |
| **Text index** | Word-search index (search titles/descriptions). |
| **TTL index** | Automatically deletes documents after a set time/expiry. |
| **Collation** | Language/locale rules for comparing strings (used for case-insensitive unique category names). |
| **Transaction** | Group of writes that all succeed or all fail together; needs a MongoDB replica set (Atlas). |
| **Aggregation pipeline** | MongoDB's stage-by-stage tool for totals, averages, grouping, and joins (`$match`, `$group`, `$lookup`, `$project`, `$sort`, `$facet`). |
| **IDOR** | Insecure Direct Object Reference — changing an id in a URL/body to access another user's data. |
| **Mass assignment** | Blindly saving all fields from a request, letting users set privileged fields. |
| **PII** | Personally identifiable information (email, phone, address, NID). |
| **Soft removal / soft hide** | Marking a record hidden instead of erasing it, preserving history/unique rules. |
| **Idempotent** | Repeating the same action has the same effect as doing it once (for example duplicate webhook). |
| **Minor units** | Storing money as an integer in the currency's smallest unit to avoid rounding errors. The conversion exponent and display formatting depend on the currency selected under OD-02 (not always 2 decimal places or dividing by 100; for example some currencies use exponent 0 or 3). |

### 20.2 Suggested next steps

1. **Confirm the remaining open decisions before coding those areas:** OD-02 (payment gateway + currency), OD-03 (private NID storage), OD-05 (JWT transport), OD-06 (missing eighth collection), OD-09 (AI access), OD-10 (admin as buyer/reviewer), OD-12 (notification channel). Do not implement checkout/currency, currency conversion/display formatting, NID upload, token transport, or notifications on guesses. **OD-04 (shared `users` collection), OD-07 (four listing statuses), the payment-retry structure, and integer minor units are already approved.**
2. **Confirm smaller policy items with your mentor:** U-006 (Sell registration vs application flow), U-007 (promotion `sellerStatus`), U-013 (views definition), U-015 receipt optional, unpaid-order timer duration, attempt cap per order, and rejected-listing resubmission policy.
3. **Verify the approved OD-04 identity design during implementation:** in the installed Better Auth version, test the native MongoDB adapter against the **same** Atlas database, confirm the physical collection name is `users`, custom marketplace fields are supported, the stored user `_id` type, and that JWT `sub` equals `String(user._id)`. Use the §4.4 checklist and record results; never fall back to a second user collection or assume ObjectId compatibility without testing.
4. **When Stage 4 coding begins:** create one Mongoose model per module in `bechedaw-server` (per SYSTEM_ARCHITECTURE §4.4), and configure Better Auth in Next.js with the agreed collection names/custom fields — do not hand-write Better Auth's credential/account fields or duplicate them in Mongoose.
5. **Set up indexes deliberately:** add a deployment/initialization step for the initial index lists; keep deferred indexes off until measured slow; verify Better Auth's generated collections/indexes in the dev database; never run a blind `syncIndexes()` that drops indexes on the shared `users` collection. Test the partial unique multikey `paymentAttempts.transactionId` and unique multikey `paymentAttempts.attemptId` index behavior on your MongoDB version, including that they block duplicates across separate payment documents but do **not** block duplicate values within one document's `paymentAttempts[]` (which application validation must handle).
6. **Test the tricky invariants:** duplicate email; status enum rejects `active`; public listing queries and featured home use `status = approved`; dashboard "active listings" count `approved`; two buyers ordering the same listing yield only one claim (`approved → sold` in transaction); cancelling/expiring an unpaid order restores `sold → approved` only conditionally; duplicate review on one delivered order; duplicate payment creates no second document; retry appends to `paymentAttempts[]` and keeps failed attempts; concurrent/duplicate success updates never produce two paid attempts; duplicate webhooks are idempotent; payment + order update atomically; **duplicate `attemptId` values inside one `paymentAttempts[]` are rejected by application-level validation**; **duplicate non-empty `transactionId` values inside one `paymentAttempts[]` are rejected by application-level validation** (while empty/absent references are omitted, not stored); **the same `attemptId` or non-empty `transactionId` in separate payment documents is rejected by the unique/partial unique multikey indexes**; amounts in integer minor units match across listing/order/payment/attempt; currency conversion/display formatting uses the selected currency's minor-unit exponent once OD-02 is resolved (not hard-coded divide-by-100); pending seller blocked from creating a listing; banned user rejected immediately after JWT reload; category delete blocked while listings exist; admin approval transaction updates both application and user.
7. **Document the extra collections and status of decisions:** update the README to explain that Better Auth adds session/account/verification tables beyond the assignment's listed collections, list OD-04/OD-07 as approved/closed, and keep genuinely open decisions open.

---

*This is a database design document. It contains no application code, installs nothing, and does not modify `bechedaw-client/` or `bechedaw-server/`. Where this document and the assignment PDF disagree, the PDF wins.*

