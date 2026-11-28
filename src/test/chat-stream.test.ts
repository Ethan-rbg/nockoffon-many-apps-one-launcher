import { describe, expect, it } from "vitest";
import { consumeChatStream, type ChatStreamEvent } from "../lib/chat-stream";

const encode = (event: ChatStreamEvent) => new TextEncoder().encode(JSON.stringify(event) + "\n");

describe("live chat replies", () => {
  it("delivers text before generation completes", async () => {
    let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        controller = c;
      },
    });
    const events: ChatStreamEvent[] = [];
    let first: (() => void) | undefined;
    const arrived = new Promise<void>((resolve) => {
      first = resolve;
    });
    const consumed = consumeChatStream(stream, (event) => {
      events.push(event);
      first?.();
    });
    controller?.enqueue(encode({ type: "delta", text: "Hello" }));
    await arrived;
    expect(events).toEqual([{ type: "delta", text: "Hello" }]);
    controller?.enqueue(encode({ type: "done", reply: "Hello!", sources: [] }));
    controller?.close();
    await consumed;
    expect(events[1]).toEqual({ type: "done", reply: "Hello!", sources: [] });
  });

  it("handles split UTF-8 and preserves source links in the final reply", async () => {
    const events: ChatStreamEvent[] = [];
    const text = [
      encode({ type: "delta", text: "Hi 🌍" }),
      encode({
        type: "done",
        reply: "Hi 🌍",
        sources: [{ title: "Source", url: "https://example.com/news" }],
      }),
    ];
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        for (const bytes of text) for (const byte of bytes) c.enqueue(new Uint8Array([byte]));
        c.close();
      },
    });
    await consumeChatStream(stream, (e) => events.push(e));
    expect(events[0]).toEqual({ type: "delta", text: "Hi 🌍" });
    expect(events[1]).toEqual({
      type: "done",
      reply: "Hi 🌍",
      sources: [{ title: "Source", url: "https://example.com/news" }],
    });
  });

  it("rejects an interrupted stream while keeping received text", async () => {
    const events: ChatStreamEvent[] = [];
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(encode({ type: "delta", text: "Partial" }));
        c.close();
      },
    });
    await expect(consumeChatStream(stream, (e) => events.push(e))).rejects.toThrow(
      "Reply was interrupted",
    );
    expect(events).toEqual([{ type: "delta", text: "Partial" }]);
  });

  it("delivers a terminal error without losing partial output", async () => {
    const events: ChatStreamEvent[] = [];
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(encode({ type: "delta", text: "Partial" }));
        c.enqueue(encode({ type: "error", message: "AI credits ran out." }));
        c.close();
      },
    });
    await consumeChatStream(stream, (e) => events.push(e));
    expect(events).toEqual([
      { type: "delta", text: "Partial" },
      { type: "error", message: "AI credits ran out." },
    ]);
  });
});
