import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { UPDATES } from "@/lib/updates";
import { Button } from "@/components/ui/button";
import { isAppVersion, LATEST_VERSION } from "@/lib/app-version";
import { useAppVersion } from "@/lib/use-app-version";
import originalCrash from "@/assets/original-crash.asset.json";

export const Route = createFileRoute("/updates")({
  head: () => ({ meta: [
    { title: "Updates — AI Mix" },
    { name: "description", content: "See how AI Mix grew, update by update." },
    { property: "og:title", content: "Updates — AI Mix" },
    { property: "og:description", content: "See how AI Mix grew, update by update." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  validateSearch: (search: Record<string, unknown>): { v?: string } => isAppVersion(search["v"]) ? { v: search["v"] } : {},
  component: Updates,
});

function Updates() {
  const { v } = Route.useSearch();
  useAppVersion(v);
  const navigate = Route.useNavigate();
  const fromUrl = UPDATES.findIndex((x) => x.version === v);
  const pick = fromUrl >= 0 ? fromUrl : 0;
  // Remember the viewed update; reopen it when the page is opened without one picked.
  useEffect(() => {
    try {
      if (fromUrl >= 0 && v) localStorage.setItem("ai-mix-last-update", v);
      else { const saved = localStorage.getItem("ai-mix-last-update"); if (isAppVersion(saved) && saved !== LATEST_VERSION) void navigate({ search: { v: saved }, replace: true }); }
    } catch { /* optional */ }
  }, [fromUrl, v, navigate]);
  const u = UPDATES[pick] ?? UPDATES[0];
  if (!u) return null;
  return <main className="min-h-screen bg-background text-foreground">
    <header className="flex h-12 items-center gap-4 border-b bg-chrome px-4"><Link to="/" search={{ v: u.version }} className="font-display font-bold">AI Mix</Link><span className="text-sm text-muted-foreground">Updates</span></header>
    <div role="tablist" aria-label="Updates" className="flex gap-1 overflow-x-auto border-b px-4 py-2 [scrollbar-width:thin]">
      {UPDATES.map((x, i) => <Link key={x.version} to="/updates" search={{ v: x.version }} role="tab" aria-selected={i === pick}
        className={`shrink-0 rounded-full px-3 py-1 text-sm ${i === pick ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}>v{x.version}</Link>)}
    </div>
    <section className="mx-auto max-w-2xl px-4 py-10">
      <p className="text-sm text-muted-foreground">Version {u.version}{pick === 0 ? " · latest" : ""}</p>
      <h1 className="mt-1 font-display text-3xl font-semibold">{u.title}</h1>
      <p className="mt-2 text-lg">{u.summary}</p>
      {u.before && <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border p-4"><div className="text-xs font-semibold uppercase text-muted-foreground">Before</div><p className="mt-1 text-sm">{u.before}</p></div>
        <div className="rounded-lg border border-primary/40 bg-primary/5 p-4"><div className="text-xs font-semibold uppercase text-primary">After</div><p className="mt-1 text-sm">{u.summary}</p></div>
      </div>}
      <ul className="mt-6 list-disc space-y-2 pl-5">{u.changes.map((c) => <li key={c}>{c}</li>)}</ul>
      {u.screenshot && <figure className="mt-6">
        <img src={originalCrash.url} alt="Original AI Mix error screen: This page didn't load, with Try again and Go home buttons." className="h-auto w-full rounded-lg border" />
        <figcaption className="mt-2 text-xs text-muted-foreground">Your original screenshot from early development. v0.1 is a history label, not an archived release number.</figcaption>
      </figure>}
      <p className="mt-6 text-xs text-muted-foreground">Historical versions are recreations using today’s AI models, not archived releases.</p>
      <Button asChild className="mt-6"><Link to="/" search={{ v: u.version }}>Open AI Mix v{u.version}</Link></Button>
      <div className="mt-4 flex gap-2">
        <Button variant="outline" disabled={!UPDATES[pick + 1]} asChild={!!UPDATES[pick + 1]}>{UPDATES[pick + 1] ? <Link to="/updates" search={{ v: UPDATES[pick + 1]?.version ?? u.version }}>← Older</Link> : <span>← Older</span>}</Button>
        <Button variant="outline" disabled={pick === 0} asChild={pick > 0}>{pick > 0 ? <Link to="/updates" search={{ v: UPDATES[pick - 1]?.version ?? u.version }}>Newer →</Link> : <span>Newer →</span>}</Button>
      </div>
    </section>
  </main>;
}
