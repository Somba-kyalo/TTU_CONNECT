import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { apiFetch, extractErrorMessage } from "../api/client";
import { AppShell } from "../components/AppShell";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { Department, LecturerVerificationRequestItem } from "../types/api";

export function LecturerPortalPage() {
  const { user } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [requests, setRequests] = useState<LecturerVerificationRequestItem[]>([]);

  const [departmentId, setDepartmentId] = useState("");
  const [staffNumber, setStaffNumber] = useState("");
  const [academicTitle, setAcademicTitle] = useState("");
  const [qualificationNote, setQualificationNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    const [depts, reqs] = await Promise.all([
      apiFetch<Department[]>("/academics/departments/"),
      apiFetch<LecturerVerificationRequestItem[]>("/administration/lecturer-verifications/me/"),
    ]);
    setDepartments(depts);
    setRequests(reqs);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const hasPending = requests.some((r) => r.status === "PENDING");
  const isVerified = user?.role === "LECTURER" && user?.profile?.is_lecturer_verified;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch("/administration/lecturer-verifications/me/", {
        method: "POST",
        body: JSON.stringify({
          department: departmentId,
          staff_number: staffNumber,
          academic_title: academicTitle,
          qualification_note: qualificationNote,
        }),
      });
      setStaffNumber("");
      setQualificationNote("");
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to submit verification request."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Lecturer Portal & Verification"
      subtitle="Verified lecturer status requires administrator review of your TTU staff credentials"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-ttu-border bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-ttu-border pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-ttu-blue" />
              <h2 className="text-sm font-semibold text-ttu-ink">Lecturer Verification Status</h2>
            </div>
            {isVerified ? (
              <StatusBadge variant="blue">Verified Lecturer</StatusBadge>
            ) : hasPending ? (
              <StatusBadge variant="gold">Pending Admin Review</StatusBadge>
            ) : (
              <StatusBadge variant="neutral">Not Verified</StatusBadge>
            )}
          </div>

          {isVerified ? (
            <div className="mt-4 rounded-lg border border-ttu-blue/30 bg-ttu-blueSoft p-4 text-sm text-ttu-ink">
              Your TTU lecturer account is verified. You are ready for course announcements, verified answers, and lecturer communities in upcoming stages.
            </div>
          ) : hasPending ? (
            <div className="mt-4 rounded-lg border border-ttu-gold/30 bg-ttu-goldSoft p-4 text-sm text-ttu-ink">
              Your lecturer verification request is currently awaiting review by a TTU CONNECT administrator.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-ttu-red">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-ttu-ink">Department</label>
                <select
                  required
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
                >
                  <option value="">Select your department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-ttu-ink">TTU Staff Number</label>
                  <input
                    type="text"
                    required
                    value={staffNumber}
                    onChange={(e) => setStaffNumber(e.target.value)}
                    placeholder="e.g., TTU-STF-108"
                    className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ttu-ink">Academic Title</label>
                  <input
                    type="text"
                    value={academicTitle}
                    onChange={(e) => setAcademicTitle(e.target.value)}
                    placeholder="e.g., Dr., Senior Lecturer"
                    className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ttu-ink">Courses Taught / Notes</label>
                <textarea
                  rows={3}
                  value={qualificationNote}
                  onChange={(e) => setQualificationNote(e.target.value)}
                  placeholder="List primary units or departmental role for faster verification..."
                  className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-ttu-green px-5 py-2.5 text-sm font-semibold text-white hover:bg-ttu-greenDark disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit Verification Request"}
              </button>
            </form>
          )}
        </div>

        <div className="rounded-xl border border-ttu-border bg-white p-6 lg:col-span-5">
          <h2 className="border-b border-ttu-border pb-3 text-sm font-semibold text-ttu-ink">
            Submission History
          </h2>
          {requests.length === 0 ? (
            <p className="py-6 text-center text-xs text-ttu-muted">No verification requests submitted yet.</p>
          ) : (
            <ul className="divide-y divide-ttu-border">
              {requests.map((r) => (
                <li key={r.id} className="py-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ttu-ink">{r.staff_number}</span>
                    <StatusBadge
                      variant={
                        r.status === "APPROVED" ? "green" : r.status === "REJECTED" ? "red" : "gold"
                      }
                    >
                      {r.status}
                    </StatusBadge>
                  </div>
                  <div className="mt-1 text-ttu-muted">{r.department_name}</div>
                  {r.rejection_reason && (
                    <div className="mt-1 text-ttu-red">Reason: {r.rejection_reason}</div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AppShell>
  );
}
