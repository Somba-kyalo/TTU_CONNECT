import React, { useEffect, useState } from "react";
import { apiFetch, extractErrorMessage } from "../api/client";
import { AppShell } from "../components/AppShell";
import { StatusBadge } from "../components/StatusBadge";
import type {
  AdminStats,
  AdminUserItem,
  AuditLogItem,
  Course,
  Department,
  LecturerVerificationRequestItem,
  PaginatedResponse,
  School,
  University,
  UserRole,
} from "../types/api";

type AdminTab = "verifications" | "users" | "catalog" | "audit";

export function AdminDashboardPage() {
  const [tab, setTab] = useState<AdminTab>("verifications");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [verifications, setVerifications] = useState<LecturerVerificationRequestItem[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState("");

  // New School / Dept / Course forms
  const [schoolName, setSchoolName] = useState("");
  const [schoolCode, setSchoolCode] = useState("");
  const [deptSchoolId, setDeptSchoolId] = useState("");
  const [deptName, setDeptName] = useState("");
  const [deptCode, setDeptCode] = useState("");
  const [courseDeptId, setCourseDeptId] = useState("");
  const [courseName, setCourseName] = useState("");
  const [courseCode, setCourseCode] = useState("");

  const loadAll = async () => {
    try {
      const [statsRes, verifRes, usersRes, auditRes, univRes, schoolsRes, deptsRes, coursesRes] =
        await Promise.all([
          apiFetch<AdminStats>("/administration/stats/"),
          apiFetch<PaginatedResponse<LecturerVerificationRequestItem>>("/administration/lecturer-verifications/"),
          apiFetch<PaginatedResponse<AdminUserItem>>(
            `/administration/users/${userSearch ? `?q=${encodeURIComponent(userSearch)}` : ""}`
          ),
          apiFetch<PaginatedResponse<AuditLogItem>>("/administration/audit-logs/"),
          apiFetch<University[]>("/academics/universities/"),
          apiFetch<School[]>("/academics/schools/"),
          apiFetch<Department[]>("/academics/departments/"),
          apiFetch<Course[]>("/academics/courses/"),
        ]);
      setStats(statsRes);
      setVerifications(verifRes.results);
      setUsers(usersRes.results);
      setAuditLogs(auditRes.results);
      setUniversities(univRes);
      setSchools(schoolsRes);
      setDepartments(deptsRes);
      setCourses(coursesRes);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load administration data."));
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleReviewLecturer = async (id: string, decision: "APPROVE" | "REJECT") => {
    setError(null);
    let rejection_reason = "";
    if (decision === "REJECT") {
      rejection_reason = window.prompt("Enter reason for rejecting this lecturer request:") || "";
      if (!rejection_reason.trim()) return;
    }
    try {
      await apiFetch(`/administration/lecturer-verifications/${id}/review/`, {
        method: "POST",
        body: JSON.stringify({ decision, rejection_reason }),
      });
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleUpdateUser = async (userId: string, payload: { role?: UserRole; is_active?: boolean }) => {
    setError(null);
    try {
      await apiFetch(`/administration/users/${userId}/`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!universities[0]) return;
    setError(null);
    try {
      await apiFetch("/administration/schools/", {
        method: "POST",
        body: JSON.stringify({
          university: universities[0].id,
          name: schoolName,
          code: schoolCode.toUpperCase(),
        }),
      });
      setSchoolName("");
      setSchoolCode("");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/administration/departments/", {
        method: "POST",
        body: JSON.stringify({
          school: deptSchoolId,
          name: deptName,
          code: deptCode.toUpperCase(),
        }),
      });
      setDeptName("");
      setDeptCode("");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/administration/courses/", {
        method: "POST",
        body: JSON.stringify({
          department: courseDeptId,
          name: courseName,
          code: courseCode.toUpperCase(),
          level: "BACHELORS",
          duration_years: 4,
        }),
      });
      setCourseName("");
      setCourseCode("");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <AppShell
      title="Administration Console"
      subtitle="Manage user roles, lecturer verifications, TTU academic catalog, and audit logs"
      hideRightSidebar
    >
      <div className="space-y-6">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-ttu-red">
            {error}
          </div>
        )}

        {/* Metrics */}
        {stats && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Total Users", value: stats.total_users },
              { label: "Verified Emails", value: stats.verified_users },
              { label: "Verified Lecturers", value: stats.verified_lecturers_count },
              { label: "Pending Verifications", value: stats.pending_lecturer_verifications },
              { label: "Audit Events", value: stats.audit_logs_count },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-ttu-border bg-white p-4">
                <div className="text-xs font-medium text-ttu-muted">{item.label}</div>
                <div className="mt-1 text-2xl font-bold text-ttu-ink">{item.value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Sub-tabs */}
        <div className="flex flex-wrap gap-2 border-b border-ttu-border pb-3">
          {(
            [
              ["verifications", "Lecturer Verifications"],
              ["users", "Users & Roles"],
              ["catalog", "Schools, Depts & Courses"],
              ["audit", "Audit Logs"],
            ] as [AdminTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === key
                  ? "bg-ttu-green text-white"
                  : "border border-ttu-border bg-white text-ttu-muted hover:text-ttu-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab Panels */}
        {tab === "verifications" && (
          <div className="rounded-xl border border-ttu-border bg-white p-5">
            <h2 className="text-sm font-semibold text-ttu-ink">Lecturer Verification Queue</h2>
            {verifications.length === 0 ? (
              <p className="py-8 text-center text-xs text-ttu-muted">No verification requests found.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-ttu-border text-ttu-muted">
                    <tr>
                      <th className="py-2 pr-4">Applicant</th>
                      <th className="py-2 pr-4">Department</th>
                      <th className="py-2 pr-4">Staff No.</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ttu-border">
                    {verifications.map((v) => (
                      <tr key={v.id}>
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-ttu-ink">{v.user_full_name}</div>
                          <div className="text-ttu-muted">{v.user_email}</div>
                        </td>
                        <td className="py-3 pr-4">{v.department_name}</td>
                        <td className="py-3 pr-4 font-mono">{v.staff_number}</td>
                        <td className="py-3 pr-4">
                          <StatusBadge
                            variant={
                              v.status === "APPROVED" ? "green" : v.status === "REJECTED" ? "red" : "gold"
                            }
                          >
                            {v.status}
                          </StatusBadge>
                        </td>
                        <td className="py-3">
                          {v.status === "PENDING" ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleReviewLecturer(v.id, "APPROVE")}
                                className="rounded-md bg-ttu-green px-2.5 py-1 font-semibold text-white hover:bg-ttu-greenDark"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReviewLecturer(v.id, "REJECT")}
                                className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 font-semibold text-ttu-red hover:bg-red-100"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-ttu-muted">Reviewed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === "users" && (
          <div className="rounded-xl border border-ttu-border bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-ttu-ink">Platform Users</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search email or name..."
                  className="rounded-lg border border-ttu-border px-3 py-1.5 text-xs outline-none focus:border-ttu-green"
                />
                <button
                  type="button"
                  onClick={() => void loadAll()}
                  className="rounded-lg border border-ttu-border px-3 py-1.5 text-xs font-medium hover:bg-ttu-canvas"
                >
                  Search
                </button>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-ttu-border text-ttu-muted">
                  <tr>
                    <th className="py-2 pr-4">User</th>
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Verified</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ttu-border">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-ttu-ink">{u.full_name}</div>
                        <div className="text-ttu-muted">@{u.username}</div>
                      </td>
                      <td className="py-3 pr-4">{u.email}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge variant={u.is_email_verified ? "green" : "neutral"}>
                          {u.is_email_verified ? "Verified" : "Unverified"}
                        </StatusBadge>
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={u.role}
                          onChange={(e) =>
                            void handleUpdateUser(u.id, { role: e.target.value as UserRole })
                          }
                          className="rounded-md border border-ttu-border bg-white px-2 py-1 text-xs"
                        >
                          <option value="STUDENT">STUDENT</option>
                          <option value="LECTURER">LECTURER</option>
                          <option value="GROUP_LEADER">GROUP_LEADER</option>
                          <option value="MODERATOR">MODERATOR</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => void handleUpdateUser(u.id, { is_active: !u.is_active })}
                          className={`rounded-md px-2.5 py-1 font-medium ${
                            u.is_active
                              ? "bg-ttu-greenSoft text-ttu-greenDark"
                              : "bg-red-50 text-ttu-red"
                          }`}
                        >
                          {u.is_active ? "Active" : "Disabled"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "catalog" && (
          <div className="grid gap-6 lg:grid-cols-3">
            <form onSubmit={handleCreateSchool} className="rounded-xl border border-ttu-border bg-white p-5 space-y-3">
              <h3 className="text-sm font-semibold text-ttu-ink">Add School ({schools.length})</h3>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="School name"
                className="w-full rounded-lg border border-ttu-border px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={schoolCode}
                onChange={(e) => setSchoolCode(e.target.value)}
                placeholder="Code (e.g., SOE)"
                className="w-full rounded-lg border border-ttu-border px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-ttu-green py-2 text-xs font-semibold text-white hover:bg-ttu-greenDark"
              >
                Create School
              </button>
            </form>

            <form onSubmit={handleCreateDepartment} className="rounded-xl border border-ttu-border bg-white p-5 space-y-3">
              <h3 className="text-sm font-semibold text-ttu-ink">Add Department ({departments.length})</h3>
              <select
                required
                value={deptSchoolId}
                onChange={(e) => setDeptSchoolId(e.target.value)}
                className="w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-xs"
              >
                <option value="">Select school</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="Department name"
                className="w-full rounded-lg border border-ttu-border px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                placeholder="Code (e.g., DCS)"
                className="w-full rounded-lg border border-ttu-border px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-ttu-green py-2 text-xs font-semibold text-white hover:bg-ttu-greenDark"
              >
                Create Department
              </button>
            </form>

            <form onSubmit={handleCreateCourse} className="rounded-xl border border-ttu-border bg-white p-5 space-y-3">
              <h3 className="text-sm font-semibold text-ttu-ink">Add Course ({courses.length})</h3>
              <select
                required
                value={courseDeptId}
                onChange={(e) => setCourseDeptId(e.target.value)}
                className="w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-xs"
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="Course name"
                className="w-full rounded-lg border border-ttu-border px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="Code (e.g., BSc-SE)"
                className="w-full rounded-lg border border-ttu-border px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-ttu-green py-2 text-xs font-semibold text-white hover:bg-ttu-greenDark"
              >
                Create Course
              </button>
            </form>
          </div>
        )}

        {tab === "audit" && (
          <div className="rounded-xl border border-ttu-border bg-white p-5">
            <h2 className="text-sm font-semibold text-ttu-ink">Security &amp; Administrative Audit Log</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-ttu-border text-ttu-muted">
                  <tr>
                    <th className="py-2 pr-4">Timestamp</th>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Actor</th>
                    <th className="py-2 pr-4">Target</th>
                    <th className="py-2">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ttu-border">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-4 whitespace-nowrap text-ttu-muted">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-4 font-mono font-semibold text-ttu-ink">{log.action}</td>
                      <td className="py-2.5 pr-4">{log.actor_email || "system"}</td>
                      <td className="py-2.5 pr-4 text-ttu-muted">
                        {log.target_type} {log.target_id ? `(${log.target_id.slice(0, 8)})` : ""}
                      </td>
                      <td className="py-2.5 font-mono text-ttu-muted">{log.ip_address || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
