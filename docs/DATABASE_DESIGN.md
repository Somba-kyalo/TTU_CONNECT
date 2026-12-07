# Database Design — TTU CONNECT (Stage 1)

## 1. Design Principles
- **Multi-university ready:** `accounts.University` anchors tenants and allowed email domains (`student_email_domains`, `lecturer_email_domains`).
- **UUID Primary Keys:** Prevents sequential ID guessing/enumeration across API endpoints.
- **Normalized relations & integrity:** Foreign keys use `PROTECT` or `CASCADE` intentionally; unique constraints prevent duplicate emails, usernames, or active pending verification requests.
- **Hashed tokens:** Verification and password reset tokens are stored only as SHA-256 hashes.

## 2. Entity-Relationship Overview (Stage 1)

```text
University (1) ──< (N) User (1) ──── (1) Profile
    │                   │                 │
    │                   ├──< (N) EmailVerificationToken
    │                   ├──< (N) PasswordResetToken
    │                   ├──< (N) LecturerVerificationRequest
    │                   ├──< (N) Notification
    │                   └──< (N) AuditLog (actor)
    │
    └──< (N) School (1) ──< (N) Department (1) ──< (N) Course
                                   │                    │
                                   └──< Profile.department / Profile.course
```

## 3. Core Tables & Indexes
- `accounts_university`: `id`, `name`, `short_code` (unique), `slug` (unique), `student_email_domains` (JSON), `lecturer_email_domains` (JSON), `is_active`.
- `accounts_user`: `id`, `university_id`, `email` (unique, indexed), `username` (unique, indexed), `role` (indexed), `is_email_verified`, `is_active`, `is_staff`, `date_joined`.
- `accounts_emailverificationtoken` / `accounts_passwordresettoken`: `id`, `user_id`, `token_hash` (unique, indexed), `expires_at`, `used_at`, `created_at`.
- `academics_school`: `id`, `university_id`, `name`, `code`, `unique(university, code)`.
- `academics_department`: `id`, `school_id`, `name`, `code`, `unique(school, code)`.
- `academics_course`: `id`, `department_id`, `name`, `code`, `level`, `duration_years`, `unique(department, code)`.
- `profiles_profile`: `id`, `user_id` (unique), `full_name`, `avatar`, `bio`, `department_id`, `course_id`, `academic_year`, `semester`, `staff_number`, `academic_title`, `office_location`, `is_lecturer_verified`.
- `administration_lecturerverificationrequest`: `id`, `user_id`, `department_id`, `staff_number`, `qualification_note`, `status` (`PENDING`/`APPROVED`/`REJECTED`), `reviewed_by_id`, `reviewed_at`, `rejection_reason`.
- `notifications_notification`: `id`, `recipient_id`, `notification_type`, `title`, `message`, `is_read`, `created_at` (indexed on `(recipient, is_read, -created_at)`).
- `administration_auditlog`: `id`, `actor_id`, `action` (indexed), `target_type`, `target_id`, `metadata`, `ip_address`, `user_agent`, `created_at` (indexed).
