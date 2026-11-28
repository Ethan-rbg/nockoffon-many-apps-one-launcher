import { describe, expect, it } from "vitest";
import { withoutLastAnswer } from "@/lib/chat-history";

type M = { role: "user" | "assistant"; content: string };

describe("Regenerate", () => {
  it("drops the newest answer but keeps the question it answered", () => {
    const again = withoutLastAnswer<M>([
      { role: "user", content: "make a snake game" },
      { role: "assistant", content: "```html\n<canvas></canvas>\n```" },
    ]);
    expect(again).toEqual([{ role: "user", content: "make a snake game" }]);
  });

  it("keeps earlier turns intact when re-asking the last question", () => {
    const again = withoutLastAnswer<M>([
      { role: "user", content: "first question" },
      { role: "assistant", content: "first answer" },
      { role: "user", content: "second question" },
      { role: "assistant", content: "second answer" },
    ]);
    expect(again?.map((m) => m.content)).toEqual(["first question", "first answer", "second question"]);
  });

  it("gives up when there is no question to re-ask", () => {
    expect(withoutLastAnswer<M>([])).toBeNull();
    expect(withoutLastAnswer<M>([{ role: "assistant", content: "hello there" }])).toBeNull();
  });

  it("re-asks after a failed answer instead of repeating the failure", () => {
    const again = withoutLastAnswer<M>([
      { role: "user", content: "build a calculator" },
      { role: "assistant", content: "" },
    ]);
    expect(again?.[again.length - 1]?.role).toBe("user");
  });
});
