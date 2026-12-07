# Project Requirements — TTU CONNECT

## 1. Vision
TTU CONNECT is a university-wide academic collaboration, knowledge-sharing, and social learning platform built initially for **Taita Taveta University (TTU), Kenya**, with multi-university architectural readiness.

## 2. Official Brand & Identity
- **Logo:** Official Taita Taveta University emblem (`frontend/src/assets/ttu-logo.png`).
- **Colours:**
  - University Green: `#00AB32`
  - University Blue: `#00AEEB`
  - White: `#FFFFFF`
  - Tree Gold/Brown: `#9C7C05`
  - Light Surface: `#F6F9F7`
  - Primary Ink: `#18231D`
  - Secondary Ink: `#68756D`

## 3. Domain & Registration Rules
- **Students:** Must register using a `@students.ttu.ac.ke` email address.
- **Lecturers:** Must register using a `@ttu.ac.ke` email address and pass explicit administrator verification before receiving `LECTURER` privileges.
- **Email Ownership:** Accounts cannot authenticate until their email ownership is verified via a single-use cryptographic token.
- **Privilege Escalation Prevention:** Users can never self-assign `LECTURER`, `MODERATOR`, or `ADMIN` roles.

## 4. Roles & Permissions Matrix (Stage 1)
| Capability | STUDENT | LECTURER (Verified) | GROUP_LEADER | MODERATOR | ADMIN |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Register & verify university email | Yes | Yes | - | - | - |
| View & edit own profile & avatar | Yes | Yes | Yes | Yes | Yes |
| Request lecturer verification (`@ttu.ac.ke`) | - | Pending -> Approved | - | - | - |
| View academic catalog (Schools/Depts/Courses) | Yes | Yes | Yes | Yes | Yes |
| Manage academic catalog | - | - | - | - | Yes |
| Approve / reject lecturer verification | - | - | - | - | Yes |
| Manage user roles & active status | - | - | - | - | Yes |
| View audit logs & platform stats | - | - | - | - | Yes |

## 5. Five-Stage Scope Summary
- **Stage 1:** Foundation, Authentication, Profiles, Academic Catalog, Lecturer Verification, Admin Dashboard, Audit Logs.
- **Stage 2:** Academic Social Network & Q&A Community (approved separately after Stage 1).
- **Stage 3:** Academic Resources, Peer Groups, Messaging, Study Partners, Project Showcase.
- **Stage 4:** Lecturer Services, Academic Calendar/Planner & AI Study Assistant.
- **Stage 5:** Security Hardening, Performance, PWA & Mobile API Readiness.
