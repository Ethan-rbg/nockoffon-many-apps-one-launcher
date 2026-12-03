// Light/dark choice, remembered on this device.
//
// The theme is applied by toggling the `dark` class on <html>, which is what the
// .dark token block in src/styles.css keys off. The stored value is only read in
// an effect: reading it while rendering would hydrate differently on the server.
import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
const KEY = "ai-mix-theme";
const EVENT = "ai-mix-set-theme";
export const requestTheme = (t: Theme | "toggle") => window.dispatchEvent(new CustomEvent(EVENT, { detail: t }));

function read(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" ? v : null;
  } catch {
    return null;
  }
}

export function useTheme(enabled = true) {
  const [theme, setTheme] = useState<Theme>("light");
  const [touched, setTouched] = useState(false);

  // Start from the saved choice, otherwise the device's own preference.
  useEffect(() => {
    if (!enabled) return;
    const stored = read();
    if (stored) {
      setTheme(stored);
      return;
    }
    if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) setTheme("dark");
  }, [enabled]);

  // Chat commands ("dark mode") set the theme through this event.
  useEffect(() => {
    if (!enabled) return;
    const on = (e: Event) => {
      const want = (e as CustomEvent<Theme | "toggle">).detail;
      setTouched(true);
      setTheme((t) => (want === "toggle" ? (t === "dark" ? "light" : "dark") : want));
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [enabled]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", enabled && theme === "dark");
    // Only persist a choice the person actually made, never the initial default.
    if (enabled && touched) {
      try {
        localStorage.setItem(KEY, theme);
      } catch {
        /* storage unavailable: the choice still applies for this visit */
      }
    }
  }, [theme, touched, enabled]);

  return {
    theme,
    toggle: () => {
      setTouched(true);
      setTheme((t) => (t === "dark" ? "light" : "dark"));
    },
  };
}
