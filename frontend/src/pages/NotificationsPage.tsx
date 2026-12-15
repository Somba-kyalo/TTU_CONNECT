import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck, Clock } from "lucide-react";
import { apiFetch } from "../api/client";
import { AppShell } from "../components/AppShell";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { NotificationItem, PaginatedResponse } from "../types/api";

function getNotificationLink(n: NotificationItem): string | null {
  if (n.target_type === "Post" && n.target_id) return `/posts/${n.target_id}`;
  if (n.target_type === "Question" && n.target_id) return `/qa/${n.target_id}`;
  if (n.target_type === "Profile" && n.target_id) return `/users/${n.target_id}`;
  return null;
}

export function NotificationsPage() {
  const { reloadUser } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiFetch<PaginatedResponse<NotificationItem>>("/notifications/");
        if (active) setItems(res.results);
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
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    await reloadUser();
  };

  const markAllRead = async () => {
    await apiFetch("/notifications/read-all/", { method: "POST" });
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await reloadUser();
  };

  return (
    <AppShell title="Notifications" subtitle="Likes, replies, reposts, @mentions, followers, and Q&A updates">
      <div className="rounded-xl border border-ttu-border bg-white p-5">
        <div className="flex items-center justify-between border-b border-ttu-border pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-ttu-ink">
            <Bell className="h-4 w-4 text-ttu-blue" />
            <span>Activity</span>
          </div>
          {items.some((n) => !n.is_read) && (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-ttu-blueDark hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>

        {loading ? (
          <p className="py-8 text-center text-xs text-ttu-muted">Loading notifications...</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-xs text-ttu-muted">You are all caught up.</p>
        ) : (
          <ul className="divide-y divide-ttu-border">
            {items.map((n) => {
              const targetLink = getNotificationLink(n);
              return (
                <li key={n.id} className="flex items-start justify-between gap-3 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-ttu-ink">{n.title}</span>
                      <StatusBadge variant={n.is_read ? "neutral" : "blue"}>
                        {n.notification_type}
                      </StatusBadge>
                    </div>
                    <p className="mt-1 text-xs text-ttu-muted">{n.message}</p>
                    <div className="mt-1.5 flex items-center gap-3 text-[11px] text-ttu-muted">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(n.created_at).toLocaleString()}
                      </span>
                      {targetLink && (
                        <Link to={targetLink} className="font-semibold text-ttu-blueDark hover:underline">
                          View
                        </Link>
                      )}
                    </div>
                  </div>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => void markRead(n.id)}
                      className="shrink-0 rounded-md border border-ttu-border px-2.5 py-1 text-[11px] font-medium hover:bg-ttu-canvas"
                    >
                      Mark read
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
