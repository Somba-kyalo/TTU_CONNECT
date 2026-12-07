import React, { useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { apiFetch, extractErrorMessage } from "../api/client";
import { AppShell } from "../components/AppShell";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { Course, Department, ProfileDetail } from "../types/api";

export function ProfilePage() {
  const { reloadUser } = useAuth();
  const [profile, setProfile] = useState<ProfileDetail | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [semester, setSemester] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [academicTitle, setAcademicTitle] = useState("");
  const [officeLocation, setOfficeLocation] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [prof, depts, crs] = await Promise.all([
        apiFetch<ProfileDetail>("/profiles/me/"),
        apiFetch<Department[]>("/academics/departments/"),
        apiFetch<Course[]>("/academics/courses/"),
      ]);
      if (!active) return;
      setProfile(prof);
      setDepartments(depts);
      setCourses(crs);
      setFullName(prof.full_name || "");
      setBio(prof.bio || "");
      setDepartmentId(prof.department || "");
      setCourseId(prof.course || "");
      setAcademicYear(prof.academic_year ? String(prof.academic_year) : "");
      setSemester(prof.semester ? String(prof.semester) : "");
      setRegistrationNumber(prof.registration_number || "");
      setAcademicTitle(prof.academic_title || "");
      setOfficeLocation(prof.office_location || "");
      setAvatarPreview(prof.avatar_url);
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredCourses = departmentId
    ? courses.filter((c) => c.department === departmentId)
    : courses;

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setAvatarFile(file);
    if (file) {
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("full_name", fullName);
      formData.append("bio", bio);
      if (departmentId) formData.append("department", departmentId);
      if (courseId) formData.append("course", courseId);
      if (academicYear) formData.append("academic_year", academicYear);
      if (semester) formData.append("semester", semester);
      formData.append("registration_number", registrationNumber);
      formData.append("academic_title", academicTitle);
      formData.append("office_location", officeLocation);
      if (avatarFile) formData.append("avatar", avatarFile);

      const updated = await apiFetch<ProfileDetail>("/profiles/me/", {
        method: "PATCH",
        body: formData,
      });
      setProfile(updated);
      setAvatarFile(null);
      setAvatarPreview(updated.avatar_url);
      await reloadUser();
      setSuccess("Profile saved successfully.");
    } catch (err) {
      setError(extractErrorMessage(err, "Could not update profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="Academic Profile" subtitle="Manage your TTU identity, department, and course details">
      {!profile ? (
        <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-sm text-ttu-muted">
          Loading profile...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-ttu-border bg-white p-5 lg:col-span-4">
            <div className="flex flex-col items-center text-center">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={profile.full_name}
                  className="h-24 w-24 rounded-full object-cover ring-2 ring-ttu-green/30"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-ttu-greenSoft text-2xl font-bold text-ttu-greenDark">
                  {(profile.full_name || profile.username).slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="mt-3 text-base font-semibold text-ttu-ink">{profile.full_name}</div>
              <div className="text-xs text-ttu-muted">@{profile.username}</div>
              <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                <StatusBadge variant="green">{profile.role}</StatusBadge>
                {profile.is_lecturer_verified && <StatusBadge variant="blue">Verified Lecturer</StatusBadge>}
              </div>

              <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-ttu-border bg-ttu-canvas px-3.5 py-2 text-xs font-medium text-ttu-ink hover:bg-ttu-greenSoft">
                <Upload className="h-3.5 w-3.5 text-ttu-green" />
                <span>Upload photo (JPG/PNG/WEBP, max 2MB)</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </label>

              <div className="mt-5 w-full border-t border-ttu-border pt-4 text-left text-xs text-ttu-muted space-y-1">
                <div>
                  <span className="font-medium text-ttu-ink">University:</span> {profile.university_name}
                </div>
                <div>
                  <span className="font-medium text-ttu-ink">Email:</span> {profile.email}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-ttu-border bg-white p-6 lg:col-span-8 space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-ttu-red">
                {error}
              </div>
            )}
            {success && (
              <div className="rounded-lg border border-ttu-green/30 bg-ttu-greenSoft px-3 py-2 text-xs text-ttu-greenDark">
                {success}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ttu-ink">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ttu-ink">
                  {profile.intended_account_type === "LECTURER"
                    ? "Academic Title (e.g., Dr., Lecturer)"
                    : "Registration Number (Optional)"}
                </label>
                {profile.intended_account_type === "LECTURER" ? (
                  <input
                    type="text"
                    value={academicTitle}
                    onChange={(e) => setAcademicTitle(e.target.value)}
                    placeholder="Dr. / Mr. / Ms."
                    className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
                  />
                ) : (
                  <input
                    type="text"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="e.g., TTU/BIT/001/2024"
                    className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ttu-ink">Bio &amp; Academic Interests</label>
              <textarea
                rows={3}
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share your academic focus, programming stack, or research interests..."
                className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ttu-ink">Department</label>
                <select
                  value={departmentId}
                  onChange={(e) => {
                    setDepartmentId(e.target.value);
                    setCourseId("");
                  }}
                  className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
                >
                  <option value="">Select department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.school_code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ttu-ink">Course / Programme</label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
                >
                  <option value="">Select course</option>
                  {filteredCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {profile.intended_account_type === "STUDENT" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-ttu-ink">Academic Year</label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
                  >
                    <option value="">Select year</option>
                    {[1, 2, 3, 4, 5, 6].map((y) => (
                      <option key={y} value={y}>
                        Year {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ttu-ink">Semester</label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
                  >
                    <option value="">Select semester</option>
                    {[1, 2, 3].map((s) => (
                      <option key={s} value={s}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-ttu-ink">Office Location</label>
                <input
                  type="text"
                  value={officeLocation}
                  onChange={(e) => setOfficeLocation(e.target.value)}
                  placeholder="e.g., Science Block, Room 204"
                  className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
                />
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-ttu-green px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ttu-greenDark disabled:opacity-60"
              >
                {saving ? "Saving changes..." : "Save Profile"}
              </button>
            </div>
          </div>
        </form>
      )}
    </AppShell>
  );
}
