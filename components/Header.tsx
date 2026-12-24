"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/auth-context";

export default function Header() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    setSignOutError(false);

    try {
      await signOut(auth);
      router.replace("/auth");
    } catch (error) {
      console.error("Sign-out failed:", error);
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link
          href="/"
          className="brand-wordmark"
          aria-label="Seamless Hotels and Apartments home"
        >
          <img
            className="brand-mark"
            src="/Logo.png"
            alt=""
            width={273}
            height={160}
          />

          <span className="brand-text">
            <span className="brand-name">Seamless</span>
            <span className="brand-subtitle">
              Hotels and Apartments
            </span>
          </span>
        </Link>

        <nav className="site-nav" aria-label="Main navigation">
          <Link href="/feedback" className="site-nav-link">
            Guest feedback
          </Link>

          {!loading && (
            <>
              <Link
                href={user ? "/admin" : "/auth"}
                className="site-nav-link site-nav-login"
              >
                Management
              </Link>

              {user && (
                <button
                  className="site-nav-button"
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                >
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              )}
            </>
          )}
        </nav>
      </div>

      {signOutError && (
        <p className="site-nav-error" role="alert">
          You could not be signed out. Please try again.
        </p>
      )}
    </header>
  );
}