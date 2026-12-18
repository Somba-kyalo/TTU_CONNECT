# TTU CONNECT

**Taita Taveta University Academic Collaboration, Knowledge Sharing & Social Learning Platform**

TTU CONNECT is a centralized academic social network designed for Taita Taveta University (TTU), Kenya, combining structured academic communities, question-and-answer workflows, resource sharing, and verified student–lecturer communication, built with an architecture ready for future expansion to other Kenyan universities and a future mobile client.

---

## Tech Stack

- **Backend:** Python, Django, Django REST Framework, SimpleJWT (in-memory access token + `HttpOnly` refresh cookie), PostgreSQL (Neon-ready via `DATABASE_URL`)
- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Brand Identity:** Official Taita Taveta University logo & palette (`#00AB32` Green, `#00AEEB` Blue, `#9C7C05` Tree Gold, `#F6F9F7` Light Surface, `#18231D` Ink)

---

## Current Stage

**All Stages Completed**

1. Student (`@students.ttu.ac.ke`) & Lecturer (`@ttu.ac.ke`) registration with email verification
2. Secure JWT login, silent cookie refresh, logout, and password reset
3. Role-Based Access Control (`STUDENT`, `LECTURER`, `GROUP_LEADER`, `MODERATOR`, `ADMIN`)
4. Student & Lecturer profiles (department, course, year, semester, avatar)
5. Admin-controlled Lecturer verification workflow
6. School / Department / Course academic catalog management
7. Audit logging & basic notification infrastructure
8. Stage 2 academic social network and Q&A community
9. Stage 3 resources, peer groups, messaging, study partners, and project showcase
10. Stage 4 announcements, office hours, academic planning, and study assistance
11. Stage 5 security hardening, PWA support, backups, and containerized deployment

---

## Documentation

- [Project Requirements](docs/PROJECT_REQUIREMENTS.md)
- [System Architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [Security Architecture](docs/SECURITY.md)
- [Changelog](CHANGELOG.md)

---

## Local Setup

### 1. Environment Variables

```bash
cp .env.example .env
# Edit .env and add your Neon PostgreSQL DATABASE_URL and DJANGO_SECRET_KEY
```

### 2. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements/dev.txt
python manage.py migrate
python manage.py seed_ttu
python manage.py runserver
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```
