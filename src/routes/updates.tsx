import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { UPDATES } from "@/lib/updates";

export const Route = createFileRoute("/updates")({
  head: () => ({ meta: [
    { title: "Updates — AI Mix" },
    { name: "description", content: "See how AI Mix grew, update by update." },
    { property: "og:title", content: "Updates — AI Mix" },
    { property: "og:description", content: "See how AI Mix grew, update by update." },
  ] }),
  component: Updates,
});

function Updates() {
  const [pick, setPickRaw] = useState(0);
  // Reopen the update the visitor last viewed (read after mount to avoid hydration mismatch).
  useEffect(() => {
    try { const v = localStorage.getItem("ai-mix-last-update"); const i = UPDATES.findIndex((x) => x.version === v); if (i >= 0) setPickRaw(i); } catch { /* optional */ }
  }, []);
  const setPick = (i: number) => { setPickRaw(i); try { localStorage.setItem("ai-mix-last-update", UPDATES[i]!.version); } catch { /* optional */ } };
  const u = UPDATES[pick]!;
  return <main className="min-h-screen bg-background text-foreground">
    <header className="flex h-12 items-center gap-4 border-b bg-chrome px-4"><Link to="/" className="font-display font-bold">AI Mix</Link><span className="text-sm text-muted-foreground">Updates</span></header>
    <div role="tablist" aria-label="Updates" className="flex gap-1 overflow-x-auto border-b px-4 py-2 [scrollbar-width:thin]">
      {UPDATES.map((x, i) => <button key={x.version} role="tab" aria-selected={i === pick} onClick={() => setPick(i)}
        className={`shrink-0 rounded-full px-3 py-1 text-sm ${i === pick ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}>v{x.version}</button>)}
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
      <div className="mt-8 flex gap-2">
        <button disabled={pick >= UPDATES.length - 1} onClick={() => setPick(pick + 1)} className="rounded-md border px-3 py-2 text-sm disabled:opacity-40">← Older</button>
        <button disabled={pick === 0} onClick={() => setPick(pick - 1)} className="rounded-md border px-3 py-2 text-sm disabled:opacity-40">Newer →</button>
      </div>
    </section>
  </main>;
}
