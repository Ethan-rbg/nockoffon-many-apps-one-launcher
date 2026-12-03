import { describe, expect, it } from "vitest";
import { commandAvailable, isAppVersion, versionFeatures } from "@/lib/app-version";

describe("working historical versions", () => {
  it("v0.1 safely represents the repeated-crash stage without later features", () => {
    expect(isAppVersion("0.1")).toBe(true);
    expect(versionFeatures("0.1")).toMatchObject({ earlyCrash: true, internet: false, accounts: false, attachments: false, previews: false, commands: false });
    expect(versionFeatures("1.0").earlyCrash).toBe(false);
  });
  it("v1.0 offers the original four AIs without Internet access", () => {
    const original = versionFeatures("1.0");
    expect(original.ais).toEqual(["chatgpt", "gemini", "alexa", "base1"]);
    expect(original.internet).toBe(false);
    expect(original.accounts).toBe(false);
    expect(original.previews).toBe(false);
    expect(original.tabMenus).toBe(false);
  });
  it("v1.1 adds Internet access", () => {
    expect(versionFeatures("1.1").internet).toBe(true);
    expect(versionFeatures("1.1").sources).toBe(false);
  });
  it("v1.2 adds citations, attachments and code boxes", () => {
    expect(versionFeatures("1.2")).toMatchObject({ sources: true, attachments: true, code: true, accounts: false });
  });
  it("v1.3 introduces accounts", () => {
    expect(versionFeatures("1.3").accounts).toBe(true);
  });
  it("v1.4 introduces offline reasoning guidance", () => {
    expect(versionFeatures("1.3").offlineReasoning).toBe(false);
    expect(versionFeatures("1.4").offlineReasoning).toBe(true);
  });
  it("v1.5 introduces previews", () => {
    expect(versionFeatures("1.4").previews).toBe(false);
    expect(versionFeatures("1.5").previews).toBe(true);
  });
  it("v1.6 adds Copilot, Lovable and Bubble", () => {
    expect(versionFeatures("1.5").ais).toHaveLength(4);
    expect(versionFeatures("1.6").ais).toEqual(["chatgpt", "gemini", "alexa", "base1", "copilot", "lovable", "bubble"]);
  });
  it("v1.7 adds publishing", () => {
    expect(versionFeatures("1.6").publishing).toBe(false);
    expect(versionFeatures("1.7").publishing).toBe(true);
  });
  it("v1.8 adds app management, theme, regenerate and shortcuts", () => {
    expect(versionFeatures("1.7").myApps).toBe(false);
    expect(versionFeatures("1.8")).toMatchObject({ myApps: true, theme: true, regenerate: true, shortcuts: true });
  });
  it("v1.9 adds tab menus", () => {
    expect(versionFeatures("1.8").tabMenus).toBe(false);
    expect(versionFeatures("1.9").tabMenus).toBe(true);
  });
  it("v1.10 adds ZIPs", () => {
    expect(versionFeatures("1.9").zip).toBe(false);
    expect(versionFeatures("1.10").zip).toBe(true);
  });
  it("v1.11 displays live replies", () => {
    expect(versionFeatures("1.10").liveReplies).toBe(false);
    expect(versionFeatures("1.11").liveReplies).toBe(true);
  });
  it("only v1.12 executes app-control commands", () => {
    expect(commandAvailable({ type: "open", ai: "gemini" }, versionFeatures("1.0"))).toBe(false);
    expect(commandAvailable({ type: "open", ai: "gemini" }, versionFeatures("1.12"))).toBe(true);
    expect(commandAvailable({ type: "open", ai: "unknown" }, versionFeatures("1.12"))).toBe(false);
  });
  it("invalid versions fall back to the latest", () => {
    expect(isAppVersion("1.99")).toBe(false);
    expect(versionFeatures("1.99").version).toBe("1.12");
  });
});