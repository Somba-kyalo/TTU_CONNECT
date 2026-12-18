# Security Architecture — TTU CONNECT

## Core Controls Implemented in Stage 1
1. **Password Hashing:** Argon2 (`Argon2PasswordHasher`) primary hasher with Django PBKDF2 fallback.
2. **Domain-Validated Registration:** Email domain checked server-side against `University.student_email_domains` (`students.ttu.ac.ke`) and `University.lecturer_email_domains` (`ttu.ac.ke`).
3. **Email Verification Gate:** Unverified accounts cannot obtain JWTs or access protected endpoints.
4. **Privilege Escalation Prevention:** Registration and profile serializers ignore/forbid `role`, `is_staff`, `is_superuser`, and `is_lecturer_verified`. Lecturer privileges require an explicit `ADMIN` approval transaction.
5. **Token Hygiene:**
   - Email verification and password reset tokens use `secrets.token_urlsafe(32)` and store only SHA-256 digests.
   - Access tokens stay in React memory (not `localStorage`); refresh tokens reside in `HttpOnly`, `SameSite=Lax` cookies with rotation and blacklisting on logout.
6. **Upload Validation:** Avatar uploads verify image integrity with Pillow (`Image.verify()`), enforce an allowlist of extensions/MIME types (`JPEG`, `PNG`, `WEBP`), and cap size (`MAX_AVATAR_SIZE_MB`).
7. **Audit Logging:** Security-critical actions (registration, verification, failed logins, role updates, lecturer approvals/rejections, catalog changes) write immutable `AuditLog` entries.
8. **Configuration Separation:** Secrets live strictly in `.env` (gitignored). Production settings enforce `SECURE_SSL_REDIRECT`, HSTS, secure cookies, and strict `ALLOWED_HOSTS`.

## Stage 5 Controls
1. Private peer groups are hidden from public listings and direct join requests require an owner invitation workflow.
2. Authentication and content creation endpoints use scoped DRF rate limits.
3. Production deployments enforce HTTPS, HSTS, secure cookies, strict framing, MIME sniffing protection, and trusted CSRF origins.
4. PWA assets provide installability and offline-shell fallback.
5. Database backups and containerized deployment are available for operations.
