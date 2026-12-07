import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, ShieldCheck, Users } from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";
import ttuLogo from "../assets/ttu-logo.png";

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-ttu-canvas text-ttu-ink">
      {/* Top Navbar */}
      <header className="border-b border-ttu-border bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-ttu-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-ttu-greenDark"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg border border-ttu-border bg-white px-4 py-2 text-sm font-medium text-ttu-ink transition hover:bg-ttu-canvas"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-ttu-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-ttu-greenDark"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-md border border-ttu-green/25 bg-ttu-greenSoft px-3 py-1 text-xs font-semibold text-ttu-greenDark">
              <GraduationCap className="h-3.5 w-3.5" />
              Taita Taveta University — Home of Ideas
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ttu-ink sm:text-4xl">
              Academic collaboration, peer learning, and verified knowledge sharing for TTU.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-ttu-muted">
              TTU CONNECT brings students and verified lecturers together into one structured university workspace—built around TTU schools, departments, and degree programmes.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-ttu-green px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ttu-greenDark"
              >
                Register with TTU Email
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-ttu-blue/40 bg-white px-5 py-2.5 text-sm font-semibold text-ttu-blueDark transition hover:bg-ttu-blueSoft"
              >
                Sign in to your account
              </Link>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-ttu-border bg-white p-3.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-ttu-greenDark">
                  Students
                </div>
                <div className="mt-1 text-sm font-medium text-ttu-ink">@students.ttu.ac.ke</div>
                <p className="mt-1 text-xs text-ttu-muted">
                  Verify your student email to unlock your academic profile and course workspace.
                </p>
              </div>
              <div className="rounded-lg border border-ttu-border bg-white p-3.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-ttu-blueDark">
                  Lecturers &amp; Staff
                </div>
                <div className="mt-1 text-sm font-medium text-ttu-ink">@ttu.ac.ke</div>
                <p className="mt-1 text-xs text-ttu-muted">
                  Verify your university email and submit staff credentials for administrator approval.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-ttu-border bg-white p-6">
              <div className="flex items-center gap-4 border-b border-ttu-border pb-5">
                <img
                  src={ttuLogo}
                  alt="Taita Taveta University Logo"
                  className="h-16 w-16 rounded-full bg-white object-contain p-1 ring-1 ring-ttu-border"
                />
                <div>
                  <div className="text-sm font-bold text-ttu-ink">Verified University Identity</div>
                  <div className="text-xs text-ttu-muted">
                    Stage 1 Foundation &amp; Role-Based Access
                  </div>
                </div>
              </div>

              <ul className="mt-5 space-y-3.5 text-sm">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ttu-green" />
                  <div>
                    <span className="font-medium text-ttu-ink">Domain-verified accounts</span>
                    <p className="text-xs text-ttu-muted">
                      Only official TTU student and staff email addresses can register.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ttu-blue" />
                  <div>
                    <span className="font-medium text-ttu-ink">Administrator-approved lecturers</span>
                    <p className="text-xs text-ttu-muted">
                      Lecturer privileges are strictly reviewed and audit-logged.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-ttu-gold" />
                  <div>
                    <span className="font-medium text-ttu-ink">TTU Academic Catalog</span>
                    <p className="text-xs text-ttu-muted">
                      Organized across Schools, Departments, Courses, Year, and Semester.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-ttu-green" />
                  <div>
                    <span className="font-medium text-ttu-ink">Ready for Stage 2 Social &amp; Q&amp;A</span>
                    <p className="text-xs text-ttu-muted">
                      Built cleanly for academic feeds, debugging Q&amp;A, peer groups, and resources.
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
