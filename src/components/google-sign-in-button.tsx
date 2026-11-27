// Google sign-in button, built to Google's branding rules.
//
// The colors below are Google's own required button theme (light), not the
// app's palette: Google's guidelines forbid filling this button with the
// product's brand color, so they deliberately bypass the design tokens.
// Google Sans is not published on Google Fonts, so the label falls back to the
// app's own font at medium weight, which the guidelines allow.
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";

const GOOGLE_LOGO = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
    // Inline styles beat the app's Button rule that sizes every child svg to 16px,
    // so the logo keeps its required 18 x 18 size.
    style={{ width: 18, height: 18 }}
    width={18}
    height={18}
  >
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
  </svg>
);

const THEMES = {
  light: "bg-[#FFFFFF] border-[#747775] text-[#1F1F1F] hover:bg-[#F2F2F2]",
  neutral: "bg-[#F2F2F2] border-transparent text-[#1F1F1F] hover:bg-[#E8E8E8]",
} as const;

export function GoogleSignInButton({
  label = "Continue with Google",
  size = "default",
  theme = "light",
  className = "",
}: {
  label?: string;
  size?: "default" | "sm";
  theme?: keyof typeof THEMES;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);

  const signIn = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error(result.error.message || "Couldn't sign in with Google.");
        return;
      }
      if (result.redirected) return; // Browser is on its way to Google.
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't sign in with Google.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      onClick={signIn}
      disabled={busy}
      variant="outline"
      className={`gap-[10px] rounded-md border pl-3 pr-3 font-medium leading-5 text-[14px] ${
        size === "sm" ? "h-8" : "h-10"
      } ${THEMES[theme]} ${className}`}
    >
      {GOOGLE_LOGO}
      <span>{busy ? "Signing in…" : label}</span>
    </Button>
  );
}
