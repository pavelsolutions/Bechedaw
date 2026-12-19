# Bechedaw – Authentication & Authorization Design

## 1. Overview

Bechedaw uses Better Auth for authentication inside the Next.js application and JWT verification for protecting Express.js backend APIs.

### Technology Stack

- Frontend: Next.js App Router + TypeScript
- Authentication: Better Auth
- Database: MongoDB Atlas
- Backend: Express.js + TypeScript
- JWT verification: JWKS
- Validation: Zod

## 2. User Roles

The platform supports three roles:

| Role | Description |
|---|---|
| user | Default role for registered users |
| seller | User permitted to manage their own listings |
| admin | Platform administrator |

Public registration must always assign the `user` role.

Admin and seller privileges must never be granted through unrestricted public registration.

Role changes must follow controlled authorization rules.

## 3. Authentication Responsibilities

### Better Auth

- User registration
- Email/password login
- Google OAuth
- Session management
- Authentication token issuance

### Express Backend

- JWT verification
- User identity extraction
- Role-based authorization
- Blocked-user enforcement
- Protected API access

Express must never manage passwords or authentication sessions.

## 4. Authentication Flow

1. User opens the Next.js application.
2. User registers or logs in through Better Auth.
3. Better Auth validates the credentials.
4. Better Auth creates or retrieves the user.
5. The authenticated frontend obtains a backend-compatible JWT.
6. The frontend sends the token with protected API requests.
7. Express verifies the JWT using JWKS.
8. Express identifies the user and checks their current database status and authorization.
9. The request is allowed or rejected.

## 5. Authorization Rules

- Users can access resources authorized for their account.
- Sellers can manage only their own listings.
- Admins can access administrator-authorized resources.
- Users cannot change their own role through public APIs.
- Blocked users cannot access protected resources.
- Admin registration is restricted to a controlled process.
- Seller privileges must be granted through an authorized process.
- Resource ownership must be verified on the backend.

## 6. JWT Security

The backend must verify:

- Token signature
- Token expiration
- Issuer
- Audience
- Required user identity claims

The backend must use trusted JWKS public keys.

Never trust a role or user ID supplied independently in the request body.

JWT claims must be validated against the expected identity and authorization model. Current database authorization data must be used where required.

## 7. Database Compatibility

The authentication implementation must respect the approved shared `users` collection design.

Before implementation, verify:

- Better Auth MongoDB adapter compatibility.
- User ID format and MongoDB `_id` compatibility.
- Existing user fields and their data types.
- Role field compatibility with `admin`, `user`, and `seller`.
- Blocked-user field compatibility.
- Better Auth user and account collection behavior.
- JWT identity claim mapping to the existing user `_id`.

Express must identify users through the verified JWT identity claim.

Express must check the shared `users` collection for the user's current status and role when enforcing protected API access.

Blocked users must be denied access even when their JWT is otherwise valid.

Authorization must not rely solely on potentially outdated role claims in JWTs.

User ID conversion must be verified before querying MongoDB. Do not assume JWT `sub` is automatically compatible with MongoDB ObjectId.

