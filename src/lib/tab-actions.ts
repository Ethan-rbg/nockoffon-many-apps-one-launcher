export function tabsToKeep<T extends { key: number }>(tabs: T[], key: number, mode: "others" | "right"): T[] {
  const index = tabs.findIndex((tab) => tab.key === key);
  if (index < 0) return tabs;
  return mode === "others" ? tabs.filter((tab) => tab.key === key) : tabs.slice(0, index + 1);
}