import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

export const metadata: Metadata = {
  title: "Share your experience | Seamless Hotels and Apartments",
  description:
    "Tell Seamless Hotels and Apartments about your stay. Your feedback helps us make every visit more comfortable.",
  openGraph: {
    title: "Share your experience | Seamless Hotels and Apartments",
    description:
      "A few thoughtful moments of feedback help us make every visit more comfortable.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function FeedbackLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main className="feedback-page">
          <div className="feedback-shell">
            <p>Loading feedback form…</p>
          </div>
        </main>
      }
    >
      {children}
    </Suspense>
  );
}