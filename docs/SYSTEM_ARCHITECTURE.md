# System Architecture — TTU CONNECT

## 1. Architectural Pattern
TTU CONNECT uses a **decoupled modular monolith backend** paired with a **Single-Page Application (SPA) frontend**:
- **Backend:** Django + Django REST Framework (DRF) organized into single-responsibility domain apps under `backend/apps/`.
- **Frontend:** React + TypeScript + Vite + Tailwind CSS under `frontend/src/`.
- **Database:** PostgreSQL (Neon serverless PostgreSQL via `DATABASE_URL`).

### Why a Modular Monolith + Decoupled REST API?
1. **Mobile readiness:** Stage 5 targets React Native support. A clean `/api/v1/` REST contract works identically for web and mobile clients.
2. **Maintainability:** Domain boundaries (`accounts`, `academics`, `profiles`, `notifications`, `administration`) isolate authentication/RBAC from mutable user profiles and university metadata.
3. **Future scale:** Apps can later be extracted or backed by Celery/Redis workers without rewriting client contracts.

## 2. Backend Domain Responsibilities (Stage 1)
- `accounts`: Multi-university tenant registry (`University`), custom `User` model (UUID PK), password hashing (Argon2), email verification tokens, password reset tokens, JWT auth + `HttpOnly` refresh cookies, DRF permission classes.
- `academics`: `School`, `Department`, and `Course` models scoped to `University`.
- `profiles`: `Profile` model (avatar upload with Pillow validation, bio, department, course, academic year, semester, staff metadata).
- `notifications`: Persistent `Notification` records with read/unread tracking.
- `administration`: `LecturerVerificationRequest` workflow, `AuditLog` append-only event stream, Admin operational statistics and management endpoints.

## 3. Authentication & Token Architecture
- **Access Token:** Short-lived JWT (15 min) held strictly in React memory (`Authorization: Bearer <token>`), preventing `localStorage` XSS exfiltration.
- **Refresh Token:** Rotated JWT (7 days) stored in an `HttpOnly`, `SameSite=Lax` cookie scoped to `/api/v1/auth/`, with refresh-token blacklisting on logout/rotation.
- **Mobile compatibility:** Clients unable to use cookies (future React Native) can supply the refresh token in the JSON body cleanly when enabled.
