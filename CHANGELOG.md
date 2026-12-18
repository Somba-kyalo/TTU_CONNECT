# Changelog

All notable changes to **TTU CONNECT** will be documented in this file.

## [1.0.0] — Stages 3–5: Complete TTU CONNECT Platform
### Added
- Stage 3 academic resources, peer groups, private messaging, study partner discovery, and project showcases.
- Stage 4 lecturer announcements, office hours, personal academic calendar/planner, and study/debugging assistant.
- Stage 5 private peer-group access enforcement, scoped content throttling, PWA manifest/service worker, mobile-ready API health metadata, database backup command, Dockerfiles, and Docker Compose deployment.
- Updated test configuration and complete backend regression coverage.

## [0.2.0] — Stage 2: Academic Social Network & Q&A Community
### Added
- **Isolated Test Configuration:** Added `backend/config/settings/test.py` and updated `backend/pytest.ini` so automated test runs stay isolated from remote Neon PostgreSQL.
- **Shared Image Validation:** Extracted `validate_uploaded_image` in `backend/apps/accounts/validators.py` for profiles, post attachments, and question screenshots.
- **Social Network (`apps.social`):**
  - Models: `Follow`, `Hashtag`, `Post`, `PostAttachment`, `PostLike`, `Bookmark` with unique and check constraints preventing duplicate likes, bookmarks, reposts, or self-follows.
  - Services & Views: `Latest` / `Following` / `Trending` feeds, `#hashtag` extraction, `@mention` notifications, atomic like/repost/bookmark toggles, quote reposts, threaded replies, search, trending hashtags, and suggested scholars.
- **Academic Q&A Knowledge Base (`apps.discussions`):**
  - Models: `Question`, `QuestionAttachment`, `Answer`, `AnswerUpvote`, `AnswerComment`.
  - Privacy-safe anonymous posting (`is_anonymous=True` strips author identity across public serializers and notifications, with audited `MODERATOR`/`ADMIN` lookup for abuse handling).
  - Upvoting, answer comments, and author-only answer acceptance.
- **Notifications (`apps.notifications`):** Added `LIKE`, `REPLY`, `REPOST`, `MENTION`, `FOLLOW`, `ANSWER`, and `ANSWER_ACCEPTED` event types with actor/target routing.
- **Frontend Three-Column Experience (`frontend/`):**
  - Upgraded `AppShell` to an X-inspired 3-column desktop layout (Left Navigation, Central Feed/Workspace, Right Search/Trending/Suggestions) plus mobile bottom navigation.
  - Added `PostComposer`, `PostCard`, `FeedPage`, `PostDetailPage`, `ExplorePage`, `BookmarksPage`, `NotificationsPage`, `PublicProfilePage`, `QAForumPage`, and `QuestionDetailPage`.
- **Tests:** Added `backend/tests/test_stage2_social_and_qa.py`.

## [0.1.0] — Stage 1: Foundation, Authentication & Platform Identity
### Added
- Initialized repository, documentation suite, `.env.example`, and official TTU logo assets.
- Implemented `accounts`, `academics`, `profiles`, `notifications`, and `administration` backend apps and Stage 1 frontend pages.
