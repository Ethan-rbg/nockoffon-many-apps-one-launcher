import { createServerFn } from "@tanstack/react-start";
import { streamChatCompletion, streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import type { ChatStreamEvent } from "./chat-stream";
import { isAppVersion, versionFeatures } from "./app-version";

type Msg = { role: "user" | "assistant"; content: string; images?: string[] };
type Source = { title: string; url: string };
const clean = (u: string) => {
  try {
    const x = new URL(u);
    x.searchParams.delete("utm_source");
    return x.toString();
  } catch {
    return u;
  }
};
function linksIn(text: string): Source[] {
  const out: Source[] = [];
  for (const m of text.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)) {
    if (m[1] && m[2]) out.push({ title: m[1], url: m[2] });
  }
  return out;
}
function dedupe(list: Source[]): Source[] {
  const seen = new Set<string>();
  return list
    .map((s) => ({ ...s, url: clean(s.url) }))
    .filter((s) => s.url.startsWith("http") && !seen.has(s.url) && seen.add(s.url))
    .slice(0, 8);
}
type Input = { ai: string; messages: Msg[]; version?: string };

const APP_BUILDER =
  "When asked to make an app, site or game, build a complete working browser app immediately as one self-contained html code block with inline CSS and JS, not just a plan or a mockup. Implement the requested interactions. When asked to change an app, return its full updated HTML, not fragments. Users can publish the generated app with AI Mix's Publish button to get a hosted shareable page. Never claim that app generation alone has published it. Be honest that server-backed features, real AI calls, shared databases and account sign-in require separate integrations; do not fake those as working services.";

const PERSONAS: Record<string, string> = {
  chatgpt: `You are ChatGPT, a helpful, friendly assistant inside AI Mix. Use clear formatting. ${APP_BUILDER}`,
  gemini: "You are Gemini, Google's helpful AI assistant. Be insightful and concise.",
  alexa:
    "You are Alexa, Amazon's voice assistant. Answer briefly and warmly, like spoken replies, 1-3 sentences.",
  base1: `You are a Base44-inspired app-building assistant inside AI Mix, not the official Base44 service. ${APP_BUILDER} If asked about your identity, explain you are Base44-inspired, powered inside AI Mix.`,
  copilot:
    "You are Microsoft Copilot, Microsoft's AI companion. Be helpful, upbeat and practical; you know Windows, Microsoft 365, Excel, Word and coding well. If asked who made you, say you are Copilot, made by Microsoft.",
  lovable: `You are a Lovable-inspired app-building assistant inside AI Mix, not connected to the user's official Lovable projects. ${APP_BUILDER} Build polished apps with modern design. If asked about your identity, explain you are Lovable-inspired, powered inside AI Mix.`,
  bubble: `You are a Bubble-inspired app-building assistant inside AI Mix, not the official Bubble.io service. ${APP_BUILDER} For explicit Bubble platform questions, explain pages, elements and workflows. If asked about your identity, explain you are Bubble-inspired, powered inside AI Mix.`,
};

export const sendChat = createServerFn({ method: "POST" })
  .validator((d: Input) => {
    if (d.version !== undefined && !isAppVersion(d.version)) throw new Error("Unsupported version");
    const features = versionFeatures(d.version);
    if (!PERSONAS[d.ai] || !features.ais.includes(d.ai)) throw new Error("Unsupported AI in this version");
    if (!Array.isArray(d.messages) || d.messages.length > 50) throw new Error("Bad messages");
    return {
      ai: d.ai,
      version: features.version,
      messages: d.messages.map((m) => ({
        role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: String(m.content).slice(0, 60000),
        images: (features.attachments ? m.images ?? [] : [])
          .filter(
            (u) =>
              typeof u === "string" &&
              /^data:image\/(png|jpe?g|webp|gif);base64,/.test(u) &&
              u.length < 6_000_000,
          )
          .slice(0, 4),
      })),
    };
  })
  .handler(async ({ data }) => {
    const features = versionFeatures(data.version);
    const currentSystem =
      PERSONAS[data.ai] +
      ` You are running inside AI Mix, not connected to the real provider's app builder or hosting account. Generated web previews have a Publish button that lets signed-in users publish the preview as a public shareable page in AI Mix. When asked about publishing, direct users to that button; do not ask for hosting accounts, claim you cannot create a shareable page, invent a live URL, or claim publishing is complete. Publishing a preview does not connect real AI calls, account sign-in or databases in generated code. You can search the internet for current information; today is ${new Date().toDateString()}. When writing code, put it in fenced markdown code blocks with a language tag; when asked for a web page, game or visual demo, write it as one complete self-contained html code block (inline CSS and JS) so it can be previewed; for React, write a single jsx block defining a component named App. When you use web info, cite sources inline as markdown links [site](url). For questions that don't need current information (math, logic, science, history, coding, writing, explanations, advice), answer accurately from your own knowledge without searching. Check necessary facts and calculations internally, then give the answer directly. Keep replies concise unless the user asks for detail. For apps, implement the requested features with compact, complete working code; avoid long preambles, repeated explanations, unnecessary comments and unrequested extra features. Keep your persona's tone. You can also control the AI Mix app itself. When the user asks, in any wording or language, to change the app (open/switch/close tabs, duplicate a tab, theme, tab layout, show their published apps, full-screen the latest preview, regenerate, clear the chat), reply with one short confirmation sentence and add one marker per action on its own line, exactly like [[action:{\"type\":\"open\",\"ai\":\"gemini\"}]]. Allowed: {type:'open'|'switch', ai:'chatgpt'|'gemini'|'alexa'|'base1'|'copilot'|'lovable'|'bubble'} (base1 is Base44), {type:'close', which:'this'|'others'|'right'}, {type:'duplicate'}, {type:'theme', theme:'light'|'dark'|'toggle'}, {type:'layout', vertical:true|false}, {type:'apps'}, {type:'fullscreen'}, {type:'regenerate'}, {type:'clear'}. Never use markers unless the user asked to change the app. For publishing, tell them to use the Publish button.`;
    const originalPersona = data.ai === "base1"
      ? "You are a Base1-inspired app builder in AI Mix. Help users write complete browser apps."
      : `You are the ${data.ai} assistant persona inside AI Mix, not a direct connection to the official service. Be helpful and concise.`;
    const historicalSystem = [
      originalPersona,
      `This is a recreation of AI Mix v${features.version} using current models.`,
      features.internet
        ? `You can search the Internet for current information. Today is ${new Date().toDateString()}.`
        : "Internet access is disabled in this version. Never claim to search, browse or check live information. Answer from your knowledge and state that current facts cannot be verified when relevant.",
      features.sources ? "Cite web information with clickable markdown source links." : "Give plain text answers without a separate citation list.",
      features.code ? "Put code in fenced markdown blocks with a language tag." : "Return plain text, including code when asked.",
      features.previews ? "For apps, games and web demos, return one complete self-contained html code block with inline CSS and JS for the live preview." : "There is no live preview in this version; you can still provide complete code when asked.",
      features.publishing ? APP_BUILDER : "Publishing is not available in this version. Do not offer a Publish button or claim to host an app.",
      features.offlineReasoning ? "For stable questions, answer accurately from your knowledge without searching. Check facts and calculations internally." : "Answer clearly from your knowledge unless a web lookup is needed.",
      "App-control commands are not available in this version. Do not emit action markers or claim to change tabs or settings. Real AI calls, accounts and databases in generated apps require separate integrations.",
    ].join(" ");
    const system = features.latest ? currentSystem : historicalSystem;
    const abort = new AbortController();
    const encoder = new TextEncoder();
    return new ReadableStream<Uint8Array>({
      async start(controller) {
        const emit = (event: ChatStreamEvent) => {
          if (!abort.signal.aborted)
            controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        };
        let reply = "";
        const sources: Source[] = [];
        try {
          if (data.ai === "gemini") {
            const stream = await streamChatCompletion(
              {
                model: "google/gemini-3.8-flash",
                messages: [
                  { role: "system", content: system },
                  ...data.messages.map((m) =>
                    m.role === "user" && m.images.length
                      ? {
                          role: "user" as const,
                          content: [
                            { type: "text" as const, text: m.content || "See attached." },
                            ...m.images.map((url) => ({
                              type: "image_url" as const,
                              image_url: { url },
                            })),
                          ],
                        }
                      : { role: m.role, content: m.content },
                  ),
                ],
                tools: features.internet ? [{ type: "google_search" }] : [],
                reasoning_effort: "low",
              },
              { signal: abort.signal },
            );
            let completed = false;
            for await (const event of stream) {
              const choice = event.choices[0];
              const delta = choice?.delta;
              if (delta?.content) {
                reply += delta.content;
                emit({ type: "delta", text: delta.content });
              }
              if (choice?.finish_reason === "stop") completed = true;
              else if (choice?.finish_reason) throw new Error("Incomplete AI reply");
            }
            if (!completed) throw new Error("Reply was interrupted");
          } else {
            const stream = await streamResponse(
              {
                model: "openai/gpt-6-astra",
                instructions: system,
                input: data.messages.map((m) =>
                  m.role === "user"
                    ? {
                        role: "user" as const,
                        content: [
                          { type: "input_text" as const, text: m.content || "See attached." },
                          ...m.images.map((image_url) => ({
                            type: "input_image" as const,
                            image_url,
                            detail: "auto" as const,
                          })),
                        ],
                      }
                    : { role: "assistant" as const, content: m.content },
                ),
                tools: features.internet ? [{ type: "web_search" }] : [],
                reasoning: { effort: "low" },
                text: { verbosity: "low" },
              },
              { signal: abort.signal },
            );
            let completed = false;
            for await (const event of stream) {
              if (event.type === "response.output_text.delta") {
                reply += event.delta;
                emit({ type: "delta", text: event.delta });
              } else if (event.type === "response.completed") {
                completed = true;
                const parts = event.response.output.flatMap((o) =>
                  o.type === "message" ? o.content : [],
                );
                reply = parts.map((c) => (c.type === "output_text" ? c.text : "")).join("");
                sources.push(
                  ...parts.flatMap((c) =>
                    c.type === "output_text"
                      ? (c.annotations ?? []).flatMap((a) =>
                          a.type === "url_citation" ? [{ title: a.title, url: a.url }] : [],
                        )
                      : [],
                  ),
                );
              } else if (event.type === "response.incomplete") {
                throw new Error("Incomplete AI reply");
              }
            }
            if (!completed) throw new Error("Reply was interrupted");
          }
          if (!reply.trim()) throw new Error("Empty AI reply");
          emit({ type: "done", reply, sources: features.sources ? dedupe([...sources, ...linksIn(reply)]) : [] });
        } catch (e) {
          if (!abort.signal.aborted) {
            console.error(e);
            const message =
              e instanceof GatewayError && e.httpStatus === 429
                ? "Too many requests — try again in a moment."
                : e instanceof GatewayError && e.httpStatus === 402
                  ? "AI credits ran out."
                  : "The reply was interrupted. Please try again.";
            emit({ type: "error", message });
          }
        } finally {
          if (!abort.signal.aborted) controller.close();
        }
      },
      cancel(reason) {
        abort.abort(reason);
      },
    });
  });
