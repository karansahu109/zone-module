// src/features/auth/authApi.ts

import { supabase } from "../../lib/supabase";

/**
 * Redirects the browser to Google's OAuth login page.
 *
 * After authentication:
 * Google -> Supabase callback -> this application.
 */
export async function signInWithGoogle(): Promise<void> {
  const redirectTo = `${window.location.origin}/`;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",

    options: {
      redirectTo,

      queryParams: {
        /*
         * Always displays Google's account chooser.
         * Remove this if you prefer automatic account reuse.
         */
        prompt: "select_account",
      },
    },
  });

  if (error) {
    throw error;
  }
}

/**
 * Signs the current user out of Supabase.
 */
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}

/**
 * Returns the current locally stored session.
 *
 * Suitable for initializing frontend authentication state.
 */
export async function getCurrentSession() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return session;
}

/**
 * Gets and validates the authenticated user through Supabase Auth.
 *
 * Use this before creating projects, zones or votes.
 */
export async function getCurrentUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw error;
  }

  return user;
}