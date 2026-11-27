import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

// The app's account UI is driven by one shared session store, so the tests
// below stand in for the backend: a fake signed-in user, and a spy on the
// Google sign-in call.
const { auth, listeners, signInWithOAuth } = vi.hoisted(() => ({
  auth: {
    getSession: vi.fn(async () => ({ data: { session: { user: FAKE_USER } } })),
    onAuthStateChange: vi.fn((cb: (event: string, session: unknown) => void) => {
      listeners.add(cb);
      return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
    }),
    signOut: vi.fn(async () => {}),
  },
  listeners: new Set<(event: string, session: unknown) => void>(),
  signInWithOAuth: vi.fn(async () => ({ redirected: false })),
}));

const FAKE_USER = {
  id: "11111111-2222-3333-4444-555555555555",
  email: "ethan@example.com",
  user_metadata: { full_name: "Ethan Walsh", avatar_url: "" },
  app_metadata: {},
};

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));
vi.mock("@/integrations/lovable/index", () => ({
  lovable: { auth: { signInWithOAuth } },
}));

import { AccountMenu } from "@/components/account-menu";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { signOut, useAuthState } from "@/lib/auth-session";

function withQueryClient(node: ReactNode) {
  return <QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>;
}

describe("Google sign-in button", () => {
  it("offers Google as the way in", async () => {
    render(<GoogleSignInButton />);

    const button = screen.getByRole("button", { name: "Continue with Google" });
    expect(button).toBeEnabled();

    fireEvent.click(button);

    await waitFor(() =>
      expect(signInWithOAuth).toHaveBeenCalledWith("google", {
        redirect_uri: window.location.origin,
      }),
    );
  });

  it("keeps Google's four-colour logo decorative", () => {
    const { container } = render(<GoogleSignInButton />);

    const logo = container.querySelector("svg");
    expect(logo).toHaveAttribute("aria-hidden", "true");
    const fills = Array.from(logo!.querySelectorAll("path")).map((p) =>
      p.getAttribute("fill"),
    );
    expect(fills).toEqual(["#4285F4", "#34A853", "#FBBC05", "#EA4335"]);
  });
});

describe("Account menu", () => {
  it("shows who is signed in and lets them sign out", async () => {
    render(withQueryClient(<AccountMenu />));

    expect(await screen.findByText("Ethan Walsh")).toBeVisible();

    // Radix opens its menu from the keyboard path; a bare click does not.
    fireEvent.keyDown(screen.getByRole("button", { name: "Account for Ethan Walsh" }), {
      key: "Enter",
    });
    fireEvent.click(await screen.findByText("Sign out"));

    await waitFor(() => expect(auth.signOut).toHaveBeenCalled());
  });

  it("hides itself while signed out", async () => {
    // Push the store into the signed-out state the way the backend would.
    for (const cb of listeners) cb("SIGNED_OUT", null);
    const { container } = render(withQueryClient(<AccountMenu />));
    expect(container).toBeEmptyDOMElement();
  });
});

describe("Signing out", () => {
  it("stops in-flight work and drops cached data before clearing the session", async () => {
    const order: string[] = [];
    auth.signOut.mockImplementationOnce(async () => {
      order.push("session");
    });
    const queryClient = {
      cancelQueries: async () => {
        order.push("cancel");
      },
      clear: () => {
        order.push("clear");
      },
    };

    await signOut(queryClient);

    expect(order).toEqual(["cancel", "clear", "session"]);
  });
});

describe("Shared session store", () => {
  it("uses one backend subscription for every reader", async () => {
    for (const cb of listeners) cb("SIGNED_IN", { user: FAKE_USER });
    function Reader() {
      const { user } = useAuthState();
      return <span>{user ? "in" : "out"}</span>;
    }

    const { container } = render(
      withQueryClient(
        <>
          <Reader />
          <Reader />
        </>,
      ),
    );

    await waitFor(() => expect(container.textContent).toBe("inin"));
    expect(auth.onAuthStateChange).toHaveBeenCalledTimes(1);
  });
});
