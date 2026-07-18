// src/features/auth/AuthPanel.tsx

import { useState } from "react";

import {
  signInWithGoogle,
  signOut,
} from "./authApi";

import { useAuth } from "./useAuth";

export function AuthPanel() {
  const {
    user,
    authLoading,
  } = useAuth();

  const [actionLoading, setActionLoading] =
    useState(false);

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  async function handleGoogleSignIn() {
    if (actionLoading) {
      return;
    }

    setActionLoading(true);
    setErrorMessage(null);

    try {
      /*
       * On success, the browser leaves the application and opens
       * Google's authentication screen.
       */
      await signInWithGoogle();
    } catch (error) {
      console.error(
        "Google sign-in failed:",
        error
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to sign in with Google"
      );

      setActionLoading(false);
    }
  }

  async function handleSignOut() {
    if (actionLoading) {
      return;
    }

    setActionLoading(true);
    setErrorMessage(null);

    try {
      await signOut();
    } catch (error) {
      console.error(
        "Sign-out failed:",
        error
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to sign out"
      );
    } finally {
      setActionLoading(false);
    }
  }

  if (authLoading) {
    return (
      <div className="auth-panel">
        <p>Checking authentication…</p>
      </div>
    );
  }

  /*
   * Signed-out state
   */
  if (!user) {
    return (
      <section className="auth-panel">
        <div className="auth-panel__content">
          <h1>University Zone Segmentation</h1>

          <p>
            Sign in to create university segmentation
            projects, submit zones and validate community
            submissions.
          </p>

          <button
            type="button"
            className="google-auth-button"
            onClick={handleGoogleSignIn}
            disabled={actionLoading}
          >
            {actionLoading
              ? "Opening Google…"
              : "Continue with Google"}
          </button>

          {errorMessage && (
            <p
              className="auth-panel__error"
              role="alert"
            >
              {errorMessage}
            </p>
          )}
        </div>
      </section>
    );
  }

  /*
   * Signed-in state
   */
  const metadata = user.user_metadata;

  const displayName =
    typeof metadata.full_name === "string"
      ? metadata.full_name
      : typeof metadata.name === "string"
        ? metadata.name
        : user.email ?? "Authenticated user";

  const avatarUrl =
    typeof metadata.avatar_url === "string"
      ? metadata.avatar_url
      : typeof metadata.picture === "string"
        ? metadata.picture
        : null;

  return (
    <section className="auth-panel auth-panel--signed-in">
      <div className="auth-user">
        {avatarUrl && (
          <img
            className="auth-user__avatar"
            src={avatarUrl}
            alt={`${displayName}'s profile`}
            width={38}
            height={38}
            referrerPolicy="no-referrer"
          />
        )}

        <div className="auth-user__details">
          <strong>{displayName}</strong>

          {user.email && (
            <span>{user.email}</span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={handleSignOut}
        disabled={actionLoading}
      >
        {actionLoading
          ? "Signing out…"
          : "Sign out"}
      </button>

      {errorMessage && (
        <p
          className="auth-panel__error"
          role="alert"
        >
          {errorMessage}
        </p>
      )}
    </section>
  );
}