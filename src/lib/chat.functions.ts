import { createServerFn } from "@tanstack/react-start";
import { generateChatCompletion, generateResponse, GatewayError } from "@lovable.dev/ai-gateway";

type Msg = { role: "user" | "assistant"; content: string };
type Input = { ai: string; messages: Msg[] };

const PERSONAS: Record<string, string> = {
  chatgpt: "You are ChatGPT, a helpful, friendly assistant. Use clear formatting.",
  gemini: "You are Gemini, Google's helpful AI assistant. Be insightful and concise.",
  alexa: "You are Alexa, Amazon's voice assistant. Answer briefly and warmly, like spoken replies, 1-3 sentences.",
  base1: "You are Base1, an AI app-building assistant inspired by Base44. Help users plan and describe apps they want to build, with practical steps.",
};

export const sendChat = createServerFn({ method: "POST" })
  .validator((d: Input) => {
    if (!PERSONAS[d.ai]) throw new Error("Unsupported AI");
    if (!Array.isArray(d.messages) || d.messages.length > 50) throw new Error("Bad messages");
    return { ai: d.ai, messages: d.messages.map((m) => ({ role: m.role === "assistant" ? "assistant" as const : "user" as const, content: String(m.content).slice(0, 8000) })) };
  })
  .handler(async ({ data }) => {
    const system = PERSONAS[data.ai]! + ` You can search the internet for current information; today is ${new Date().toDateString()}. Mention sources when you use them.`;
    try {
      if (data.ai === "gemini") {
        const res = await generateChatCompletion({
          model: "google/gemini-3.8-flash",
          messages: [{ role: "system", content: system }, ...data.messages],
          tools: [{ type: "google_search" }],
        });
        return { reply: res.choices[0]?.message?.content ?? "", error: null as string | null };
      }
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions: system,
        input: data.messages,
        tools: [{ type: "web_search" }],
      });
      const reply = res.output
        .flatMap((o) => (o.type === "message" ? o.content : []))
        .map((c) => (c.type === "output_text" ? c.text : ""))
        .join("");
      return { reply, error: null as string | null };
    } catch (e) {
      if (e instanceof GatewayError) {
        if (e.httpStatus === 429) return { reply: "", error: "Too many requests — try again in a moment." };
        if (e.httpStatus === 402) return { reply: "", error: "AI credits ran out." };
      }
      console.error(e);
      return { reply: "", error: "Something went wrong. Please try again." };
    }
  });
