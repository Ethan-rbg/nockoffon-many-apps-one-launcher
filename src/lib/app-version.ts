import { UPDATES } from "./updates";

export const LATEST_VERSION = "1.12";
export const VERSION_KEY = "ai-mix-active-version";
export const isAppVersion = (value: unknown): value is string =>
  typeof value === "string" && UPDATES.some((update) => update.version === value);

/** Cumulative capabilities; the same policy is used by the UI and chat server. */
export function versionFeatures(value: unknown) {
  const version = isAppVersion(value) ? value : LATEST_VERSION;
  const minor = version.startsWith("1.") ? Number(version.split(".")[1]) : -1;
  return {
    version,
    latest: version === LATEST_VERSION,
    earlyCrash: version === "0.1",
    ais: minor >= 6
      ? ["chatgpt", "gemini", "alexa", "base1", "copilot", "lovable", "bubble"]
      : ["chatgpt", "gemini", "alexa", "base1"],
    internet: minor >= 1,
    sources: minor >= 2,
    attachments: minor >= 2,
    code: minor >= 2,
    accounts: minor >= 3,
    offlineReasoning: minor >= 4,
    previews: minor >= 5,
    publishing: minor >= 7,
    theme: minor >= 8,
    regenerate: minor >= 8,
    shortcuts: minor >= 8,
    myApps: minor >= 8,
    tabMenus: minor >= 9,
    zip: minor >= 10,
    liveReplies: minor >= 11,
    commands: minor >= 12,
  };
}
export type VersionFeatures = ReturnType<typeof versionFeatures>;

export function commandAvailable(command: { type: string; ai?: string }, features: VersionFeatures) {
  if (!features.commands) return false;
  if (command.ai && !features.ais.includes(command.ai)) return false;
  return true;
}