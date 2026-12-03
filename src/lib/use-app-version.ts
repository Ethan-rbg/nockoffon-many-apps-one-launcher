import { useEffect, useState } from "react";
import { isAppVersion, LATEST_VERSION, VERSION_KEY } from "./app-version";

/** URL wins; otherwise restore the device's selection after hydration. */
export function useAppVersion(fromUrl?: string) {
  const [saved, setSaved] = useState(LATEST_VERSION);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const value = localStorage.getItem(VERSION_KEY);
      if (isAppVersion(value)) setSaved(value);
    } catch { /* Storage is optional. */ }
    setReady(true);
  }, []);
  const version = isAppVersion(fromUrl) ? fromUrl : saved;
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(VERSION_KEY, version); } catch { /* Storage is optional. */ }
  }, [version, ready]);
  return { version, ready };
}