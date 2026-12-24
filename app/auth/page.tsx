
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function StaffSignIn() {
  const router = useRouter();

  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [accessPending, setAccessPending] = useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMessage("");
    setAccessPending(false);
    setPending(true);

    try {
      const provider = new GoogleAuthProvider();

      provider.setCustomParameters({
        prompt: "select_account",
      });

      const credential = await signInWithPopup(auth, provider);
      const idToken = await credential.user.getIdToken();

      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({ idToken }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.code === "ACCESS_PENDING") {
          setAccessPending(true);
          await signOut(auth);
          return;
        }

        throw new Error(
          data.error ||
            "You are not authorised to access the admin dashboard."
        );
      }

      router.replace("/admin");
      router.refresh();
    } catch (error) {
      await signOut(auth).catch(() => {});

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Google sign-in could not be completed. Please try again."
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-icon" aria-hidden="true">
          S
        </div>

        <p className="eyebrow">
          SEAMLESS · TEAM ACCESS
        </p>

        <h1 id="auth-title" className="display-heading">
          Welcome back.
        </h1>

        <p className="auth-description">
          Sign in to review guest feedback and care for every detail.
        </p>

        <div className="auth-form">
          {accessPending && (
            <div className="access-pending-message" role="status">
              <strong>Access request received</strong>
              <p>
                Your account has been registered successfully.
                However, access to the management dashboard is
                awaiting approval from your hotel administrator.
              </p>
              <p>
                Please try signing in again after your access
                has been approved.
              </p>
            </div>
          )}

          {errorMessage && (
            <p className="form-alert" role="alert">
              {errorMessage}
            </p>
          )}

          <button
            className="primary-button auth-submit google-signin-button"
            type="button"
            onClick={handleGoogleSignIn}
            disabled={pending}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-2 4.6-4.1 6v5h6.6c3.9-3.6 6.1-8.7 6.1-14.7z"
              />
              <path
                fill="#34A853"
                d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.5H5.8v5.2C9.2 39.4 16 44 24 44z"
              />
              <path
                fill="#FBBC05"
                d="M12.6 27.6c-.4-1.2-.6-2.4-.6-3.6s.2-2.4.6-3.6v-5.2H5.8C4.4 17.8 3.6 20.8 3.6 24s.8 6.2 2.2 8.8l6.8-5.2z"
              />
              <path
                fill="#EA4335"
                d="M24 11.9c3 0 5.6 1 7.7 3l5.8-5.8C34.1 5.9 29.5 4 24 4 16 4 9.2 8.6 5.8 15.2l6.8 5.2c1.6-4.9 6.1-8.5 11.4-8.5z"
              />
            </svg>

            {pending ? "Signing in…" : "Continue with Google"}
          </button>
        </div>

        <p className="auth-note">
          Staff access is managed by your hotel administrator.
        </p>

        <Link href="/" className="auth-back-link">
          ← Back to Seamless
        </Link>
      </section>
    </main>
  );
}
