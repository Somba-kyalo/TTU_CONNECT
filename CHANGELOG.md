# Changelog

All notable changes to **TTU CONNECT** will be documented in this file.

## [0.1.0] — Stage 1: Foundation, Authentication & Platform Identity
### Added
- **Repository & Documentation:** Initialized Git repository, `.gitignore`, `.env.example`, and documentation suite (`README.md`, `PROJECT_REQUIREMENTS.md`, `SYSTEM_ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `API_DOCUMENTATION.md`, `DEVELOPMENT_ROADMAP.md`, `SECURITY.md`).
- **Official Brand Identity:** Embedded Taita Taveta University crest (`frontend/src/assets/ttu-logo.png`, `frontend/public/ttu-logo.png`) and Tailwind brand tokens (`#00AB32`, `#00AEEB`, `#9C7C05`, `#F6F9F7`, `#18231D`, `#68756D`).
- **Backend Architecture (`backend/`):**
  - `accounts`: Multi-university `University` model, custom UUID-based `User` model, `EmailVerificationToken` & `PasswordResetToken` (SHA-256 hashed), Argon2 password hashing, JWT + `HttpOnly` refresh cookie rotation & blacklisting, and strict domain validation (`@students.ttu.ac.ke` & `@ttu.ac.ke`).
  - `academics`: `School`, `Department`, `Course` catalog with `seed_ttu` management command.
  - `profiles`: `Profile` model with Pillow-verified avatar uploads, academic year/semester, department/course integrity validation, and privacy-isolated public profiles.
  - `notifications`: Persistent `Notification` infrastructure with read/unread endpoints.
  - `administration`: `LecturerVerificationRequest` workflow, append-only `AuditLog`, Admin stats, user/role management, and academic catalog CRUD APIs.
- **Frontend (`frontend/`):** React + TypeScript + Tailwind SPA with Landing, Register, Email Verification, Login, Forgot/Reset Password, Dashboard, Profile, Lecturer Portal, and Admin Console.
- **Automated Tests:** Stage 1 pytest suite verifying domain checks, anti-mass-assignment, verification, JWT cookie rotation, password reset, avatar validation, privacy, lecturer approval, and admin RBAC.
