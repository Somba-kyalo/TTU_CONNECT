import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bell, BookOpen, CheckCheck, CheckCircle2, Clock } from "lucide-react";
import { apiFetch } from "../api/client";
import { AppShell } from "../components/AppShell";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { Course, Department, NotificationItem, PaginatedResponse, School } from "../types/api";

export function DashboardPage() {
  const { user, reloadUser } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [notifRes, schoolsRes, deptsRes, coursesRes] = await Promise.all([
          apiFetch<PaginatedResponse<NotificationItem>>("/notifications/"),
          apiFetch<School[]>("/academics/schools/"),
          apiFetch<Department[]>("/academics/departments/"),
          apiFetch<Course[]>("/academics/courses/"),
        ]);
        if (!active) return;
        setNotifications(notifRes.results);
        setSchools(schoolsRes);
        setDepartments(deptsRes);
        setCourses(coursesRes);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const markRead = async (id: string) => {
    await apiFetch(`/notifications/${id}/read/`, { method: "POST" });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    await reloadUser();
  };

  const markAllRead = async () => {
    await apiFetch("/notifications/read-all/", { method: "POST" });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await reloadUser();
  };

  const profile = user?.profile;
  const isLecturerCandidate = user?.intended_account_type === "LECTURER" && !profile?.is_lecturer_verified;

  return (
    <AppShell
      title={`Welcome, ${profile?.full_name || user?.username || "Scholar"}`}
      subtitle={`${user?.university.name || "Taita Taveta University"} • ${user?.email}`}
    >
      <div className="space-y-6">
        {/* Onboarding / Verification Prompts */}
        {!profile?.is_onboarding_complete && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-ttu-green/30 bg-ttu-greenSoft p-4">
            <div>
              <h2 className="text-sm font-semibold text-ttu-ink">Complete your academic profile</h2>
              <p className="mt-0.5 text-xs text-ttu-muted">
                Select your School, Department, Course, and academic year so your peers and lecturers can connect with you.
              </p>
            </div>
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 rounded-lg bg-ttu-green px-3.5 py-2 text-xs font-semibold text-white hover:bg-ttu-greenDark"
            >
              Update profile
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {isLecturerCandidate && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-ttu-blue/30 bg-ttu-blueSoft p-4">
            <div>
              <h2 className="text-sm font-semibold text-ttu-ink">Lecturer verification required</h2>
              <p className="mt-0.5 text-xs text-ttu-muted">
                Submit your staff number and department in the Lecturer Portal for administrator verification.
              </p>
            </div>
            <Link
              to="/lecturer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-ttu-blue px-3.5 py-2 text-xs font-semibold text-white hover:bg-ttu-blueDark"
            >
              Open Lecturer Portal
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Academic Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-ttu-border bg-white p-4">
            <div className="text-xs font-medium text-ttu-muted">Account Role &amp; Status</div>
            <div className="mt-2 flex items-center gap-2">
              <StatusBadge variant={user?.role === "ADMIN" ? "gold" : user?.role === "LECTURER" ? "blue" : "green"}>
                {user?.role}
              </StatusBadge>
              <StatusBadge variant="green">
                <CheckCircle2 className="h-3 w-3" /> Email Verified
              </StatusBadge>
            </div>
          </div>

          <div className="rounded-xl border border-ttu-border bg-white p-4">
            <div className="text-xs font-medium text-ttu-muted">Department</div>
            <div className="mt-1.5 text-sm font-semibold text-ttu-ink">
              {profile?.department_name || "Not selected yet"}
            </div>
            <div className="mt-0.5 text-xs text-ttu-muted">
              {profile?.course_name || "Choose your degree programme in Profile"}
            </div>
          </div>

          <div className="rounded-xl border border-ttu-border bg-white p-4">
            <div className="text-xs font-medium text-ttu-muted">Academic Standing</div>
            <div className="mt-1.5 text-sm font-semibold text-ttu-ink">
              {profile?.academic_year ? `Year ${profile.academic_year}` : "Year not set"}
              {profile?.semester ? ` • Semester ${profile.semester}` : ""}
            </div>
            <div className="mt-0.5 text-xs text-ttu-muted">
              {profile?.is_lecturer_verified ? "Verified Lecturer Badge Active" : "TTU Academic Identity"}
            </div>
          </div>
        </div>

        {/* Two-column Notifications + Academic Catalog */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-xl border border-ttu-border bg-white p-5 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-ttu-border pb-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-ttu-blue" />
                <h2 className="text-sm font-semibold text-ttu-ink">Notifications</h2>
              </div>
              {notifications.some((n) => !n.is_read) && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ttu-blueDark hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            {loading ? (
              <p className="py-6 text-center text-xs text-ttu-muted">Loading notifications...</p>
            ) : notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-ttu-muted">No notifications yet.</p>
            ) : (
              <ul className="divide-y divide-ttu-border">
                {notifications.map((n) => (
                  <li key={n.id} className="flex items-start justify-between gap-3 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-ttu-ink">{n.title}</span>
                        {!n.is_read && <StatusBadge variant="blue">New</StatusBadge>}
                      </div>
                      <p className="mt-0.5 text-xs text-ttu-muted">{n.message}</p>
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-ttu-muted">
                        <Clock className="h-3 w-3" />
                        {new Date(n.created_at).toLocaleString()}
                      </div>
                    </div>
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => markRead(n.id)}
                        className="shrink-0 rounded-md border border-ttu-border px-2 py-1 text-[11px] font-medium text-ttu-ink hover:bg-ttu-canvas"
                      >
                        Mark read
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-ttu-border bg-white p-5 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-ttu-border pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-ttu-green" />
                <h2 className="text-sm font-semibold text-ttu-ink">TTU Academic Catalog</h2>
              </div>
              <span className="text-xs text-ttu-muted">
                {schools.length} schools • {departments.length} depts • {courses.length} courses
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {schools.map((school) => {
                const schoolDepts = departments.filter((d) => d.school === school.id);
                return (
                  <div key={school.id} className="rounded-lg border border-ttu-border bg-ttu-canvas p-3">
                    <div className="text-xs font-semibold text-ttu-ink">
                      {school.code} — {school.name}
                    </div>
                    <div className="mt-1.5 space-y-1">
                      {schoolDepts.map((dept) => {
                        const deptCourses = courses.filter((c) => c.department === dept.id);
                        return (
                          <div key={dept.id} className="text-xs text-ttu-muted">
                            <span className="font-medium text-ttu-ink">{dept.name}:</span>{" "}
                            {deptCourses.map((c) => c.code).join(", ") || "No courses"}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
