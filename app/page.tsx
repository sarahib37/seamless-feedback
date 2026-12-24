import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Welcome | Seamless Hotels and Apartments",
  description:
    "Thoughtful stays begin with listening. Share your experience with Seamless Hotels and Apartments.",
  openGraph: {
    title: "Welcome | Seamless Hotels and Apartments",
    description:
      "Thoughtful stays begin with listening. Share your experience with Seamless Hotels and Apartments.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function Home() {
  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-hero-copy">
          <p className="eyebrow">
            A WARMER KIND OF HOSPITALITY
          </p>

          <h1 className="display-heading">
            A stay worth remembering{" "}
            <em>begins with listening.</em>
          </h1>

          <p className="home-intro">
            Every detail matters. Tell us about your time with us
            and help make the next stay even more seamless.
          </p>

          <Link
            href="/feedback"
            className="primary-button home-cta"
          >
            Share your experience{" "}
            <span aria-hidden="true">→</span>
          </Link>

          <p className="home-reassurance">
            A thoughtful little check-in · About one minute
          </p>
        </div>

        <aside
          className="home-note"
          aria-label="A note from our team"
        >
          <div className="home-note-rule" />

          <p className="home-note-label">
            YOUR VOICE MATTERS
          </p>

          <p className="home-note-quote">
            “The best stays are shaped by the people who
            experience them.”
          </p>

          <p className="home-note-signoff">
            With care, the Seamless team
          </p>
        </aside>
      </section>

      <section
        className="home-bottom"
        aria-label="About sharing feedback"
      >
        <div>
          <span className="home-bottom-number">01</span>
          <p>Tell us what felt special</p>
        </div>

        <div>
          <span className="home-bottom-number">02</span>
          <p>Share what we can improve</p>
        </div>

        <div>
          <span className="home-bottom-number">03</span>
          <p>Help us welcome you back</p>
        </div>
      </section>
    </main>
  );
}