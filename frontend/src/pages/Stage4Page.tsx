import React, { useEffect, useState } from "react";
import { CalendarDays, Megaphone, Clock3, Sparkles } from "lucide-react";
import { apiFetch, extractErrorMessage } from "../api/client";
import { AppShell } from "../components/AppShell";
import type {
  AcademicAnnouncementItem,
  AcademicCalendarEventItem,
  OfficeHourItem,
  PaginatedResponse,
  StudyAssistantItem,
} from "../types/api";

type Tab = "announcements" | "office-hours" | "calendar" | "assistant";

export function Stage4Page() {
  const [tab, setTab] = useState<Tab>("announcements");
  const [announcements, setAnnouncements] = useState<AcademicAnnouncementItem[]>([]);
  const [officeHours, setOfficeHours] = useState<OfficeHourItem[]>([]);
  const [events, setEvents] = useState<AcademicCalendarEventItem[]>([]);
  const [history, setHistory] = useState<StudyAssistantItem[]>([]);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [location, setLocation] = useState("");
  const [weekday, setWeekday] = useState("0");
  const [startTime, setStartTime] = useState("14:00");
  const [endTime, setEndTime] = useState("15:00");
  const [eventStarts, setEventStarts] = useState("");
  const [eventEnds, setEventEnds] = useState("");
  const [prompt, setPrompt] = useState("");

  async function load() {
    setError("");
    try {
      if (tab === "announcements") {
        const data = await apiFetch<PaginatedResponse<AcademicAnnouncementItem>>("/academics/announcements/");
        setAnnouncements(data.results);
      } else if (tab === "office-hours") {
        const data = await apiFetch<PaginatedResponse<OfficeHourItem>>("/academics/office-hours/");
        setOfficeHours(data.results);
      } else if (tab === "calendar") {
        const data = await apiFetch<PaginatedResponse<AcademicCalendarEventItem>>("/academics/calendar/");
        setEvents(data.results);
      } else {
        setHistory(await apiFetch<StudyAssistantItem[]>("/academics/assistant/history/"));
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load Stage 4 data."));
    }
  }

  useEffect(() => {
    void load();
  }, [tab]);

  async function createAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/academics/announcements/", {
        method: "POST",
        body: JSON.stringify({ title, body, priority: "NORMAL" }),
      });
      setTitle("");
      setBody("");
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to publish announcement."));
    }
  }

  async function createOfficeHour(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/academics/office-hours/", {
        method: "POST",
        body: JSON.stringify({
          weekday: Number(weekday),
          start_time: startTime,
          end_time: endTime,
          location,
          notes: "",
          is_active: true,
        }),
      });
      setLocation("");
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to add office hours."));
    }
  }

  async function createEvent(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/academics/calendar/", {
        method: "POST",
        body: JSON.stringify({
          title,
          event_type: "STUDY",
          starts_at: eventStarts,
          ends_at: eventEnds,
          location,
          notes: body,
          is_completed: false,
        }),
      });
      setTitle("");
      setLocation("");
      setBody("");
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to add calendar event."));
    }
  }

  async function askAssistant(e: React.FormEvent) {
    e.preventDefault();
    try {
      const item = await apiFetch<StudyAssistantItem>("/academics/assistant/", {
        method: "POST",
        body: JSON.stringify({ prompt }),
      });
      setHistory((prev) => [item, ...prev]);
      setPrompt("");
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to get assistant guidance."));
    }
  }

  const tabs: { id: Tab; label: string; icon: typeof Megaphone }[] = [
    { id: "announcements", label: "Announcements", icon: Megaphone },
    { id: "office-hours", label: "Office Hours", icon: Clock3 },
    { id: "calendar", label: "Academic Planner", icon: CalendarDays },
    { id: "assistant", label: "Study Assistant", icon: Sparkles },
  ];

  return (
    <AppShell title="Stage 4 Academic Services" subtitle="Lecturer communication, planning, and study support">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${tab === id ? "border-ttu-green bg-ttu-green text-white" : "border-ttu-border bg-white text-ttu-ink"}`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
        {error && <div className="rounded-lg border border-ttu-red/30 bg-red-50 px-3 py-2 text-xs text-ttu-red">{error}</div>}

        {tab === "announcements" && (
          <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
            <form onSubmit={createAnnouncement} className="space-y-2 rounded-xl border border-ttu-border bg-white p-4">
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Announcement title" className="w-full rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <textarea required value={body} onChange={(e) => setBody(e.target.value)} placeholder="Announcement details" rows={4} className="w-full rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <button className="w-full rounded-lg bg-ttu-green px-4 py-2 text-xs font-semibold text-white">Publish</button>
            </form>
            <div className="space-y-3">
              {announcements.map((item) => (
                <article key={item.id} className="rounded-xl border border-ttu-border bg-white p-4">
                  <div className="text-sm font-bold text-ttu-ink">{item.title}</div>
                  <p className="mt-1 text-xs leading-5 text-ttu-muted">{item.body}</p>
                  <div className="mt-2 text-[11px] text-ttu-muted">By @{item.lecturer_username}</div>
                </article>
              ))}
            </div>
          </div>
        )}

        {tab === "office-hours" && (
          <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
            <form onSubmit={createOfficeHour} className="space-y-2 rounded-xl border border-ttu-border bg-white p-4">
              <select value={weekday} onChange={(e) => setWeekday(e.target.value)} className="w-full rounded-lg border border-ttu-border px-3 py-2 text-sm">
                {["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map((day, index) => <option key={day} value={index}>{day}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="rounded-lg border border-ttu-border px-2 py-2 text-sm" />
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="rounded-lg border border-ttu-border px-2 py-2 text-sm" />
              </div>
              <input required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Office location" className="w-full rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <button className="w-full rounded-lg bg-ttu-green px-4 py-2 text-xs font-semibold text-white">Add office hours</button>
            </form>
            <div className="grid gap-3 sm:grid-cols-2">
              {officeHours.map((item) => (
                <div key={item.id} className="rounded-xl border border-ttu-border bg-white p-4">
                  <div className="text-sm font-bold">With @{item.lecturer_username}</div>
                  <div className="mt-1 text-xs text-ttu-muted">{item.location} · {item.start_time}-{item.end_time}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "calendar" && (
          <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
            <form onSubmit={createEvent} className="space-y-2 rounded-xl border border-ttu-border bg-white p-4">
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" className="w-full rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <input required type="datetime-local" value={eventStarts} onChange={(e) => setEventStarts(e.target.value)} className="w-full rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <input required type="datetime-local" value={eventEnds} onChange={(e) => setEventEnds(e.target.value)} className="w-full rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location (optional)" className="w-full rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Notes (optional)" rows={3} className="w-full rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <button className="w-full rounded-lg bg-ttu-green px-4 py-2 text-xs font-semibold text-white">Add to planner</button>
            </form>
            <div className="space-y-3">
              {events.map((item) => (
                <div key={item.id} className="rounded-xl border border-ttu-border bg-white p-4">
                  <div className="text-sm font-bold">{item.title}</div>
                  <div className="mt-1 text-xs text-ttu-muted">{new Date(item.starts_at).toLocaleString()} · {item.event_type}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "assistant" && (
          <div className="grid gap-4 md:grid-cols-[1fr_220px]">
            <form onSubmit={askAssistant} className="space-y-3 rounded-xl border border-ttu-border bg-white p-4">
              <textarea required value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Ask for a study plan or paste a debugging problem..." rows={5} className="w-full rounded-lg border border-ttu-border px-3 py-3 text-sm" />
              <button className="rounded-lg bg-ttu-green px-4 py-2 text-xs font-semibold text-white">Get guidance</button>
            </form>
            <div className="space-y-2">
              {history.map((item) => (
                <div key={item.id} className="rounded-lg border border-ttu-border bg-white p-3 text-xs">
                  <div className="font-semibold text-ttu-ink">{item.response_type}</div>
                  <p className="mt-1 whitespace-pre-wrap text-ttu-muted">{item.response}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
