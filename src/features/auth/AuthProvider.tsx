// src/features/auth/AuthProvider.tsx

import {
  createContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type {
  Session,
  User,
} from "@supabase/supabase-js";

import { supabase } from "../../lib/supabase";

export type AuthContextValue = {
  session: Session | null;
  user: User | null;
  authLoading: boolean;
};

export const AuthContext =
  createContext<AuthContextValue | undefined>(undefined);

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [session, setSession] =
    useState<Session | null>(null);

  const [authLoading, setAuthLoading] =
    useState(true);

  useEffect(() => {
    let isMounted = true;

    async function initializeAuth() {
      const {
        data: { session: initialSession },
        error,
      } = await supabase.auth.getSession();

      if (!isMounted) {
        return;
      }

      if (error) {
        console.error(
          "Failed to initialize authentication:",
          error
        );

        setSession(null);
      } else {
        setSession(initialSession);
      }

      setAuthLoading(false);
    }

    void initializeAuth();

    /*
     * Receives events when:
     *
     * - Google login finishes
     * - the user signs out
     * - the access token refreshes
     * - a saved session is restored
     */
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!isMounted) {
          return;
        }

        setSession(nextSession);
        setAuthLoading(false);
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const contextValue =
    useMemo<AuthContextValue>(
      () => ({
        session,
        user: session?.user ?? null,
        authLoading,
      }),
      [session, authLoading]
    );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}