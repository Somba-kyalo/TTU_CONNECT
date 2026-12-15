# System Architecture — TTU CONNECT

## 1. Architectural Pattern
TTU CONNECT uses a **decoupled modular monolith backend** paired with a **Single-Page Application (SPA) frontend**:
- **Backend:** Django + Django REST Framework (DRF) organized into single-responsibility domain apps under `backend/apps/`.
- **Frontend:** React + TypeScript + Vite + Tailwind CSS under `frontend/src/` using an X-inspired three-column academic workspace on desktop and bottom navigation on mobile.
- **Database:** PostgreSQL (Neon serverless PostgreSQL via `DATABASE_URL`; isolated SQLite in `config/settings/test.py` for automated unit/integration tests).

## 2. Backend Domain Responsibilities
- **Stage 1 (`accounts`, `academics`, `profiles`, `notifications`, `administration`):** Multi-university tenants, custom UUID `User`, Argon2 hashing, JWT + `HttpOnly` refresh cookies, academic catalog (`School` → `Department` → `Course`), user profiles with Pillow image validation, lecturer verification workflow, notifications, and audit logs.
- **Stage 2 (`social`, `discussions`):**
  - `social`: Timeline posts (text, code snippets, attachments, links, verified lecturer announcements), pure reposts, quote reposts, threaded replies, atomic likes/bookmarks, follow graph, `#hashtag` extraction & trending topics, `@mention` parsing & notifications.
  - `discussions`: Stack Overflow-style Q&A knowledge base (`Question`, `Answer`, `AnswerUpvote`, `AnswerComment`, error screenshots) with strict zero-leak anonymous posting and audited `MODERATOR`/`ADMIN` identity inspection.
