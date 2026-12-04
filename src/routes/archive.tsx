import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Archive, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { DownloadCode } from "@/components/download-code";
import { useAuthState } from "@/lib/auth-session";
import { listArchives, getArchive, removeArchive } from "@/lib/archives.functions";

export const Route = createFileRoute("/archive")({
  head: () => ({ meta: [
    { title: "Chat and project archives — AI Mix" },
    { name: "description", content: "Restore your private saved conversations and archived app projects in AI Mix." },
    { property: "og:title", content: "Chat and project archives — AI Mix" },
    { property: "og:description", content: "Your private saved conversations and archived app projects." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: ArchivePage,
});
function ArchivePage() {
  const { user, ready } = useAuthState();
  const [filter, setFilter] = useState("chat");
  const [html, setHtml] = useState<string | null>(null);
  const client = useQueryClient();
  const load = useServerFn(listArchives);
  const get = useServerFn(getArchive);
  const restore = useServerFn(removeArchive);
  const { data = [], isPending, isError, refetch } = useQuery({ queryKey: ["archives", user?.id], queryFn: () => load(), enabled: !!user });
  return <main className="min-h-dvh bg-background text-foreground">
    <header className="flex flex-wrap items-center gap-4 border-b bg-chrome px-4 py-3"><Link to="/" className="font-display font-bold">AI Mix</Link><h1 className="flex items-center gap-2 text-sm"><Archive size={16} /> Archive</h1><Link to="/apps" className="ml-auto text-sm">My apps</Link></header>
    <section className="mx-auto max-w-3xl px-4 py-6">
      {!ready ? <p>Checking your account…</p> : !user ? <GoogleSignInButton /> : <>
        <div className="mb-6 flex gap-2" role="group" aria-label="Archive type">{["chat", "project"].map((kind) => <Button key={kind} variant={filter === kind ? "default" : "outline"} aria-pressed={filter === kind} onClick={() => { setFilter(kind); setHtml(null); }}>{kind === "chat" ? "Chats" : "Projects"}</Button>)}</div>
        {isPending ? <p>Loading archives…</p> : isError ? <Button onClick={() => void refetch()}>Try again</Button> : <ul className="space-y-3">{data.filter((row) => row.kind === filter).map((row) => <li key={row.id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4">
          <div className="w-full min-w-0 sm:w-auto sm:flex-1"><h2 className="break-words font-semibold">{row.title}</h2><p className="text-xs text-muted-foreground">{new Date(row.created_at).toLocaleDateString()}</p></div>
          {row.kind === "chat" ? <Button asChild size="sm"><Link to="/" search={{ v: "1.12", restore: row.id }}><RotateCcw size={14} /> Restore chat</Link></Button> : <>
            <Button size="sm" variant="outline" onClick={() => { void get({ data: { id: row.id } }).then((saved) => { const payload = saved.payload; if (payload && typeof payload === "object" && !Array.isArray(payload) && typeof payload["html"] === "string") setHtml(payload["html"]); }).catch(() => toast.error("Couldn't open this project.")); }}>Open snapshot</Button>
            <Button size="sm" onClick={() => { void restore({ data: { id: row.id } }).then(() => { void client.invalidateQueries({ queryKey: ["archives"] }); void client.invalidateQueries({ queryKey: ["my-published-apps"] }); toast.success("Project restored to My apps"); }).catch(() => toast.error("Couldn't restore this project.")); }}><RotateCcw size={14} /> Restore</Button>
          </>}
        </li>)}{!data.some((row) => row.kind === filter) && <li className="text-muted-foreground">No archived {filter === "chat" ? "chats" : "projects"} yet.</li>}</ul>}
        {html && <div className="mt-6"><div className="mb-2 flex justify-end"><DownloadCode html={html} /></div><iframe title="Archived project" sandbox="allow-scripts" srcDoc={html} className="h-[34rem] w-full border bg-card" /></div>}
      </>}
    </section>
  </main>;
}