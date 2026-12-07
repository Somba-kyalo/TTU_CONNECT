# API Documentation — TTU CONNECT (Stage 1)

Base URL: `/api/v1`

> Detailed OpenAPI schema is also served dynamically in development at `/api/v1/schema/` and `/api/v1/docs/` when `drf-spectacular` is enabled.

## Authentication (`/api/v1/auth/`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register/` | Public (throttled) | Register student (`@students.ttu.ac.ke`) or lecturer candidate (`@ttu.ac.ke`) |
| `POST` | `/auth/verify-email/` | Public | Verify email with single-use token |
| `POST` | `/auth/resend-verification/` | Public (throttled) | Re-issue email verification token |
| `POST` | `/auth/login/` | Public (throttled) | Authenticate verified user; returns access JWT + sets `HttpOnly` refresh cookie |
| `POST` | `/auth/refresh/` | Refresh cookie | Rotate refresh token and issue new access JWT |
| `POST` | `/auth/logout/` | Authenticated | Blacklist refresh token and clear cookie |
| `POST` | `/auth/password-reset/request/` | Public (throttled) | Request password reset token |
| `POST` | `/auth/password-reset/confirm/` | Public | Confirm password reset with token + new password |
| `GET` | `/auth/me/` | Authenticated | Return current authenticated user & profile summary |

## Academics (`/api/v1/academics/`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/academics/universities/` | Public | List active universities and email domain hints |
| `GET` | `/academics/schools/` | Authenticated / Public catalog | List schools |
| `GET` | `/academics/departments/` | Authenticated / Public catalog | List departments (filterable by `school`) |
| `GET` | `/academics/courses/` | Authenticated / Public catalog | List courses (filterable by `department`) |

## Profiles (`/api/v1/profiles/`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET/PATCH` | `/profiles/me/` | Authenticated | View or update own profile, department, course, year, semester, avatar |
| `GET` | `/profiles/<username>/` | Authenticated | View another user's public profile |

## Lecturer Verification & Notifications
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET/POST` | `/administration/lecturer-verifications/me/` | Authenticated (`@ttu.ac.ke`) | View or submit lecturer verification request |
| `GET` | `/notifications/` | Authenticated | List current user's notifications |
| `POST` | `/notifications/<id>/read/` | Authenticated | Mark notification as read |
| `POST` | `/notifications/read-all/` | Authenticated | Mark all notifications as read |

## Administration (`/api/v1/administration/`) — `ADMIN` role only
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/administration/stats/` | Platform operational metrics |
| `GET/PATCH` | `/administration/users/` | List users, update role or active state |
| `GET` | `/administration/lecturer-verifications/` | List verification queue |
| `POST` | `/administration/lecturer-verifications/<id>/review/` | Approve or reject lecturer verification |
| `POST/PATCH/DELETE` | `/administration/schools/`, `departments/`, `courses/` | Manage academic catalog |
| `GET` | `/administration/audit-logs/` | Inspect security and administrative audit logs |
