import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  Bookmark,
  Compass,
  FolderKanban,
  GraduationCap,
  Hash,
  HelpCircle,
  Home,
  LayoutDashboard,
  LogOut,
  Search,
  ShieldCheck,
  UserCheck,
  UserCircle,
  UserPlus,
} from "lucide-react";
import { apiFetch } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { HashtagItem, SuggestedUserItem } from "../types/api";
import { BrandLogo } from "./BrandLogo";
import { StatusBadge } from "./StatusBadge";

export function AppShell({
  title,
  subtitle,
  hideRightSidebar = false,
  children,
}: {
  title: string;
  subtitle?: string;
  hideRightSidebar?: boolean;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [trending, setTrending] = useState<HashtagItem[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestedUserItem[]>([]);

  useEffect(() => {
    if (hideRightSidebar || !user) return;
    let active = true;
    (async () => {
      try {
        const [trendRes, sugRes] = await Promise.all([
          apiFetch<HashtagItem[]>("/social/trending/"),
          apiFetch<SuggestedUserItem[]>("/social/suggestions/"),
        ]);
        if (!active) return;
        setTrending(trendRes.slice(0, 6));
        setSuggestions(sugRes.slice(0, 4));
      } catch {
        // Non-blocking sidebar widgets
      }
    })();
    return () => {
      active = false;
    };
  }, [hideRightSidebar, user]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/explore?q=${encodeURIComponent(q)}`);
  };

  const handleFollowToggle = async (username: string) => {
    try {
      const res = await apiFetch<{ is_following: boolean; followers_count: number }>(
        `/social/users/${username}/follow/`,
        { method: "POST" }
      );
      setSuggestions((prev) =>
        prev.map((u) =>
          u.username === username
            ? { ...u, is_following: res.is_following, followers_count: res.followers_count }
            : u
        )
      );
    } catch {
      // Ignore transient errors
    }
  };

  const navItems = [
    { to: "/feed", label: "Home", icon: Home, visible: true },
    { to: "/explore", label: "Explore", icon: Compass, visible: true },
    { to: "/qa", label: "Q&A Forum", icon: HelpCircle, visible: true },
    { to: "/stage3", label: "Stage 3", icon: FolderKanban, visible: true },
    { to: "/stage4", label: "Stage 4", icon: GraduationCap, visible: true },
    {
      to: "/notifications",
      label: "Notifications",
      icon: Bell,
      badge: user?.unread_notifications_count || 0,
      visible: true,
    },
    { to: "/bookmarks", label: "Bookmarks", icon: Bookmark, visible: true },
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard, visible: true },
    { to: "/profile", label: "Profile", icon: UserCircle, visible: true },
    {
      to: "/lecturer",
      label: "Lecturer Portal",
      icon: UserCheck,
      visible: user?.intended_account_type === "LECTURER" || user?.role === "LECTURER",
    },
    {
      to: "/admin",
      label: "Admin Console",
      icon: ShieldCheck,
      visible: user?.role === "ADMIN",
    },
  ].filter((item) => item.visible);

  const mobileNav = navItems.slice(0, 5);

  return (
    <div className="min-h-screen bg-ttu-canvas pb-16 text-ttu-ink md:pb-0">
      <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
        {/* Left Navigation Sidebar */}
        <aside className="border-b border-ttu-border bg-white px-4 py-3 md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:justify-between md:border-b-0 md:border-r md:px-4 md:py-5">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <Link to="/feed">
                <BrandLogo />
              </Link>
              <button
                onClick={handleLogout}
                type="button"
                className="inline-flex items-center gap-1 rounded-lg border border-ttu-border px-2.5 py-1.5 text-xs font-medium text-ttu-muted md:hidden"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>

            <nav className="hidden md:flex md:flex-col md:gap-1">
              {navItems.map(({ to, label, icon: Icon, badge }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-ttu-greenSoft text-ttu-greenDark"
                        : "text-ttu-muted hover:bg-ttu-canvas hover:text-ttu-ink"
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {badge && badge > 0 ? (
                    <span className="rounded-full bg-ttu-blue px-2 py-0.5 text-[11px] font-semibold text-white">
                      {badge}
                    </span>
                  ) : null}
                </NavLink>
              ))}
            </nav>
          </div>

          {user && (
            <div className="hidden border-t border-ttu-border pt-4 md:block">
              <Link to="/profile" className="flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-ttu-canvas">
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
              </Link>
              <div className="mt-2.5 flex items-center justify-between px-1.5">
                <StatusBadge variant={user.role === "ADMIN" ? "gold" : user.role === "LECTURER" ? "blue" : "green"}>
                  {user.role}
                </StatusBadge>
                <button
                  onClick={handleLogout}
                  type="button"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-ttu-muted hover:bg-ttu-canvas hover:text-ttu-ink"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* Central Feed / Workspace Column */}
        <main className="min-w-0 flex-1 border-ttu-border px-4 py-5 sm:px-6 md:py-6 xl:border-r">
          <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-ttu-border pb-4">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-ttu-ink sm:text-xl">{title}</h1>
              {subtitle && <p className="mt-0.5 text-xs text-ttu-muted sm:text-sm">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/qa"
                className="rounded-lg border border-ttu-blue/40 bg-ttu-blueSoft px-3 py-1.5 text-xs font-semibold text-ttu-blueDark hover:bg-ttu-blue/15"
              >
                Ask Q&amp;A
              </Link>
              <Link
                to="/notifications"
                className="inline-flex items-center gap-1.5 rounded-lg border border-ttu-border bg-white px-3 py-1.5 text-xs font-medium text-ttu-ink hover:bg-ttu-canvas"
              >
                <Bell className="h-3.5 w-3.5 text-ttu-blue" />
                <span>{user?.unread_notifications_count ?? 0}</span>
              </Link>
            </div>
          </header>

          {children}
        </main>

        {/* Right Discovery Sidebar */}
        {!hideRightSidebar && (
          <aside className="hidden w-80 shrink-0 space-y-5 px-5 py-6 xl:block">
            <form onSubmit={handleSearch} className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ttu-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts, #tags, @users..."
                className="w-full rounded-lg border border-ttu-border bg-white py-2 pl-9 pr-3 text-xs text-ttu-ink outline-none focus:border-ttu-green"
              />
            </form>

            {/* Trending Academic Topics */}
            <section className="rounded-xl border border-ttu-border bg-white p-4">
              <div className="flex items-center justify-between border-b border-ttu-border pb-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wide text-ttu-ink">
                  Trending Topics
                </h2>
                <Link to="/explore" className="text-[11px] font-medium text-ttu-blueDark hover:underline">
                  See all
                </Link>
              </div>
              {trending.length === 0 ? (
                <p className="py-4 text-xs text-ttu-muted">
                  Post with #Python, #Django, or #Networking to start trends.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-ttu-border">
                  {trending.map((tag) => (
                    <li key={tag.id} className="py-2">
                      <Link
                        to={`/explore?hashtag=${encodeURIComponent(tag.name)}`}
                        className="flex items-center justify-between text-xs hover:text-ttu-greenDark"
                      >
                        <span className="inline-flex items-center gap-1.5 font-semibold text-ttu-ink">
                          <Hash className="h-3.5 w-3.5 text-ttu-green" />
                          {tag.name}
                        </span>
                        <span className="text-[11px] text-ttu-muted">{tag.usage_count} posts</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Who to Follow */}
            <section className="rounded-xl border border-ttu-border bg-white p-4">
              <h2 className="border-b border-ttu-border pb-2.5 text-xs font-bold uppercase tracking-wide text-ttu-ink">
                Suggested Scholars
              </h2>
              {suggestions.length === 0 ? (
                <p className="py-4 text-xs text-ttu-muted">No new suggestions right now.</p>
              ) : (
                <ul className="mt-2 space-y-3">
                  {suggestions.map((person) => (
                    <li key={person.username} className="flex items-center justify-between gap-2">
                      <Link
                        to={`/users/${person.username}`}
                        className="flex min-w-0 items-center gap-2.5"
                      >
                        {person.avatar_url ? (
                          <img
                            src={person.avatar_url}
                            alt={person.full_name}
                            className="h-8 w-8 rounded-full object-cover ring-1 ring-ttu-border"
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ttu-greenSoft text-[11px] font-bold text-ttu-greenDark">
                            {person.full_name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 truncate text-xs font-semibold text-ttu-ink">
                            <span className="truncate">{person.full_name}</span>
                            {person.is_lecturer_verified && (
                              <span className="shrink-0 text-[10px] font-bold text-ttu-blueDark">✓</span>
                            )}
                          </div>
                          <div className="truncate text-[11px] text-ttu-muted">@{person.username}</div>
                        </div>
                      </Link>
                      {person.username && (
                        <button
                          type="button"
                          onClick={() => void handleFollowToggle(person.username!)}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                            person.is_following
                              ? "border border-ttu-border bg-ttu-canvas text-ttu-ink"
                              : "bg-ttu-green text-white hover:bg-ttu-greenDark"
                          }`}
                        >
                          <UserPlus className="h-3 w-3" />
                          {person.is_following ? "Following" : "Follow"}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        )}
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-ttu-border bg-white py-2 md:hidden">
        {mobileNav.map(({ to, label, icon: Icon, badge }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
                isActive ? "text-ttu-greenDark" : "text-ttu-muted"
              }`
            }
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
            {badge && badge > 0 ? (
              <span className="absolute right-0.5 top-0 h-2 w-2 rounded-full bg-ttu-blue" />
            ) : null}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
