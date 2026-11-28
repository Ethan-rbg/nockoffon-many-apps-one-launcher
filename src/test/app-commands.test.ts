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

import { extractActions } from "@/lib/app-commands";
describe("extractActions", () => {
  it("reads valid actions and strips markers", () => {
    const r = extractActions('Sure! [[action:{"type":"open","ai":"gemini"}]] [[action:{"type":"theme","theme":"dark"}]]');
    expect(r.text).toBe("Sure!");
    expect(r.actions).toEqual([{ type: "open", ai: "gemini" }, { type: "theme", theme: "dark" }]);
  });
  it("drops unknown or malformed actions", () => {
    expect(extractActions('ok [[action:{"type":"hack"}]] [[action:{bad}]]').actions).toEqual([]);
    expect(extractActions('ok [[action:{"type":"open","ai":"evil"}]]').actions).toEqual([]);
  });
});
