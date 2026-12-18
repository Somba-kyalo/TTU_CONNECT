import React, { useEffect, useState } from "react";
import {
  FolderKanban,
  Library,
  MessageCircle,
  Search,
  Users,
  UserPlus,
} from "lucide-react";
import { apiFetch, extractErrorMessage } from "../api/client";
import { AppShell } from "../components/AppShell";
import type {
  AcademicResourceItem,
  PaginatedResponse,
  PeerGroupItem,
  PrivateMessageItem,
  ProjectShowcaseItem,
  SuggestedUserItem,
} from "../types/api";

type Tab = "resources" | "groups" | "messages" | "projects" | "partners";

export function Stage3Page() {
  const [tab, setTab] = useState<Tab>("resources");
  const [query, setQuery] = useState("");
  const [resources, setResources] = useState<AcademicResourceItem[]>([]);
  const [groups, setGroups] = useState<PeerGroupItem[]>([]);
  const [projects, setProjects] = useState<ProjectShowcaseItem[]>([]);
  const [partners, setPartners] = useState<SuggestedUserItem[]>([]);
  const [messages, setMessages] = useState<PrivateMessageItem[]>([]);
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [resourceFile, setResourceFile] = useState<File | null>(null);
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const [projectDescription, setProjectDescription] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const suffix = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
      if (tab === "resources") {
        const data = await apiFetch<PaginatedResponse<AcademicResourceItem>>(`/social/resources/${suffix}`);
        setResources(data.results);
      } else if (tab === "groups") {
        const data = await apiFetch<PaginatedResponse<PeerGroupItem>>(`/social/groups/${suffix}`);
        setGroups(data.results);
      } else if (tab === "projects") {
        const data = await apiFetch<PaginatedResponse<ProjectShowcaseItem>>(`/social/projects/${suffix}`);
        setProjects(data.results);
      } else if (tab === "partners") {
        const data = await apiFetch<SuggestedUserItem[]>(
          `/social/suggestions/${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`
        );
        setPartners(data);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [tab]);

  async function createResource(e: React.FormEvent) {
    e.preventDefault();
    try {
      const body = new FormData();
      body.set("title", resourceTitle);
      body.set("description", "Shared TTU learning resource");
      body.set("resource_type", resourceUrl ? "LINK" : "NOTES");
      if (resourceUrl) body.set("link_url", resourceUrl);
      if (resourceFile) body.set("file", resourceFile);
      await apiFetch("/social/resources/", { method: "POST", body });
      setResourceTitle("");
      setResourceUrl("");
      setResourceFile(null);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function createGroup(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/social/groups/", {
        method: "POST",
        body: JSON.stringify({ name: groupName, description: groupDescription, is_private: false }),
      });
      setGroupName("");
      setGroupDescription("");
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function joinGroup(id: string) {
    const data = await apiFetch<{ is_member: boolean; members_count: number }>(
      `/social/groups/${id}/join/`,
      { method: "POST" }
    );
    setGroups((prev) =>
      prev.map((group) =>
        group.id === id
          ? { ...group, is_member: data.is_member, members_count: data.members_count }
          : group
      )
    );
  }

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/social/projects/", {
        method: "POST",
        body: JSON.stringify({
          title: projectTitle,
          description: projectDescription,
          technologies: "",
          project_url: "",
          repository_url: "",
        }),
      });
      setProjectTitle("");
      setProjectDescription("");
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function openConversation(username: string) {
    setRecipient(username);
    setTab("messages");
    try {
      const data = await apiFetch<PaginatedResponse<PrivateMessageItem>>(
        `/social/messages/?with=${encodeURIComponent(username)}`
      );
      setMessages(data.results);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/social/messages/", {
        method: "POST",
        body: JSON.stringify({ recipient_username: recipient, body: message }),
      });
      setMessage("");
      await openConversation(recipient);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  const tabs: { id: Tab; label: string; icon: typeof Library }[] = [
    { id: "resources", label: "Resources", icon: Library },
    { id: "groups", label: "Peer Groups", icon: Users },
    { id: "messages", label: "Messages", icon: MessageCircle },
    { id: "projects", label: "Projects", icon: FolderKanban },
    { id: "partners", label: "Study Partners", icon: UserPlus },
  ];

  return (
    <AppShell title="Stage 3 Workspace" subtitle="Resources, peer learning, projects, and private communication">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
                tab === id ? "bg-ttu-green text-white" : "border border-ttu-border bg-white text-ttu-muted"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {error && <div className="rounded-lg border border-ttu-red/30 bg-red-50 px-3 py-2 text-xs text-ttu-red">{error}</div>}

        {tab !== "messages" && (
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-ttu-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void load()}
                placeholder={`Search ${tab}...`}
                className="w-full rounded-lg border border-ttu-border bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-ttu-green"
              />
            </div>
            <button type="button" onClick={() => void load()} className="rounded-lg bg-ttu-green px-4 text-xs font-semibold text-white">
              Search
            </button>
          </div>
        )}

        {tab === "resources" && (
          <>
            <form onSubmit={createResource} className="grid gap-2 rounded-xl border border-ttu-border bg-white p-4 sm:grid-cols-[1fr_1fr_auto]">
              <input required value={resourceTitle} onChange={(e) => setResourceTitle(e.target.value)} placeholder="Resource title" className="rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <input value={resourceUrl} onChange={(e) => setResourceUrl(e.target.value)} placeholder="Link or leave empty for file" className="rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <label className="rounded-lg border border-ttu-border px-3 py-2 text-xs text-ttu-muted">
                <input type="file" onChange={(e) => setResourceFile(e.target.files?.[0] || null)} className="max-w-[180px]" />
              </label>
              <button className="sm:col-span-3 rounded-lg bg-ttu-green px-4 py-2 text-xs font-semibold text-white">Share resource</button>
            </form>
            {loading ? <div className="text-xs text-ttu-muted">Loading resources...</div> : resources.map((item) => (
              <div key={item.id} className="rounded-xl border border-ttu-border bg-white p-4">
                <div className="text-sm font-bold">{item.title}</div>
                <p className="mt-1 text-xs text-ttu-muted">{item.description || item.resource_type}</p>
                <div className="mt-3 flex gap-2">
                  {item.file_url && <a href={item.file_url} target="_blank" rel="noreferrer" className="rounded-lg border border-ttu-border px-3 py-1.5 text-xs font-semibold">Open file</a>}
                  {item.link_url && <a href={item.link_url} target="_blank" rel="noreferrer" className="rounded-lg border border-ttu-border px-3 py-1.5 text-xs font-semibold">Open link</a>}
                </div>
              </div>
            ))}
          </>
        )}

        {tab === "groups" && (
          <>
            <form onSubmit={createGroup} className="grid gap-2 rounded-xl border border-ttu-border bg-white p-4 sm:grid-cols-2">
              <input required value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Group name" className="rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <input required value={groupDescription} onChange={(e) => setGroupDescription(e.target.value)} placeholder="Description" className="rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <button className="sm:col-span-2 rounded-lg bg-ttu-green px-4 py-2 text-xs font-semibold text-white">Create peer group</button>
            </form>
            {groups.map((group) => (
              <div key={group.id} className="flex items-center justify-between rounded-xl border border-ttu-border bg-white p-4">
                <div><div className="text-sm font-bold">{group.name}</div><p className="mt-1 text-xs text-ttu-muted">{group.description} · {group.members_count} members</p></div>
                <button type="button" onClick={() => void joinGroup(group.id)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${group.is_member ? "border border-ttu-border" : "bg-ttu-green text-white"}`}>
                  {group.is_member ? "Leave" : "Join"}
                </button>
              </div>
            ))}
          </>
        )}

        {tab === "partners" && partners.map((person) => (
          <div key={person.username} className="flex items-center justify-between rounded-xl border border-ttu-border bg-white p-4">
            <div><div className="text-sm font-bold">{person.full_name}</div><p className="text-xs text-ttu-muted">@{person.username} · {person.course_name || "TTU"}</p></div>
            {person.username && <button type="button" onClick={() => void openConversation(person.username!)} className="rounded-lg bg-ttu-blue px-3 py-2 text-xs font-semibold text-white">Message</button>}
          </div>
        ))}

        {tab === "projects" && (
          <>
            <form onSubmit={createProject} className="grid gap-2 rounded-xl border border-ttu-border bg-white p-4 sm:grid-cols-2">
              <input required value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} placeholder="Project title" className="rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <input required value={projectDescription} onChange={(e) => setProjectDescription(e.target.value)} placeholder="Short description" className="rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <button className="sm:col-span-2 rounded-lg bg-ttu-green px-4 py-2 text-xs font-semibold text-white">Publish project</button>
            </form>
            {projects.map((project) => (
              <div key={project.id} className="rounded-xl border border-ttu-border bg-white p-4">
                <div className="text-sm font-bold">{project.title}</div>
                <p className="mt-1 text-xs leading-5 text-ttu-muted">{project.description}</p>
              </div>
            ))}
          </>
        )}

        {tab === "messages" && (
          <div className="grid gap-4 md:grid-cols-[220px_1fr]">
            <div className="rounded-xl border border-ttu-border bg-white p-3">
              <div className="text-xs font-bold uppercase text-ttu-muted">Conversation</div>
              <input value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="username" className="mt-3 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm" />
              <button type="button" onClick={() => recipient && void openConversation(recipient)} className="mt-2 w-full rounded-lg bg-ttu-blue px-3 py-2 text-xs font-semibold text-white">Open</button>
            </div>
            <div className="rounded-xl border border-ttu-border bg-white p-4">
              <div className="min-h-48 space-y-2">
                {messages.map((item) => (
                  <div key={item.id} className={`max-w-[85%] rounded-lg px-3 py-2 text-xs ${item.sender.username === recipient ? "bg-ttu-canvas" : "ml-auto bg-ttu-greenSoft"}`}>
                    {item.body}
                  </div>
                ))}
              </div>
              <form onSubmit={sendMessage} className="mt-3 flex gap-2">
                <input required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write a message..." className="flex-1 rounded-lg border border-ttu-border px-3 py-2 text-sm" />
                <button className="rounded-lg bg-ttu-green px-4 text-xs font-semibold text-white">Send</button>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
