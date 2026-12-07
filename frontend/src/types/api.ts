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

export interface NotificationItem {
  id: string;
  notification_type: "SYSTEM" | "VERIFICATION" | "ROLE_CHANGE" | "SECURITY";
  title: string;
  message: string;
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
