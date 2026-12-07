import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  BookOpen,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserCheck,
  UserCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { BrandLogo } from "./BrandLogo";
import { StatusBadge } from "./StatusBadge";

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, visible: true },
    { to: "/profile", label: "My Profile", icon: UserCircle, visible: true },
    {
      to: "/lecturer",
      label: "Lecturer Portal",
      icon: UserCheck,
      visible: user?.intended_account_type === "LECTURER" || user?.role === "LECTURER",
    },
    {
      to: "/admin",
      label: "Administration",
      icon: ShieldCheck,
      visible: user?.role === "ADMIN",
    },
  ].filter((item) => item.visible);

  return (
    <div className="min-h-screen bg-ttu-canvas text-ttu-ink">
      <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
        {/* Left Navigation Rail */}
        <aside className="border-b border-ttu-border bg-white px-4 py-4 md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:justify-between md:border-b-0 md:border-r md:px-5 md:py-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between md:block">
              <BrandLogo />
            </div>

            <nav className="flex gap-2 overflow-x-auto md:flex-col md:gap-1">
              {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-ttu-greenSoft text-ttu-greenDark"
                        : "text-ttu-muted hover:bg-ttu-canvas hover:text-ttu-ink"
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="hidden rounded-lg border border-ttu-border bg-ttu-canvas p-3 md:block">
              <div className="flex items-center gap-2 text-xs font-semibold text-ttu-ink">
                <BookOpen className="h-3.5 w-3.5 text-ttu-blue" />
                <span>Stage 1 Foundation</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ttu-muted">
                Social feed, Q&amp;A, resources, and peer groups unlock in Stages 2–3.
              </p>
            </div>
          </div>

          {user && (
            <div className="mt-4 hidden border-t border-ttu-border pt-4 md:block">
              <div className="flex items-center gap-3">
                {user.profile?.avatar_url ? (
                  <img
                    src={user.profile.avatar_url}
                    alt={user.profile.full_name}
                    className="h-9 w-9 rounded-full object-cover ring-1 ring-ttu-border"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ttu-greenSoft text-xs font-bold text-ttu-greenDark">
                    {(user.profile?.full_name || user.username).slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-ttu-ink">
                    {user.profile?.full_name || user.username}
                  </div>
                  <div className="truncate text-xs text-ttu-muted">@{user.username}</div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <StatusBadge variant={user.role === "ADMIN" ? "gold" : user.role === "LECTURER" ? "blue" : "green"}>
                  {user.role}
                </StatusBadge>
                <button
                  onClick={handleLogout}
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-ttu-muted hover:bg-ttu-canvas hover:text-ttu-ink"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 md:py-8">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-ttu-border pb-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-ttu-ink">{title}</h1>
              {subtitle && <p className="mt-0.5 text-sm text-ttu-muted">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-3">
              <NavLink
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg border border-ttu-border bg-white px-3 py-1.5 text-xs font-medium text-ttu-ink hover:bg-ttu-canvas"
              >
                <Bell className="h-3.5 w-3.5 text-ttu-blue" />
                <span>{user?.unread_notifications_count ?? 0} unread</span>
              </NavLink>
              <button
                onClick={handleLogout}
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg border border-ttu-border bg-white px-3 py-1.5 text-xs font-medium text-ttu-muted hover:text-ttu-ink md:hidden"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </header>

          {children}
        </main>
      </div>
    </div>
  );
}
