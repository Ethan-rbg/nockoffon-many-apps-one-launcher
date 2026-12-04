import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import React, { useState, useRef, useEffect } from "react";
const findAi = (id: string) => AIS.find((a) => a.id === id) ?? AIS[0];
import { useServerFn } from "@tanstack/react-start";
import { Archive, Plus, X, Send, Paperclip, FileText, Copy, Check, Maximize2, Minimize2, RefreshCw, Moon, Sun, LayoutGrid } from "lucide-react";
import { toast } from "sonner";
import { sendChat } from "@/lib/chat.functions";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { AccountMenu } from "@/components/account-menu";
import { useAuthState } from "@/lib/auth-session";
import { supabase } from "@/integrations/supabase/client";
import { buildPreview, PREVIEWABLE, latestPreview, isPublishRequest, type Block } from "@/lib/preview";
import { withoutLastAnswer } from "@/lib/chat-history";
import { useTheme, requestTheme } from "@/lib/theme";
import { parseAppCommand, COMMAND_HELP, extractActions, type AppCommand } from "@/lib/app-commands";
import { PublishPreview } from "@/components/publish-preview";
import type { Json } from "@/integrations/supabase/types";
import { AiTab } from "@/components/ai-tab";
import { Button } from "@/components/ui/button";
import { tabsToKeep } from "@/lib/tab-actions";
import { readZipAttachment, MAX_ZIP_BYTES } from "@/lib/zip-attachment";
import { consumeChatStream } from "@/lib/chat-stream";
import { versionFeatures, isAppVersion, LATEST_VERSION, commandAvailable, type VersionFeatures } from "@/lib/app-version";
import { useAppVersion } from "@/lib/use-app-version";
import { EarlyVersion } from "@/components/early-version";
import { DownloadCode } from "@/components/download-code";
import { archiveChat, getArchive } from "@/lib/archives.functions";
import { conversationSchema, type messageSchema } from "@/lib/archive-schema";
import type { z } from "zod";
import { readChatBackup, saveChatBackup } from "@/lib/chat-backup";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Mix — AI chats and app builders in tabs" },
      { name: "description", content: "Chat with AI assistants and build publishable browser apps with Bubble, Base44 and Lovable-inspired builders." },
      { property: "og:title", content: "AI Mix — all your AIs in tabs" },
      { property: "og:description", content: "Chat with AI assistants and build publishable browser apps with Bubble, Base44 and Lovable-inspired builders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { v?: string; restore?: string } => ({
    ...(isAppVersion(search["v"]) ? { v: search["v"] } : {}),
    ...(typeof search["restore"] === "string" && /^[0-9a-f-]{36}$/i.test(search["restore"]) ? { restore: search["restore"] } : {}),
  }),
  component: Index,
});

const AIS = [
  { id: "chatgpt", name: "ChatGPT", dot: "bg-ai-chatgpt", hello: "Hi! I'm ChatGPT. What can I help with?" },
  { id: "gemini", name: "Gemini", dot: "bg-ai-gemini", hello: "Hello, I'm Gemini. Ask me anything." },
  { id: "alexa", name: "Alexa", dot: "bg-ai-alexa", hello: "Hi there, Alexa here. What would you like?" },
  { id: "base1", name: "Base44", dot: "bg-ai-base1", hello: "Tell me the app you want to build." },
  { id: "copilot", name: "Copilot", dot: "bg-ai-copilot", hello: "Hi, I'm Copilot, your AI companion from Microsoft. How can I help?" },
  { id: "lovable", name: "Lovable AI", dot: "bg-ai-lovable", hello: "Hey! I'm Lovable. Describe the app or website you want and I'll build it." },
  { id: "bubble", name: "Bubble AI", dot: "bg-ai-bubble", hello: "Hi, I'm Bubble AI. Let's design your no-code app together." },
] as const;
type AiId = (typeof AIS)[number]["id"];
type Msg = z.infer<typeof messageSchema>;
type Attach = { name: string; kind: "image" | "text"; data: string; notice?: string };
const readAs = (f: File, how: "url" | "text") => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; how === "url" ? r.readAsDataURL(f) : r.readAsText(f); });
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };


function CodeBlock({ lang, code, preview, features }: { lang: string; code: string; preview: string | null; features: VersionFeatures }) {
  const [copied, setCopied] = useState(false);
  const web = !!preview && (PREVIEWABLE.test(lang) || /^\s*</.test(code));
  const [show, setShow] = useState(web);
  const [full, setFull] = useState(false);
  const doc = preview ?? "";
  return (
    <div className="my-2 overflow-hidden rounded-lg border bg-code text-code-foreground">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/20 px-3 py-1.5 text-xs opacity-80">
        <span className="font-mono">{lang || "code"}</span>
        <span className="flex flex-wrap items-center gap-2">
        {web && (
          <span className="flex rounded-md bg-background/10 p-0.5">
            {(["Preview", "Code"] as const).map((l) => (
              <button key={l} type="button" onClick={() => setShow(l === "Preview")}
                className={`rounded px-2.5 py-1 font-medium ${show === (l === "Preview") ? "bg-primary text-primary-foreground opacity-100" : "hover:opacity-100"}`}>{l}</button>
            ))}
          </span>
        )}
        {web && features.publishing && <PublishPreview html={doc} />}
        {web && features.latest && <DownloadCode html={doc} />}
        {web && show && <button type="button" onClick={() => setFull(true)} className="flex items-center gap-1 hover:opacity-100"><Maximize2 size={12} /> Full screen</button>}
        <button type="button" onClick={() => { navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="flex items-center gap-1 hover:opacity-100">
          {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
        </button>
        </span>
      </div>
      {show && full && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
          <div className="flex items-center justify-between px-3 py-2 text-sm text-white">
            <span>Preview</span>
            <button type="button" onClick={() => setFull(false)} className="flex items-center gap-1 rounded px-2 py-1 hover:bg-white/10"><Minimize2 size={14} /> Exit full screen</button>
          </div>
          <iframe title="Full screen preview" sandbox="allow-scripts" srcDoc={doc} className="w-full flex-1 bg-white" />
        </div>
      )}
      {show ? <iframe title="Code preview" sandbox="allow-scripts" srcDoc={doc} className="h-[34rem] w-full bg-white" />
        : <pre className="overflow-x-auto p-3 text-sm leading-relaxed"><code className="font-mono">{code}</code></pre>}
    </div>
  );
}

function RichText({ text, features }: { text: string; features: VersionFeatures }) {
  if (!features.code) return <>{text}</>;
  const parts = text.split(/```([\w+-]*)\n?([\s\S]*?)(?:```|$)/g);
  const out: React.ReactNode[] = [];
  const blocks: Block[] = [];
  for (let i = 1; i + 1 < parts.length; i += 3) blocks.push({ lang: parts[i] ?? "", code: (parts[i + 1] ?? "").replace(/\n$/, "") });
  const preview = features.previews ? buildPreview(blocks) : null;
  const firstWeb = blocks.findIndex((b) => PREVIEWABLE.test(b.lang) || /^\s*</.test(b.code));
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) out.push(<Inline key={`t${i}`} text={parts[i] ?? ""} />);
    if (i + 2 < parts.length) out.push(<CodeBlock features={features} key={`c${i}`} lang={parts[i + 1] ?? ""} code={(parts[i + 2] ?? "").replace(/\n$/, "")} preview={(i - 0) / 3 === firstWeb ? preview : null} />);
  }
  return <>{out}</>;
}

function InlineCode({ text }: { text: string }) {
  return <>{text.split(/`([^`\n]+)`/g).map((p, i) => i % 2 ? <code key={i} className="rounded bg-background/70 px-1 py-0.5 font-mono text-[0.9em]">{p}</code> : p)}</>;
}

function Inline({ text }: { text: string }) {
  const re = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s)]+)/g;
  const out: React.ReactNode[] = [];
  let last = 0, i = 0;
  for (const m of text.matchAll(re)) {
    out.push(text.slice(last, m.index));
    const url = m[2] ?? m[3]!;
    out.push(<a key={i++} href={url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-2">{m[1] ?? host(url)}</a>);
    last = m.index! + m[0].length;
  }
  out.push(text.slice(last));
  return <>{out.map((n, k) => typeof n === "string" ? <InlineCode key={`s${k}`} text={n} /> : n)}</>;
}
type Tab = { key: number; ai: AiId; messages: Msg[] };

/** Header corner that follows the session: sign in, then your account. */
function AuthSlot() {
  const { user, ready } = useAuthState();
  if (user) return <AccountMenu />;
  if (!ready) return <div className="h-8 w-40 rounded-md bg-background/40" aria-hidden="true" />;
  return <GoogleSignInButton size="sm" />;
}

/** Light/dark switch for the whole app. */
function ThemeToggle({ theme, toggle }: { theme: string; toggle: () => void }) {
  return (
    <button type="button" onClick={toggle} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Light mode" : "Dark mode"} className="rounded-full p-2 text-muted-foreground hover:bg-background/60 hover:text-foreground">
      {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

// Kept only for this visit; historical chats never replace the latest account save.
const workspaces = new Map<string, { tabs: Tab[]; active: number }>();
function Index() {
  const { v } = Route.useSearch();
  const { version, ready } = useAppVersion(v);
  const { user } = useAuthState();
  if (!ready) return <div role="status" className="grid h-screen place-content-center bg-background text-muted-foreground">Opening AI Mix…</div>;
  if (versionFeatures(version).earlyCrash) return <EarlyVersion />;
  return <Workspace key={`${version}:${user?.id ?? "guest"}`} features={versionFeatures(version)} />;
}
function Workspace({ features }: { features: VersionFeatures }) {
  const { user } = useAuthState();
  const { theme, toggle } = useTheme(features.theme);
  const workspaceKey = `${user?.id ?? "guest"}:${features.version}`;
  const cached = workspaces.get(workspaceKey);
  const [tabs, setTabs] = useState<Tab[]>(cached?.tabs ?? [{ key: 0, ai: "chatgpt", messages: [] }]);
  const [active, setActive] = useState(cached?.active ?? 0);
  const [picker, setPicker] = useState(false);
  const [vertical, setVertical] = useState(false);
  const [insertAfter, setInsertAfter] = useState<number | null>(null);
  useEffect(() => {
    try { setVertical(features.tabMenus && localStorage.getItem("ai-mix-tab-layout") === "vertical"); } catch { /* Storage is optional. */ }
  }, []);
  const toggleLayout = () => {
    const next = !vertical;
    setVertical(next);
    try { localStorage.setItem("ai-mix-tab-layout", next ? "vertical" : "horizontal"); } catch { /* Storage is optional. */ }
  };
  const nextKey = useRef(Math.max(0, ...(cached?.tabs ?? []).map((t) => t.key)) + 1);
  const navigate = useNavigate();
  const tab = tabs.find((t) => t.key === active);
  const loadedFor = useRef<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const saveArchive = useServerFn(archiveChat);
  const fetchArchive = useServerFn(getArchive);
  const { restore } = Route.useSearch();
  const restored = useRef<string | null>(null);

  const availableAis = AIS.filter((a) => features.ais.includes(a.id));
  const displayAi = (id: string) => {
    const ai = findAi(id);
    return id === "base1" && !features.publishing ? { ...ai, name: "Base1" } : ai;
  };
  useEffect(() => {
    if (!loaded) return;
    workspaces.set(workspaceKey, { tabs, active });
    if (features.latest) saveChatBackup(workspaceKey, tabs, active);
  }, [workspaceKey, tabs, active, loaded]);

  // Historical saves are device-local and isolated from current account chats.
  useEffect(() => {
    const backup = features.latest ? readChatBackup(workspaceKey) : null;
    const apply = (saved: { tabs: Tab[]; active: number }) => {
      setTabs(saved.tabs);
      setActive(saved.tabs.some((t) => t.key === saved.active) ? saved.active : saved.tabs[0]?.key ?? -1);
      nextKey.current = Math.max(0, ...saved.tabs.map((t) => t.key)) + 1;
    };
    if (backup) apply(backup);
    if (!user || !features.accounts) { loadedFor.current = null; setLoaded(true); return; }
    if (!features.latest) {
      try {
        const raw = localStorage.getItem(`ai-mix-history:${workspaceKey}`);
        const saved = raw ? JSON.parse(raw) as { tabs?: Tab[]; active?: number } : null;
        const allowed = saved?.tabs?.filter((t) => features.ais.includes(t.ai));
        if (allowed?.length) {
          setTabs(allowed);
          setActive(allowed.some((t) => t.key === saved?.active) ? saved?.active ?? allowed[0]?.key ?? 0 : allowed[0]?.key ?? 0);
          nextKey.current = Math.max(...allowed.map((t) => t.key)) + 1;
        }
      } catch { /* Optional isolated storage. */ }
      loadedFor.current = user.id;
      setLoaded(true);
      return;
    }
    let cancelled = false;
    void supabase.from("chat_state").select("tabs, active, updated_at").eq("user_id", user.id).maybeSingle().then(({ data, error }) => {
      if (cancelled) return;
      if (error) console.error("Couldn't load saved chats", error);
      const saved = (data?.tabs ?? []) as unknown as Tab[];
      if (Array.isArray(saved) && saved.length && (!backup || new Date(data?.updated_at ?? 0).getTime() > backup.updatedAt)) {
        setTabs(saved);
        setActive(saved.some((t) => t.key === data?.active) ? data?.active ?? 0 : saved[0]?.key ?? 0);
        nextKey.current = Math.max(...saved.map((t) => t.key)) + 1;
      }
      loadedFor.current = user.id;
      setLoaded(true);
    });
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    if (!restore || !loaded || !user || !features.latest || restored.current === restore) return;
    restored.current = restore;
    void fetchArchive({ data: { id: restore } }).then((row) => {
      if (row.kind !== "chat") throw new Error("Not a chat archive");
      const saved = conversationSchema.parse(row.payload);
      const key = nextKey.current++;
      setTabs((current) => [...current, { key, ai: saved.ai, messages: saved.messages }]);
      setActive(key);
      toast.success("Chat restored");
      void navigate({ to: "/", search: { v: LATEST_VERSION }, replace: true });
    }).catch(() => toast.error("Couldn't restore this chat. Your archive is still saved."));
  }, [restore, loaded, user]);

  const archiveTab = async (source: Tab) => {
    if (!user) { toast.error("Sign in to archive your chats."); return; }
    try {
      await saveArchive({ data: { ai: source.ai, messages: source.messages, title: (source.messages.find((m) => m.role === "user")?.content || `${displayAi(source.ai).name} chat`).slice(0, 120) } });
      setTabs((current) => current.filter((t) => t.key !== source.key));
      if (active === source.key) setActive(tabs.find((t) => t.key !== source.key)?.key ?? -1);
      toast.success("Chat archived");
    } catch { toast.error("Couldn't archive this chat. Nothing was removed."); }
  };

  // Save tabs (debounced) while signed in.
  useEffect(() => {
    if (!loaded || !user || !features.accounts || loadedFor.current !== user.id) return;
    if (!features.latest) {
      try { localStorage.setItem(`ai-mix-history:${workspaceKey}`, JSON.stringify({ tabs, active })); } catch { /* Storage is optional. */ }
      return;
    }
    const id = setTimeout(() => {
      void supabase.from("chat_state").upsert({ user_id: user.id, tabs: tabs as unknown as NonNullable<Json>, active, updated_at: new Date().toISOString() })
        .then(({ error }) => { if (error) console.error("Couldn't save chats", error); });
    }, 800);
    return () => clearTimeout(id);
  }, [tabs, active, user, loaded]);

  // Browser-style keys: Alt+N new tab, Alt+W close tab, Alt+1-9 jump to a tab.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!features.shortcuts) return;
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (/^[1-9]$/.test(e.key)) {
        const next = tabs[Number(e.key) - 1];
        if (next) { e.preventDefault(); setActive(next.key); }
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "n") { e.preventDefault(); setInsertAfter(null); setPicker((p) => !p); }
      else if (key === "w") { e.preventDefault(); close(active); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tabs, active]);

  const open = (ai: AiId) => {
    if (!features.ais.includes(ai)) return;
    const key = nextKey.current++;
    setTabs((t) => {
      const index = insertAfter === null ? -1 : t.findIndex((x) => x.key === insertAfter);
      const position = index < 0 ? t.length : index + 1;
      return [...t.slice(0, position), { key, ai, messages: [] }, ...t.slice(position)];
    });
    setActive(key);
    setPicker(false);
    setInsertAfter(null);
  };
  const close = (key: number) => {
    const rest = tabs.filter((x) => x.key !== key);
    setTabs(rest);
    if (key === active) setActive(rest[rest.length - 1]?.key ?? -1);
  };
  const update = (key: number, messages: Msg[]) =>
    setTabs((t) => t.map((x) => (x.key === key ? { ...x, messages } : x)));

  const closeMany = (key: number, mode: "others" | "right") => {
    const rest = tabsToKeep(tabs, key, mode);
    setTabs(rest);
    if (!rest.some((t) => t.key === active)) setActive(key);
  };
  const duplicate = (source: Tab) => {
    const key = nextKey.current++;
    setTabs((current) => {
      const index = current.findIndex((t) => t.key === source.key);
      if (index < 0) return current;
      return [...current.slice(0, index + 1), { ...source, key, messages: structuredClone(source.messages) }, ...current.slice(index + 1)];
    });
    setActive(key);
  };
  /** Carry out a chat command; returns the reply shown in the chat. */
  const runCommand = (cmd: AppCommand): string => {
    if (!commandAvailable(cmd, features)) return "That action is not available in this version.";
    const name = (id: string) => AIS.find((a) => a.id === id)?.name ?? id;
    const current = tabs.find((t) => t.key === active);
    switch (cmd.type) {
      case "open": setInsertAfter(null); open(cmd.ai as AiId); return `Opened a new ${name(cmd.ai)} tab.`;
      case "switch": {
        const found = tabs.find((t) => t.ai === cmd.ai);
        if (found) { setActive(found.key); return `Switched to ${name(cmd.ai)}.`; }
        open(cmd.ai as AiId); return `No ${name(cmd.ai)} tab was open, so I opened one.`;
      }
      case "close":
        if (!current) return "No tab to close.";
        if (cmd.which === "this") { close(current.key); return "Closed the tab."; }
        closeMany(current.key, cmd.which); return cmd.which === "others" ? "Closed the other tabs." : "Closed the tabs to the right.";
      case "duplicate": if (current) duplicate(current); return "Duplicated this tab.";
      case "theme": requestTheme(cmd.theme); return cmd.theme === "toggle" ? "Switched the theme." : `Switched to ${cmd.theme} mode.`;
      case "layout": if (vertical !== cmd.vertical) toggleLayout(); return `Tabs are now ${cmd.vertical ? "vertical" : "horizontal"}.`;
      case "apps": void navigate({ to: "/apps" }); return "Opening My Apps…";
      default: return COMMAND_HELP;
    }
  };
  const tabList = <div role="tablist" aria-label="AI chats" aria-orientation={vertical ? "vertical" : "horizontal"}
    className={vertical ? "flex min-h-0 flex-col gap-1 overflow-y-auto p-2" : "order-last flex w-full min-w-0 items-end gap-1 overflow-x-auto sm:order-none sm:w-auto [scrollbar-width:none]"}>
    {tabs.map((t, index) => {
      const ai = displayAi(t.ai);
      return <AiTab menus={features.tabMenus} key={t.key} name={ai.name} dot={ai.dot} active={t.key === active} vertical={vertical}
        {...(features.latest ? { onArchive: () => { void archiveTab(t); } } : {})}
        canCloseOthers={tabs.length > 1} canCloseRight={index < tabs.length - 1}
        onSelect={() => setActive(t.key)} onClose={() => close(t.key)} onToggleLayout={toggleLayout}
        onNew={() => { setInsertAfter(t.key); setPicker(true); }} onDuplicate={() => duplicate(t)}
        onCloseOthers={() => closeMany(t.key, "others")} onCloseRight={() => closeMany(t.key, "right")} />;
    })}
  </div>;

  if (!loaded) return <div role="status" className="grid h-dvh place-content-center bg-background text-muted-foreground">Restoring your chats…</div>;

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-background font-sans text-foreground">
      <div className="flex shrink-0 flex-wrap items-end gap-1 bg-chrome px-2 pt-2 sm:flex-nowrap">
        <span className="mb-2 mr-1 shrink-0 px-2 font-display text-lg font-bold sm:mr-3">AI<span className="text-primary">mix</span></span>
        {!vertical && tabList}
        <div className="relative mb-1 shrink-0">
          <Button variant="ghost" size="icon" aria-label="New tab" title="New tab (Alt+N)" onClick={() => { setInsertAfter(null); setPicker((p) => !p); }} className="h-8 w-8 rounded-full"><Plus size={16} /></Button>
          {picker && (
            <div className="absolute left-0 top-9 z-10 w-48 rounded-lg border bg-popover p-1 shadow-lg">
              {availableAis.map((a) => (
                <Button variant="ghost" key={a.id} onClick={() => open(a.id)} className="flex w-full justify-start gap-2 rounded px-3 py-2 text-left text-sm">
                  <span className={`h-2.5 w-2.5 rounded-full ${a.dot}`} />{displayAi(a.id).name}
                </Button>
              ))}
            </div>
          )}
        </div>
        <div className="ml-auto mb-1 flex shrink-0 items-center gap-1 pl-2 pr-1">
          <Link to="/updates" search={{ v: features.version }} title="Updates" className="rounded-full px-2 py-1 text-xs text-muted-foreground hover:bg-background/60 hover:text-foreground">Updates</Link>
          {features.myApps && <Link to="/apps" aria-label="My published apps" title="My apps" className="rounded-full p-2 text-muted-foreground hover:bg-background/60 hover:text-foreground"><LayoutGrid size={16} /></Link>}
          {features.latest && <Button asChild variant="ghost" size="icon" className="h-8 w-8"><Link to="/archive" aria-label="Chat and project archive" title="Archive"><Archive size={16} /></Link></Button>}
          {features.theme && <ThemeToggle theme={theme} toggle={toggle} />}
          {features.accounts && <AuthSlot />}
        </div>
      </div>
      {!features.latest && <div className="flex shrink-0 flex-wrap items-center gap-2 border-b bg-muted px-4 py-2 text-xs">
        <span className="font-semibold">AI Mix v{features.version}</span>
        <span className="text-muted-foreground">{features.internet ? "Internet access" : "No web search"}</span>
        <Button asChild variant="outline" size="sm" className="ml-auto h-7 text-xs"><Link to="/" search={{ v: LATEST_VERSION }}>Return to latest</Link></Button>
      </div>}
      <div className="flex min-h-0 min-w-0 flex-1">
      {vertical && <aside aria-label="Vertical tabs" className="flex w-36 shrink-0 flex-col border-r bg-chrome sm:w-52">{tabList}</aside>}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {tab ? <ChatPane features={features} key={tab.key} tab={tab} onChange={(m) => update(tab.key, m)} onCommand={runCommand} /> : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <p className="text-muted-foreground">No tabs open. Pick an AI:</p>
          <div className="flex flex-wrap justify-center gap-2">{availableAis.map((a) => (
            <button key={a.id} onClick={() => open(a.id)} className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm hover:bg-accent">
              <span className={`h-2.5 w-2.5 rounded-full ${a.dot}`} />{displayAi(a.id).name}</button>))}</div>
        </div>
      )}
      </div>
      </div>
    </div>
  );
}

function ChatPane({ tab, onChange, onCommand, features }: { features: VersionFeatures; tab: Tab; onChange: (m: Msg[]) => void; onCommand: (c: AppCommand) => string }) {
  const [fullDoc, setFullDoc] = useState<string | null>(null);
  const persona = findAi(tab.ai);
  const ai = tab.ai === "base1" && !features.publishing ? { ...persona, name: "Base1" } : persona;
  const chat = useServerFn(sendChat);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [partial, setPartial] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [files, setFiles] = useState<Attach[]>([]);
  const [readingFiles, setReadingFiles] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const generatedPreview = features.previews ? latestPreview(tab.messages) : null;
  const fileInput = useRef<HTMLInputElement>(null);
  const addFiles = async (list: FileList | null) => {
    if (!list) return;
    setErr(null);
    setReadingFiles(true);
    const next: Attach[] = [];
    try {
    for (const f of Array.from(list)) {
      try {
      if (/\.zip$/i.test(f.name)) {
        if (!features.zip) { setErr("ZIP attachments arrived in v1.10."); continue; }
        if (f.size > MAX_ZIP_BYTES) { setErr(`${f.name} is too big (ZIP max 20 MB).`); continue; }
        const result = await readZipAttachment(new Uint8Array(await f.arrayBuffer()));
        next.push({ name: f.name, kind: "text", data: result.text, notice: result.notice });
      } else
      if (f.type.startsWith("image/")) {
        if (f.size > 4_000_000) { setErr(`${f.name} is too big (max 4 MB).`); continue; }
        next.push({ name: f.name, kind: "image", data: await readAs(f, "url") });
      } else if (f.size <= 500_000 && (f.type.startsWith("text/") || /\.(txt|md|csv|json|html?|css|js|ts|tsx|py|xml|ya?ml|log)$/i.test(f.name))) {
        next.push({ name: f.name, kind: "text", data: await readAs(f, "text") });
      } else setErr(`${f.name} isn't supported. Attach ZIP, image, or text files.`);
      } catch (error) { setErr(`${f.name}: ${error instanceof Error ? error.message : "Couldn't read this file."}`); }
    }
    setFiles((cur) => [...cur, ...next].slice(0, 6));
    } finally { setReadingFiles(false); }
  };
  const end = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: partial ? "auto" : "smooth" }); }, [tab.messages, busy, partial]);

  /** Ask the AI with the conversation up to the newest question. */
  const run = async (msgs: Msg[]) => {
    onChange(msgs); setBusy(true); setErr(null); setPartial("");
    const wire = msgs.map((m) => ({ role: m.role, content: m.content + ((m as Msg & { docs?: string }).docs ?? ""), images: m.images ?? [] }));
    let draft = "";
    let finished = false;
    let failed = false;
    try {
      const stream = await chat({ data: { ai: tab.ai, version: features.version, messages: wire } });
      await consumeChatStream(stream, (event) => {
        if (event.type === "delta") { draft += event.text; if (features.liveReplies) setPartial(extractActions(draft).text); }
        else if (event.type === "done") {
          finished = true;
          const parsed = extractActions(event.reply);
          const text = parsed.text;
          const actions = parsed.actions.filter((action) => commandAvailable(action, features));
          const next: Msg[] = [...msgs, { role: "assistant", content: text || "Done.", sources: event.sources }];
          setPartial("");
          if (actions.some((a) => a.type === "clear")) onChange([]); else onChange(next);
          for (const a of actions) {
            if (a.type === "fullscreen") { const doc = latestPreview(next); if (doc) setFullDoc(doc); }
            else if (a.type !== "clear" && a.type !== "regenerate" && a.type !== "help") onCommand(a);
          }
        } else { failed = true; setErr(event.message); }
      });
      if (!finished && !failed) setErr("The reply stopped. Your conversation is saved—try again.");
    } catch { setErr("Couldn't finish the reply. Try again."); }
    finally {
      if (!finished && draft) onChange([...msgs, { role: "assistant", content: extractActions(draft).text, interrupted: true }]);
      setPartial(""); setBusy(false);
    }
  };

  const send = async () => {
    const text = input.trim();
    if ((!text && !files.length) || busy || readingFiles) return;
    if (features.publishing && !files.length && isPublishRequest(text) && generatedPreview) {
      setPublishOpen(true); setInput(""); setErr(null); return;
    }
    const cmd = !features.commands || files.length ? null : parseAppCommand(text);
    if (cmd) {
      setInput(""); setErr(null);
      const said: Msg = { role: "user", content: text };
      if (cmd.type === "regenerate") { void regenerate(); return; }
      if (cmd.type === "clear") { onChange([]); return; }
      let reply: string;
      if (cmd.type === "fullscreen") {
        if (generatedPreview) { setFullDoc(generatedPreview); reply = "Opened the latest app full screen."; }
        else reply = "There's no app preview in this chat yet. Ask me to build one first.";
      } else reply = onCommand(cmd);
      // Tab-changing commands unmount this chat, so only record the exchange when it stays.
      if (!["open", "switch", "close", "apps"].includes(cmd.type)) onChange([...tab.messages, said, { role: "assistant", content: reply }]);
      return;
    }
    const images = files.filter((f) => f.kind === "image").map((f) => f.data);
    const docs = files.filter((f) => f.kind === "text").map((f) => `\n\n--- File: ${f.name} ---\n${f.data.slice(0, 50000)}`).join("");
    const msgs: Msg[] = [...tab.messages, { role: "user", content: text, images, files: files.map((f) => f.name)}];
    (msgs[msgs.length - 1] as Msg & { docs?: string }).docs = docs;
    setInput(""); setFiles([]);
    await run(msgs);
  };

  /** Drop the newest answer and re-ask the same question. */
  const regenerate = async () => {
    if (busy || !features.regenerate) return;
    const again = withoutLastAnswer(tab.messages);
    if (again) await run(again);
  };

  // "/" jumps to the message box; Alt+R re-asks the newest answer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!features.shortcuts) return;
      const from = e.target as HTMLElement | null;
      const typing = !!from && (from.tagName === "INPUT" || from.tagName === "TEXTAREA" || from.isContentEditable);
      if (e.key === "/" && !typing) { e.preventDefault(); inputRef.current?.focus(); return; }
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "r") { e.preventDefault(); void regenerate(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab.messages, busy]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {fullDoc && <div className="fixed inset-0 z-50 flex flex-col bg-black">
        <div className="flex justify-end p-2 text-white"><button type="button" onClick={() => setFullDoc(null)} className="flex items-center gap-1 rounded px-2 py-1 hover:bg-white/10"><Minimize2 size={14} /> Exit full screen</button></div>
        <iframe title="Full screen app" sandbox="allow-scripts" srcDoc={fullDoc} className="w-full flex-1 bg-white" />
      </div>}
      {features.publishing && generatedPreview && <div className={`flex shrink-0 flex-wrap items-center justify-end gap-2 border-b px-4 py-2 ${features.latest || ["chatgpt", "bubble", "base1", "lovable"].includes(tab.ai) ? "" : "hidden"}`}>
        {features.latest && <DownloadCode html={generatedPreview} />}
        <PublishPreview key={generatedPreview} html={generatedPreview} open={publishOpen} onOpenChange={setPublishOpen} hideTrigger={!["chatgpt", "bubble", "base1", "lovable"].includes(tab.ai)} />
      </div>}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8">
          <div className="flex items-center gap-3">
            <span className={`h-9 w-9 rounded-full ${ai.dot}`} />
            <div><div className="font-display text-xl font-semibold">{ai.name}</div><div className="text-sm text-muted-foreground">{ai.hello}</div></div>
          </div>
          {tab.messages.map((m, i) => (
            <div key={i} className={`max-w-[85%] min-w-0 whitespace-pre-wrap rounded-2xl px-4 py-2.5 ${m.role === "user" ? "self-end bg-primary text-primary-foreground" : "self-start bg-muted"}`}>
              {m.images?.map((src, j) => <img key={j} src={src} alt="Attached" className="mb-2 max-h-48 rounded-lg" />)}
              {m.files?.length ? (
                <div className="mb-1 flex flex-wrap gap-1 text-xs opacity-80">{m.files.map((n) => <span key={n} className="flex items-center gap-1"><Paperclip size={12} />{n}</span>)}</div>
              ) : null}
              {m.interrupted ? <><span className="mb-1 block text-xs text-muted-foreground">Incomplete reply</span>{m.content}</> : m.role === "assistant" ? <RichText features={features} text={m.content} /> : m.content}
              {features.sources && m.sources && m.sources.length > 0 && (
                <div className="mt-3 border-t border-border pt-2">
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sources</div>
                  <ol className="flex flex-col gap-1 text-sm">
                    {m.sources.map((s, j) => (
                      <li key={s.url} className="flex gap-2">
                        <span className="text-muted-foreground">{j + 1}.</span>
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="truncate text-primary underline underline-offset-2" title={s.url}>
                          {s.title || host(s.url)} {!host(s.url).includes("vertexaisearch") && <span className="text-muted-foreground no-underline">· {host(s.url)}</span>}
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          ))}
          {features.regenerate && !busy && withoutLastAnswer(tab.messages) && (
            <div className="self-start">
              <button type="button" onClick={() => void regenerate()} title="Ask again (Alt+R)"
                className="flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground">
                <RefreshCw size={12} /> Regenerate
              </button>
            </div>
          )}
          {busy && partial && <div aria-live="off" className="max-w-[85%] min-w-0 self-start whitespace-pre-wrap break-words rounded-2xl bg-muted px-4 py-2.5">{partial}</div>}
          {busy && <div role="status" className="self-start rounded-2xl bg-muted px-4 py-2.5 text-muted-foreground">{partial ? `${ai.name} is writing…` : `${ai.name} is thinking…`}</div>}
          {err && <div className="self-start text-sm text-destructive">{err}</div>}
          {features.latest && !busy && (err || tab.messages.at(-1)?.role === "user" || tab.messages.at(-1)?.interrupted) && withoutLastAnswer(tab.messages) && <Button variant="outline" size="sm" className="self-start" onClick={() => { const again = withoutLastAnswer(tab.messages); if (again) void run(again); }}><RefreshCw size={14} /> Retry reply</Button>}
          <div ref={end} />
        </div>
      </div>
      {files.length > 0 && (
        <div className="mx-auto mb-2 flex w-full max-w-3xl flex-wrap gap-2 px-4">
          {files.map((f, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg border bg-card px-2 py-1 text-sm">
              {f.kind === "image" ? <img src={f.data} alt="" className="h-8 w-8 rounded object-cover" /> : <FileText size={16} />}
              <span className="min-w-0"><span className="block max-w-40 truncate" title={f.name}>{f.name}</span>{f.notice && <span className="block max-w-60 text-xs text-muted-foreground">{f.notice}</span>}</span>
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((c) => c.filter((_, j) => j !== i))}><X size={14} /></button>
            </div>
          ))}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mx-auto mb-6 flex w-full max-w-3xl gap-2 px-4">
        <input ref={fileInput} type="file" multiple accept={`image/*,${features.zip ? ".zip,application/zip," : ""}.txt,.md,.csv,.json,.html,.css,.js,.ts,.tsx,.py,.xml,.yaml,.yml,.log`} className="hidden" onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
        {features.attachments && <Button type="button" variant="outline" size="icon" disabled={readingFiles} aria-label={readingFiles ? "Reading files" : "Attach file"} title={readingFiles ? "Reading files…" : "Attach file"} onClick={() => fileInput.current?.click()} className="h-12 w-12 shrink-0 rounded-full bg-card"><Paperclip size={18} /></Button>}
        <input ref={inputRef} title="Press / to jump here" value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Message ${ai.name}…`}
          className="min-w-0 flex-1 rounded-full border bg-card px-5 py-3 outline-none focus:ring-2 focus:ring-ring" />
        <button disabled={busy || readingFiles || (!input.trim() && !files.length)} aria-label="Send" className="rounded-full bg-primary p-3 text-primary-foreground disabled:opacity-40"><Send size={18} /></button>
      </form>
    </div>
  );
}
