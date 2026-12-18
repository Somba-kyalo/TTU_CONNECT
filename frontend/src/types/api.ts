export type UserRole = "STUDENT" | "LECTURER" | "GROUP_LEADER" | "MODERATOR" | "ADMIN";
export type AccountTrack = "STUDENT" | "LECTURER";

export interface University {
  id: string;
  name: string;
  short_code: string;
  slug: string;
  student_email_domains: string[];
  lecturer_email_domains: string[];
}

export interface School {
  id: string;
  university: string;
  name: string;
  code: string;
  description: string;
  is_active: boolean;
}

export interface Department {
  id: string;
  school: string;
  school_name: string;
  school_code: string;
  name: string;
  code: string;
  description: string;
  is_active: boolean;
}

export interface Course {
  id: string;
  department: string;
  department_name: string;
  department_code: string;
  name: string;
  code: string;
  level: string;
  duration_years: number;
  is_active: boolean;
}

export interface ProfileSummary {
  id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  department_id: string | null;
  department_name: string | null;
  course_id: string | null;
  course_name: string | null;
  academic_year: number | null;
  semester: number | null;
  registration_number: string;
  staff_number: string;
  academic_title: string;
  office_location: string;
  is_lecturer_verified: boolean;
  is_onboarding_complete: boolean;
}

export interface UserSession {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  intended_account_type: AccountTrack;
  is_email_verified: boolean;
  date_joined: string;
  university: {
    id: string;
    name: string;
    short_code: string;
    slug: string;
  };
  profile: ProfileSummary | null;
  unread_notifications_count: number;
}

export interface ProfileDetail {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  intended_account_type: AccountTrack;
  university_name: string;
  university_code: string;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  department: string | null;
  department_name: string | null;
  school_name: string | null;
  course: string | null;
  course_name: string | null;
  academic_year: number | null;
  semester: number | null;
  registration_number: string;
  staff_number: string;
  academic_title: string;
  office_location: string;
  is_lecturer_verified: boolean;
  is_onboarding_complete: boolean;
  updated_at: string;
}

export interface PublicProfile {
  username: string;
  role: UserRole;
  university_name: string;
  university_code: string;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  department_name: string | null;
  school_name: string | null;
  course_name: string | null;
  academic_year: number | null;
  semester: number | null;
  academic_title: string;
  office_location: string;
  is_lecturer_verified: boolean;
}

export interface NotificationItem {
  id: string;
  notification_type:
    | "SYSTEM"
    | "VERIFICATION"
    | "ROLE_CHANGE"
    | "SECURITY"
    | "LIKE"
    | "REPLY"
    | "REPOST"
    | "MENTION"
    | "FOLLOW"
    | "ANSWER"
    | "ANSWER_ACCEPTED";
  title: string;
  message: string;
  actor_username: string | null;
  actor_full_name: string | null;
  target_type: string;
  target_id: string;
  is_read: boolean;
  created_at: string;
}

export interface LecturerVerificationRequestItem {
  id: string;
  user: string;
  user_email: string;
  user_username: string;
  user_full_name: string;
  department: string;
  department_name: string;
  staff_number: string;
  academic_title: string;
  qualification_note: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewed_by: string | null;
  reviewed_by_email: string | null;
  reviewed_at: string | null;
  rejection_reason: string;
  created_at: string;
}

export interface AdminStats {
  total_users: number;
  verified_users: number;
  students_count: number;
  verified_lecturers_count: number;
  pending_lecturer_verifications: number;
  schools_count: number;
  departments_count: number;
  courses_count: number;
  audit_logs_count: number;
}

export interface AdminUserItem {
  id: string;
  email: string;
  username: string;
  full_name: string;
  role: UserRole;
  intended_account_type: AccountTrack;
  is_email_verified: boolean;
  is_active: boolean;
  is_lecturer_verified: boolean;
  department_name: string | null;
  university_code: string;
  date_joined: string;
  last_login: string | null;
}

export interface AuditLogItem {
  id: string;
  actor: string | null;
  actor_email: string | null;
  actor_username: string | null;
  action: string;
  target_type: string;
  target_id: string;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ============================================================================
// Stage 2: Social Feed & Academic Q&A Types
// ============================================================================

export interface AuthorBrief {
  id: string | null;
  username: string | null;
  full_name: string;
  avatar_url: string | null;
  role: UserRole | null;
  is_lecturer_verified: boolean;
  department_name: string | null;
  is_anonymous?: boolean;
}

export type PostType = "TEXT" | "CODE" | "QUESTION_SHARE" | "ANNOUNCEMENT";

export interface PostAttachment {
  id: string;
  image_url: string;
  caption: string;
}

export interface EmbeddedPost {
  id: string;
  author: AuthorBrief;
  post_type: PostType;
  content: string;
  code_snippet: string;
  code_language: string;
  link_url: string;
  attachments: PostAttachment[];
  hashtags: string[];
  likes_count: number;
  replies_count: number;
  reposts_count: number;
  bookmarks_count: number;
  created_at: string;
}

export interface PostItem {
  id: string;
  author: AuthorBrief;
  post_type: PostType;
  content: string;
  code_snippet: string;
  code_language: string;
  link_url: string;
  department: string | null;
  department_name: string | null;
  parent_post: string | null;
  repost_of: EmbeddedPost | null;
  quoted_post: EmbeddedPost | null;
  hashtags: string[];
  attachments: PostAttachment[];
  likes_count: number;
  replies_count: number;
  reposts_count: number;
  bookmarks_count: number;
  is_liked: boolean;
  is_bookmarked: boolean;
  is_reposted: boolean;
  is_owner: boolean;
  created_at: string;
}

export interface HashtagItem {
  id: string;
  name: string;
  usage_count: number;
}

export interface SuggestedUserItem extends AuthorBrief {
  bio: string;
  course_name: string | null;
  is_following: boolean;
  followers_count: number;
}

export type QuestionCategory =
  | "PROGRAMMING_ERROR"
  | "CONCEPT"
  | "ASSIGNMENT_HELP"
  | "NETWORKING_LAB"
  | "EXAM_REVISION"
  | "GENERAL";

export interface QuestionAttachment {
  id: string;
  image_url: string;
}

export interface QuestionItem {
  id: string;
  author: AuthorBrief;
  title: string;
  body: string;
  code_snippet: string;
  code_language: string;
  error_trace: string;
  category: QuestionCategory;
  department: string | null;
  department_name: string | null;
  course: string | null;
  course_name: string | null;
  course_code: string | null;
  hashtags: string[];
  attachments: QuestionAttachment[];
  is_anonymous: boolean;
  accepted_answer: string | null;
  is_resolved: boolean;
  answers_count: number;
  views_count: number;
  is_owner: boolean;
  created_at: string;
  updated_at: string;
}

export interface AnswerCommentItem {
  id: string;
  answer: string;
  author: AuthorBrief;
  body: string;
  is_anonymous: boolean;
  is_owner: boolean;
  created_at: string;
}

export interface AnswerItem {
  id: string;
  question: string;
  author: AuthorBrief;
  body: string;
  code_snippet: string;
  code_language: string;
  is_anonymous: boolean;
  upvotes_count: number;
  is_upvoted: boolean;
  is_accepted: boolean;
  is_owner: boolean;
  comments: AnswerCommentItem[];
  created_at: string;
}

export interface PeerGroupItem {
  id: string;
  name: string;
  description: string;
  course: string | null;
  course_name: string | null;
  owner: AuthorBrief;
  is_private: boolean;
  members_count: number;
  is_member: boolean;
  is_owner: boolean;
  created_at: string;
}

export interface AcademicResourceItem {
  id: string;
  owner: AuthorBrief;
  course: string | null;
  course_name: string | null;
  title: string;
  description: string;
  resource_type: "NOTES" | "PAST_PAPER" | "ASSIGNMENT" | "VIDEO" | "LINK" | "OTHER";
  file: string | null;
  file_url: string | null;
  link_url: string;
  downloads_count: number;
  is_owner: boolean;
  created_at: string;
}

export interface PrivateMessageItem {
  id: string;
  sender: AuthorBrief;
  recipient: AuthorBrief;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface ProjectShowcaseItem {
  id: string;
  owner: AuthorBrief;
  title: string;
  description: string;
  technologies: string;
  project_url: string;
  repository_url: string;
  image: string | null;
  image_url: string | null;
  is_owner: boolean;
  created_at: string;
  updated_at: string;
}

export interface AcademicAnnouncementItem {
  id: string;
  lecturer: string;
  lecturer_username: string;
  department: string | null;
  department_name: string | null;
  course: string | null;
  course_name: string | null;
  title: string;
  body: string;
  priority: "NORMAL" | "IMPORTANT" | "URGENT";
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface OfficeHourItem {
  id: string;
  lecturer: string;
  lecturer_username: string;
  department: string | null;
  department_name: string | null;
  course: string | null;
  course_name: string | null;
  weekday: number;
  start_time: string;
  end_time: string;
  location: string;
  notes: string;
  is_active: boolean;
  created_at: string;
}

export interface AcademicCalendarEventItem {
  id: string;
  title: string;
  event_type: "CLASS" | "LAB" | "ASSIGNMENT" | "EXAM" | "STUDY" | "MEETING" | "OTHER";
  course: string | null;
  course_name: string | null;
  starts_at: string;
  ends_at: string;
  location: string;
  notes: string;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudyAssistantItem {
  id: string;
  prompt: string;
  response: string;
  response_type: "STUDY" | "DEBUG" | "GENERAL";
  created_at: string;
}
