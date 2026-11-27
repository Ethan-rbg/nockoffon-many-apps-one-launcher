// Single shared auth session store.
//
// One Supabase subscription for the whole app: components read the signed-in
// user through useAuthState() instead of each registering their own
// onAuthStateChange listener (which would duplicate work on every mount).
import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

type AuthState = { user: User | null; ready: boolean };

const INITIAL: AuthState = { user: null, ready: false };

let state: AuthState = INITIAL;
const listeners = new Set<() => void>();

function emit(next: AuthState) {
  state = next;
  for (const l of listeners) l();
}

let started = false;
function start() {
  if (started) return;
  started = true;
  void supabase.auth.getSession().then(({ data }) => {
    emit({ user: data.session?.user ?? null, ready: true });
  });
  supabase.auth.onAuthStateChange((_event, session) => {
    emit({ user: session?.user ?? null, ready: true });
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
  };
}

/** Signed-in user (null when signed out), plus whether the session has resolved. */
export function useAuthState(): AuthState {
  return useSyncExternalStore(subscribe, () => state, () => INITIAL);
}

/**
 * Sign out cleanly: stop in-flight work and drop cached data before the session
 * is cleared, so nothing 401s or leaks through the back button afterwards.
 */
export async function signOut(queryClient?: {
  cancelQueries: () => Promise<void>;
  clear: () => void;
}) {
  if (queryClient) {
    await queryClient.cancelQueries();
    queryClient.clear();
  }
  await supabase.auth.signOut();
}
