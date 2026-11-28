import { describe, it, expect } from "vitest";
import { parseAppCommand } from "@/lib/app-commands";

describe("parseAppCommand", () => {
  it("opens and switches AIs", () => {
    expect(parseAppCommand("Open Gemini")).toEqual({ type: "open", ai: "gemini" });
    expect(parseAppCommand("please open a new copilot tab!")).toEqual({ type: "open", ai: "copilot" });
    expect(parseAppCommand("switch to Base44")).toEqual({ type: "switch", ai: "base1" });
  });
  it("controls theme, layout and tabs", () => {
    expect(parseAppCommand("dark mode")).toEqual({ type: "theme", theme: "dark" });
    expect(parseAppCommand("vertical tabs")).toEqual({ type: "layout", vertical: true });
    expect(parseAppCommand("close other tabs")).toEqual({ type: "close", which: "others" });
    expect(parseAppCommand("show my apps")).toEqual({ type: "apps" });
  });
  it("leaves normal questions for the AI", () => {
    expect(parseAppCommand("open the door to science: explain gravity")).toBeNull();
    expect(parseAppCommand("what is dark matter")).toBeNull();
    expect(parseAppCommand("make a tetris game")).toBeNull();
  });
});
