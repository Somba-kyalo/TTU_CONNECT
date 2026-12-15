# API Documentation — TTU CONNECT

Base URL: `/api/v1`

> OpenAPI schema is also served at `/api/v1/schema/` and `/api/v1/docs/`.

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
| `GET` | `/academics/schools/` | Public | List schools |
| `GET` | `/academics/departments/` | Public | List departments (filterable by `school`) |
| `GET` | `/academics/courses/` | Public | List courses (filterable by `department`) |

## Profiles (`/api/v1/profiles/`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET/PATCH` | `/profiles/me/` | Authenticated | View or update own profile, department, course, year, semester, avatar |
| `GET` | `/profiles/<username>/` | Authenticated | View another user's public profile |

## Social Network (`/api/v1/social/`) — Stage 2
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET/POST` | `/social/posts/` | Verified User | Feed (`?feed=latest|following|trending`, `?hashtag=`, `?author=`, `?q=`) & create post/code/announcement/quote/reply |
| `GET/DELETE` | `/social/posts/<id>/` | Verified User | Post detail or soft-delete (owner / Moderator / Admin) |
| `GET` | `/social/posts/<id>/replies/` | Verified User | List replies to a post |
| `POST` | `/social/posts/<id>/like/` | Verified User | Toggle like on a post |
| `POST` | `/social/posts/<id>/repost/` | Verified User | Toggle repost of a post |
| `POST` | `/social/posts/<id>/bookmark/` | Verified User | Toggle private bookmark on a post |
| `GET` | `/social/bookmarks/` | Verified User | List user's bookmarked posts |
| `POST` | `/social/users/<username>/follow/` | Verified User | Toggle follow on another user |
| `GET` | `/social/trending/` | Verified User | Top trending academic hashtags |
| `GET` | `/social/suggestions/` | Verified User | Suggested scholars & lecturers (`?q=` search) |

## Academic Q&A (`/api/v1/discussions/`) — Stage 2
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET/POST` | `/discussions/questions/` | Verified User | Search/filter Q&A (`?q=`, `?category=`, `?department=`, `?course=`, `?status=resolved|unsolved`) & ask question (supports `is_anonymous` & screenshots) |
| `GET/DELETE` | `/discussions/questions/<id>/` | Verified User | View question (increments `views_count`) or soft-delete |
| `GET/POST` | `/discussions/questions/<id>/answers/` | Verified User | List or post answers to a question |
| `POST` | `/discussions/questions/<id>/accept-answer/` | Question Author / Admin | Mark accepted answer (`answer_id`) and resolve question |
| `POST` | `/discussions/answers/<id>/upvote/` | Verified User | Toggle upvote on an answer |
| `POST` | `/discussions/answers/<id>/comments/` | Verified User | Comment on an answer |
| `GET` | `/discussions/moderation/questions/<id>/author/` | Moderator / Admin | Audited identity reveal for anonymous abuse investigations |

## Notifications & Administration
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/notifications/` | Authenticated | List current user's notifications |
| `POST` | `/notifications/<id>/read/` | Authenticated | Mark notification as read |
| `POST` | `/notifications/read-all/` | Authenticated | Mark all notifications as read |
| `GET/POST` | `/administration/lecturer-verifications/me/` | Verified (`@ttu.ac.ke`) | View or submit lecturer verification request |
| `GET` | `/administration/stats/` | Admin | Platform operational metrics |
| `GET/PATCH` | `/administration/users/` | Admin | List users, update role or active state |
| `GET` | `/administration/lecturer-verifications/` | Admin | List verification queue |
| `POST` | `/administration/lecturer-verifications/<id>/review/` | Admin | Approve or reject lecturer verification |
| `POST/PATCH/DELETE` | `/administration/schools/`, `departments/`, `courses/` | Admin | Manage academic catalog |
| `GET` | `/administration/audit-logs/` | Admin | Inspect security and administrative audit logs |
