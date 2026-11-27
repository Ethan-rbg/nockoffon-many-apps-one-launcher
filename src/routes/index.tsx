import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
const findAi = (id: string) => AIS.find((a) => a.id === id) ?? AIS[0];
import { useServerFn } from "@tanstack/react-start";
import { Plus, X, Send } from "lucide-react";
import { sendChat } from "@/lib/chat.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Mix — ChatGPT, Gemini, Alexa & Base1 in tabs" },
      { name: "description", content: "Open ChatGPT, Gemini, Alexa and Base1 side by side in browser-style tabs." },
      { property: "og:title", content: "AI Mix — all your AIs in tabs" },
      { property: "og:description", content: "Open ChatGPT, Gemini, Alexa and Base1 in browser-style tabs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const AIS = [
  { id: "chatgpt", name: "ChatGPT", dot: "bg-ai-chatgpt", hello: "Hi! I'm ChatGPT. What can I help with?" },
  { id: "gemini", name: "Gemini", dot: "bg-ai-gemini", hello: "Hello, I'm Gemini. Ask me anything." },
  { id: "alexa", name: "Alexa", dot: "bg-ai-alexa", hello: "Hi there, Alexa here. What would you like?" },
  { id: "base1", name: "Base1", dot: "bg-ai-base1", hello: "I'm Base1. Tell me the app you want to build." },
] as const;
type AiId = (typeof AIS)[number]["id"];
type Msg = { role: "user" | "assistant"; content: string };
type Tab = { key: number; ai: AiId; messages: Msg[] };

function Index() {
  const [tabs, setTabs] = useState<Tab[]>([{ key: 0, ai: "chatgpt", messages: [] }]);
  const [active, setActive] = useState(0);
  const [picker, setPicker] = useState(false);
  const nextKey = useRef(1);
  const tab = tabs.find((t) => t.key === active);

  const open = (ai: AiId) => {
    const key = nextKey.current++;
    setTabs((t) => [...t, { key, ai, messages: [] }]);
    setActive(key);
    setPicker(false);
  };
  const close = (key: number) => {
    const rest = tabs.filter((x) => x.key !== key);
    setTabs(rest);
    if (key === active) setActive(rest[rest.length - 1]?.key ?? -1);
  };
  const update = (key: number, messages: Msg[]) =>
    setTabs((t) => t.map((x) => (x.key === key ? { ...x, messages } : x)));

  return (
    <div className="flex h-screen flex-col bg-background font-sans text-foreground">
      <div className="flex items-end gap-1 bg-chrome px-2 pt-2">
        <span className="mb-2 mr-3 px-2 font-display text-lg font-bold tracking-tight">AI<span className="text-primary">mix</span></span>
        {tabs.map((t) => {
          const ai = findAi(t.ai);
          const on = t.key === active;
          return (
            <div key={t.key} onClick={() => setActive(t.key)}
              className={`group flex w-44 cursor-pointer items-center gap-2 rounded-t-lg px-3 py-2 text-sm ${on ? "bg-background" : "text-muted-foreground hover:bg-background/50"}`}>
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${ai.dot}`} />
              <span className="flex-1 truncate">{ai.name}</span>
              <button aria-label={`Close ${ai.name}`} onClick={(e) => { e.stopPropagation(); close(t.key); }}
                className="rounded p-0.5 opacity-60 hover:bg-muted hover:opacity-100"><X size={14} /></button>
            </div>
          );
        })}
        <div className="relative mb-1">
          <button aria-label="New tab" onClick={() => setPicker((p) => !p)} className="rounded-full p-1.5 hover:bg-background/60"><Plus size={16} /></button>
          {picker && (
            <div className="absolute left-0 top-9 z-10 w-48 rounded-lg border bg-popover p-1 shadow-lg">
              {AIS.map((a) => (
                <button key={a.id} onClick={() => open(a.id)} className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm hover:bg-accent">
                  <span className={`h-2.5 w-2.5 rounded-full ${a.dot}`} />{a.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {tab ? <ChatPane key={tab.key} tab={tab} onChange={(m) => update(tab.key, m)} /> : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <p className="text-muted-foreground">No tabs open. Pick an AI:</p>
          <div className="flex gap-2">{AIS.map((a) => (
            <button key={a.id} onClick={() => open(a.id)} className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm hover:bg-accent">
              <span className={`h-2.5 w-2.5 rounded-full ${a.dot}`} />{a.name}</button>))}</div>
        </div>
      )}
    </div>
  );
}

function ChatPane({ tab, onChange }: { tab: Tab; onChange: (m: Msg[]) => void }) {
  const ai = findAi(tab.ai);
  const chat = useServerFn(sendChat);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [tab.messages, busy]);

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    const msgs: Msg[] = [...tab.messages, { role: "user", content: text }];
    onChange(msgs); setInput(""); setBusy(true); setErr(null);
    try {
      const r = await chat({ data: { ai: tab.ai, messages: msgs } });
      if (r.error) setErr(r.error); else onChange([...msgs, { role: "assistant", content: r.reply }]);
    } catch { setErr("Couldn't reach the AI. Try again."); }
    setBusy(false);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8">
          <div className="flex items-center gap-3">
            <span className={`h-9 w-9 rounded-full ${ai.dot}`} />
            <div><div className="font-display text-xl font-semibold">{ai.name}</div><div className="text-sm text-muted-foreground">{ai.hello}</div></div>
          </div>
          {tab.messages.map((m, i) => (
            <div key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 ${m.role === "user" ? "self-end bg-primary text-primary-foreground" : "self-start bg-muted"}`}>{m.content}</div>
          ))}
          {busy && <div className="self-start rounded-2xl bg-muted px-4 py-2.5 text-muted-foreground">{ai.name} is thinking…</div>}
          {err && <div className="self-start text-sm text-destructive">{err}</div>}
          <div ref={end} />
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mx-auto mb-6 flex w-full max-w-3xl gap-2 px-4">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Message ${ai.name}…`}
          className="flex-1 rounded-full border bg-card px-5 py-3 outline-none focus:ring-2 focus:ring-ring" />
        <button disabled={busy || !input.trim()} aria-label="Send" className="rounded-full bg-primary p-3 text-primary-foreground disabled:opacity-40"><Send size={18} /></button>
      </form>
    </div>
  );
}
