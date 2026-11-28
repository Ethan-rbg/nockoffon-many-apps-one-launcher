// Turns plain chat requests ("open gemini", "dark mode") into app actions.
// Browser-safe and pure so it can be tested; returns null for normal questions.
export type AppCommand =
  | { type: "open"; ai: string }
  | { type: "switch"; ai: string }
  | { type: "close"; which: "this" | "others" | "right" }
  | { type: "duplicate" }
  | { type: "theme"; theme: "light" | "dark" | "toggle" }
  | { type: "layout"; vertical: boolean }
  | { type: "apps" }
  | { type: "fullscreen" }
  | { type: "regenerate" }
  | { type: "clear" }
  | { type: "help" };

const AI_NAMES: [RegExp, string][] = [
  [/chat\s*gpt|gpt|openai/, "chatgpt"],
  [/gemini|google ai|bard/, "gemini"],
  [/alexa|amazon/, "alexa"],
  [/base\s*44|base\s*1|wix/, "base1"],
  [/copilot|microsoft/, "copilot"],
  [/lovable/, "lovable"],
  [/bubble/, "bubble"],
];
const aiIn = (t: string) => AI_NAMES.find(([re]) => re.test(t))?.[1] ?? null;

export function parseAppCommand(raw: string): AppCommand | null {
  const t = raw.trim().toLowerCase().replace(/[.!?]+$/, "").replace(/^(please|hey|can you|could you)\s+/, "").replace(/\s+please$/, "");
  if (!t || t.length > 60) return null;
  if (/^(help|commands|what can (you|i) (do|control))$/.test(t)) return { type: "help" };
  if (/^(dark( mode| theme)?|(turn on|switch to|use|go) dark( mode)?)$/.test(t)) return { type: "theme", theme: "dark" };
  if (/^(light( mode| theme)?|(turn on|switch to|use|go) light( mode)?)$/.test(t)) return { type: "theme", theme: "light" };
  if (/^(toggle|change|switch) (the )?(theme|mode)$/.test(t)) return { type: "theme", theme: "toggle" };
  if (/^(show |use |make |switch to )?(the )?(tabs )?vertical( tabs)?$/.test(t)) return { type: "layout", vertical: true };
  if (/^(show |use |make |switch to )?(the )?(tabs )?horizontal( tabs)?$/.test(t)) return { type: "layout", vertical: false };
  if (/^(open|show|go to|view) (my )?(published )?apps$/.test(t)) return { type: "apps" };
  if (/^(open |show |make )?(the )?(preview |app )?(in )?full ?screen( preview)?$/.test(t)) return { type: "fullscreen" };
  if (/^(regenerate|try again|ask again|redo)( (that|the answer|it))?$/.test(t)) return { type: "regenerate" };
  if (/^(clear|reset)( (the|this))? ?(chat|conversation)?$/.test(t)) return { type: "clear" };
  if (/^duplicate( (this|the))?( tab)?$/.test(t)) return { type: "duplicate" };
  if (/^close (all )?other tabs$/.test(t)) return { type: "close", which: "others" };
  if (/^close (the )?tabs to the right$/.test(t)) return { type: "close", which: "right" };
  if (/^close( (this|the|current))?( tab)?$/.test(t)) return { type: "close", which: "this" };
  const open = t.match(/^(open|new|add|start|launch)( a)?( new)?( tab)?( (with|for))? (.+?)( tab)?$/);
  if (open) { const ai = aiIn(open[7]!); if (ai) return { type: "open", ai }; }
  const sw = t.match(/^(switch|go|change)( back)? to (.+?)( tab)?$/);
  if (sw) { const ai = aiIn(sw[3]!); if (ai) return { type: "switch", ai }; }
  return null;
}

export const COMMAND_HELP = "You can tell me to control AI Mix:\n- **open Gemini** (or any AI) / **switch to Copilot**\n- **close tab**, **close other tabs**, **close tabs to the right**, **duplicate tab**\n- **dark mode** / **light mode**\n- **vertical tabs** / **horizontal tabs**\n- **full screen** (latest app preview)\n- **publish this app**, **show my apps**\n- **regenerate**, **clear chat**";

const AI_IDS = ["chatgpt", "gemini", "alexa", "base1", "copilot", "lovable", "bubble"];
const ACTION_RE = /\[\[action:(\{[^\]\n]*\})\]\]\s*/g;
/** Validate one action the AI asked for; anything unknown is dropped. */
function toCommand(v: unknown): AppCommand | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  switch (o["type"]) {
    case "open": case "switch": return typeof o["ai"] === "string" && AI_IDS.includes(o["ai"]) ? { type: o["type"], ai: o["ai"] } : null;
    case "close": return ["this", "others", "right"].includes(String(o["which"])) ? { type: "close", which: o["which"] as "this" } : { type: "close", which: "this" };
    case "theme": return ["light", "dark", "toggle"].includes(String(o["theme"])) ? { type: "theme", theme: o["theme"] as "dark" } : null;
    case "layout": return typeof o["vertical"] === "boolean" ? { type: "layout", vertical: o["vertical"] } : null;
    case "duplicate": case "apps": case "fullscreen": case "regenerate": case "clear": return { type: o["type"] };
    default: return null;
  }
}
/** Pull [[action:{...}]] markers out of an AI reply. */
export function extractActions(reply: string): { text: string; actions: AppCommand[] } {
  const actions: AppCommand[] = [];
  const text = reply.replace(ACTION_RE, (_, json: string) => {
    try { const c = toCommand(JSON.parse(json)); if (c) actions.push(c); } catch { /* ignore bad marker */ }
    return "";
  });
  return { text: text.replace(/\[\[action:[^\]\n]*$/, "").trim(), actions: actions.slice(0, 5) };
}
