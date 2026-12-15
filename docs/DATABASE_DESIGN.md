# Database Design — TTU CONNECT (Stages 1–2)

## 1. Design Principles
- **Multi-university ready:** `accounts.University` anchors tenants and allowed email domains (`student_email_domains`, `lecturer_email_domains`).
- **UUID Primary Keys:** Prevents sequential ID enumeration across API endpoints.
- **Integrity & Duplicate Prevention:** Unique and check constraints prevent duplicate likes (`uniq_post_like`), duplicate bookmarks (`uniq_post_bookmark`), duplicate active reposts (`uniq_active_repost_per_user`), duplicate upvotes (`uniq_answer_upvote`), duplicate follows (`uniq_follow_pair`), and self-follows (`chk_no_self_follow`).
- **Atomic Counters:** Social and Q&A counters (`likes_count`, `replies_count`, `reposts_count`, `bookmarks_count`, `answers_count`, `upvotes_count`) update inside `transaction.atomic()` using `F()` expressions.

## 2. Entity-Relationship Overview

```text
University (1) ──< (N) User (1) ──── (1) Profile
    │                   │
    │                   ├──< (N) Post ──< (N) PostAttachment / PostLike / Bookmark
    │                   ├──< (N) Follow (follower / following)
    │                   ├──< (N) Question ──< (N) Answer ──< (N) AnswerUpvote / AnswerComment
    │                   ├──< (N) Notification (actor / recipient)
    │                   └──< (N) AuditLog (actor)
    │
    └──< (N) School (1) ──< (N) Department (1) ──< (N) Course
```
