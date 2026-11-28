import { z } from "zod";

const sourceSchema = z.object({ title: z.string(), url: z.string() });
const eventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("delta"), text: z.string() }),
  z.object({ type: z.literal("done"), reply: z.string(), sources: z.array(sourceSchema) }),
  z.object({ type: z.literal("error"), message: z.string() }),
]);
export type ChatStreamEvent = z.infer<typeof eventSchema>;

/** Newline framing survives network chunks splitting JSON or multibyte text. */
export async function consumeChatStream(
  stream: ReadableStream<Uint8Array>,
  onEvent: (event: ChatStreamEvent) => void,
) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let terminal = false;
  const line = (value: string) => {
    if (!value.trim()) return;
    const event = eventSchema.parse(JSON.parse(value));
    if (terminal) throw new Error("Unexpected data after reply finished");
    if (event.type !== "delta") terminal = true;
    onEvent(event);
  };
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      let boundary = buffer.indexOf("\n");
      while (boundary >= 0) {
        line(buffer.slice(0, boundary));
        buffer = buffer.slice(boundary + 1);
        boundary = buffer.indexOf("\n");
      }
      if (done) break;
    }
    line(buffer);
    if (!terminal) throw new Error("Reply was interrupted");
  } catch (error) {
    await reader.cancel(error).catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}
