import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Archive, Copy, ExternalLink, GlobeOff, Loader2, Moon, Sun } from "lucide-react";
import { toast } from "sonner";

import { AccountMenu } from "@/components/account-menu";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { useAuthState } from "@/lib/auth-session";
import { useTheme } from "@/lib/theme";
import { deleteMyPreview, listMyPreviews } from "@/lib/previews.functions";
import { archiveProject, listArchives } from "@/lib/archives.functions";

export const Route = createFileRoute("/apps")({
  head: () => ({
    meta: [
      { title: "My apps — AI Mix" },
      { name: "description", content: "Every browser app you published from an AI Mix chat, with its shareable link." },
      { property: "og:title", content: "My apps — AI Mix" },
      { property: "og:description", content: "Every browser app you published from an AI Mix chat, with its shareable link." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppsPage,
});

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "";

function AppsPage() {
  const { user, ready } = useAuthState();
  const { theme, toggle } = useTheme();
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteMyPreview);
  const archive = useServerFn(archiveProject);
  const loadArchives = useServerFn(listArchives);
  const { data: archives = [] } = useQuery({ queryKey: ["archives", user?.id], queryFn: () => loadArchives(), enabled: !!user });
  const { data, isPending, isError } = useQuery({
    queryKey: ["my-published-apps"],
    queryFn: () => listMyPreviews(),
    enabled: !!user,
  });
  const rows = (data?.rows ?? []).filter((row) => !archives.some((item) => item.project_id === row.id));

  const drop = async (id: string, title: string) => {
    const result = await remove({ data: { id } });
    if (result.error) toast.error(result.error);
    else {
      toast.success(`${title} unpublished`);
      void queryClient.invalidateQueries({ queryKey: ["my-published-apps"] });
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background font-sans text-foreground">
      <header className="flex items-center gap-3 border-b bg-chrome px-4 py-3">
        <Link to="/" className="shrink-0 font-display text-lg font-bold tracking-tight">AI<span className="text-primary">mix</span></Link>
        <h1 className="min-w-0 truncate text-sm text-muted-foreground">My apps</h1>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Button asChild variant="ghost" size="icon"><Link to="/archive" aria-label="Chat and project archive" title="Archive"><Archive size={16} /></Link></Button>
          <button type="button" onClick={toggle} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"} className="rounded-full p-2 text-muted-foreground hover:bg-background/60 hover:text-foreground">
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          {user ? <AccountMenu /> : <GoogleSignInButton size="sm" />}
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        {!ready ? <p className="text-muted-foreground">Checking your account…</p> : !user ? (
          <div className="flex flex-col items-start gap-4 rounded-xl border bg-card p-6">
            <div>
              <h2 className="font-display text-xl font-semibold">Sign in to see your apps</h2>
              <p className="mt-1 text-sm text-muted-foreground">Published pages stay public, but this list is tied to your account.</p>
            </div>
            <GoogleSignInButton />
          </div>
        ) : isPending ? (
          <p className="flex items-center gap-2 text-muted-foreground"><Loader2 size={16} className="animate-spin" /> Loading your apps…</p>
        ) : isError || data?.error ? (
          <p className="text-sm text-destructive">{data?.error ?? "Couldn't load your apps. Try again."}</p>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-start gap-4 rounded-xl border bg-card p-6">
            <div>
              <h2 className="font-display text-xl font-semibold">Nothing published yet</h2>
              <p className="mt-1 text-sm text-muted-foreground">Ask ChatGPT, Bubble, Base44 or Lovable to build you an app, then press Publish to put it here.</p>
            </div>
            <Button asChild><Link to="/">Start a chat</Link></Button>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
                <div className="min-w-0">
                  <h2 className="truncate font-display text-base font-semibold" title={row.title}>{row.title}</h2>
                  <p className="text-xs text-muted-foreground">Published {day(row.created_at)}</p>
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-2">
                  <Button size="sm" asChild><Link to="/p/$previewId" params={{ previewId: row.id }} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> Open</Link></Button>
                  <Button size="sm" variant="outline" onClick={async () => {
                    const url = `${window.location.origin}/p/${row.id}`;
                    try { await navigator.clipboard.writeText(url); toast.success("Link copied"); }
                    catch { toast.error("Couldn't copy the link."); }
                  }}><Copy size={14} /> Copy link</Button>
                  <UnpublishButton onUnpublish={() => drop(row.id, row.title)} />
                  <Button size="sm" variant="ghost" title="Move to archive; public link stays available" onClick={() => { void archive({ data: { id: row.id } }).then(() => { void queryClient.invalidateQueries({ queryKey: ["archives"] }); toast.success("Project archived; its public link stays available"); }).catch(() => toast.error("Couldn't archive this project.")); }}><Archive size={14} /> Archive</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

/** Taking a page down is permanent, so it takes a second click to confirm. */
function UnpublishButton({ onUnpublish }: { onUnpublish: () => void }) {
  const [confirming, setConfirming] = useState(false);
  if (confirming) {
    return (
      <span className="flex items-center gap-1">
        <Button size="sm" variant="destructive" onClick={() => { setConfirming(false); onUnpublish(); }}>Confirm</Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Keep</Button>
      </span>
    );
  }
  return <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}><GlobeOff size={14} /> Unpublish</Button>;
}
