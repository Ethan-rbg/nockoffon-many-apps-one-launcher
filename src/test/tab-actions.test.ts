import { describe, expect, it } from "vitest";
import { tabsToKeep } from "@/lib/tab-actions";

describe("Chrome-style tab commands", () => {
  const tabs = [{ key: 8 }, { key: 2 }, { key: 5 }];
  it("closes other tabs but keeps the chosen tab", () => {
    expect(tabsToKeep(tabs, 2, "others")).toEqual([{ key: 2 }]);
  });
  it("closes tabs by position to the right, not by key", () => {
    expect(tabsToKeep(tabs, 2, "right")).toEqual([{ key: 8 }, { key: 2 }]);
  });
  it("leaves tabs alone for a missing target", () => {
    expect(tabsToKeep(tabs, 99, "right")).toEqual(tabs);
  });
});