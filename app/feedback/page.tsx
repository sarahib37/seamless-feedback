"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { CategoryKey, FeedbackFormState, ResolutionChoice, ReturnChoice, blankForm, categories } from "@/lib/utils";

export default function FeedbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [form, setForm] = useState<FeedbackFormState>(blankForm);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");

  const updateForm = <K extends keyof FeedbackFormState>(
    key: K,
    value: FeedbackFormState[K]
  ) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const updateCategory = (key: CategoryKey, value: number) => {
    setForm((current) => ({
      ...current,
      ratings: {
        ...current.ratings,
        [key]: value,
      },
    }));
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (submitting) return;

    setMessage("");

    if (form.overall === null) {
      setMessage("Please choose an overall rating to continue.");
      return;
    }

    if (
      form.followUp &&
      form.guestEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.guestEmail.trim()
      )
    ) {
      setMessage("Please check the email address, or leave it blank.");
      return;
    }

    if (
      form.followUp &&
      form.guestPhone.trim() &&
      !/^[+0-9() .-]{7,24}$/.test(form.guestPhone.trim())
    ) {
      setMessage("Please check the phone number, or leave it blank.");
      return;
    }

    if (
      form.followUp &&
      !form.guestEmail.trim() &&
      !form.guestPhone.trim()
    ) {
      setMessage(
        "Please provide a phone number or email address so we can follow up."
      );
      return;
    }

    setSubmitting(true);

    try {
      const source =
        searchParams
          .get("source")
          ?.trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "")
          .slice(0, 40) || null;

      await addDoc(collection(db, "guest_feedback"), {
        source,

        overall_rating: form.overall,
        cleanliness_rating: form.ratings.cleanliness,
        comfort_rating: form.ratings.comfort,
        staff_service_rating: form.ratings.staff,
        checkin_checkout_rating: form.ratings.checkin,
        facilities_rating: form.ratings.facilities,
        value_rating: form.ratings.value,

        enjoyed_most: form.enjoyed.trim() || null,
        improvement_feedback: form.improvement.trim() || null,

        experienced_problem: form.experiencedProblem,

        problem_description: form.experiencedProblem
          ? form.problemDescription.trim() || null
          : null,

        problem_resolved: form.experiencedProblem
          ? form.problemResolved
          : null,

        would_return: form.wouldReturn,
        recommendation_score: form.recommendation,

        follow_up_requested: form.followUp === true,

        guest_name: form.followUp
          ? form.guestName.trim() || null
          : null,

        guest_phone: form.followUp
          ? form.guestPhone.trim() || null
          : null,

        guest_email: form.followUp
          ? form.guestEmail.trim() || null
          : null,

        status: "new",
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Error submitting guest feedback:", error);

      setMessage(
        "We couldn't send your feedback just now. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <main className="feedback-page">
        <section
          className="success-card"
          aria-labelledby="success-title"
        >
          <div className="success-mark" aria-hidden="true">
            ✓
          </div>

          <p className="eyebrow">A NOTE FROM SEAMLESS</p>

          <h1
            id="success-title"
            className="display-heading success-heading"
          >
            Thank you for your feedback.
          </h1>

          <p className="success-copy">
            We appreciate you taking the time to share your
            experience with us. Your feedback helps Seamless
            Hotels and Apartments improve our service.
          </p>

          <button
            type="button"
            className="primary-button"
            onClick={() => router.push("/")}
          >
            Done <span aria-hidden="true">→</span>
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="feedback-page">
      <div className="feedback-shell">
        <section className="feedback-intro">
          <p className="eyebrow">
            A MOMENT TO MAKE THE NEXT STAY BETTER
          </p>

          <h1 className="display-heading">
            How was your stay?
          </h1>

          <p>
            Your feedback helps us improve our service and
            create a better experience for every guest.
          </p>

          <div className="feedback-time">
            <span aria-hidden="true">✦</span> About one minute ·
            Every question is optional except your overall rating
          </div>
        </section>

        <form
          className="feedback-form"
          onSubmit={handleSubmit}
          noValidate
        >
          {/* Overall experience */}
          <section
            className="form-card overall-card"
            aria-labelledby="overall-label"
          >
            <div className="section-heading-row">
              <div>
                <p className="section-kicker">
                  01 / THE BIG PICTURE
                </p>

                <h2 id="overall-label">
                  Overall experience{" "}
                  <span className="required-note">
                    Required
                  </span>
                </h2>
              </div>

              <span className="rating-whisper">
                Your stay, in a word
              </span>
            </div>

            <StarRating
              label="Overall experience"
              value={form.overall}
              onChange={(value) => updateForm("overall", value)}
              large
            />

            <div className="rating-ends">
              <span>Very poor</span>
              <span>Excellent</span>
            </div>
          </section>

          {/* Individual category ratings */}
          <section
            className="form-card"
            aria-labelledby="category-label"
          >
            <div className="section-heading-row">
              <div>
                <p className="section-kicker">
                  02 / THE DETAILS
                </p>

                <h2 id="category-label">
                  A few little things
                </h2>
              </div>

              <span className="optional-note">Optional</span>
            </div>

            <p className="section-description">
              Tap a star for anything that stood out.
            </p>

            <div className="category-grid">
              {categories.map((category) => (
                <div
                  className="category-rating"
                  key={category.key}
                >
                  <span>{category.label}</span>

                  <StarRating
                    label={category.label}
                    value={form.ratings[category.key]}
                    onChange={(value) =>
                      updateCategory(category.key, value)
                    }
                    compact
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Written feedback */}
          <section
            className="form-card"
            aria-labelledby="written-label"
          >
            <div className="section-heading-row">
              <div>
                <p className="section-kicker">
                  03 / IN YOUR OWN WORDS
                </p>

                <h2 id="written-label">
                  What will you remember?
                </h2>
              </div>

              <span className="optional-note">Optional</span>
            </div>

            <label className="field-label" htmlFor="enjoyed">
              What did you enjoy most about your stay?
            </label>

            <textarea
              id="enjoyed"
              className="feedback-textarea"
              maxLength={1200}
              rows={3}
              placeholder="Tell us what you enjoyed..."
              value={form.enjoyed}
              onChange={(event) =>
                updateForm("enjoyed", event.target.value)
              }
            />

            <label
              className="field-label field-label-spaced"
              htmlFor="improvement"
            >
              Is there anything we could improve?
            </label>

            <textarea
              id="improvement"
              className="feedback-textarea"
              maxLength={1200}
              rows={3}
              placeholder="Tell us how we could improve your experience..."
              value={form.improvement}
              onChange={(event) =>
                updateForm("improvement", event.target.value)
              }
            />
          </section>

          {/* Problem reporting */}
          <section
            className="form-card"
            aria-labelledby="problem-label"
          >
            <div className="section-heading-row">
              <div>
                <p className="section-kicker">
                  04 / IF SOMETHING WENT WRONG
                </p>

                <h2 id="problem-label">
                  Did you experience any problem?
                </h2>
              </div>

              <span className="optional-note">Optional</span>
            </div>

            <ChoiceGroup
              label="Did you experience a problem during your stay?"
              value={
                form.experiencedProblem === null
                  ? null
                  : form.experiencedProblem
                    ? "yes"
                    : "no"
              }
              onChange={(value) => {
                const yes = value === "yes";

                setForm((current) => ({
                  ...current,
                  experiencedProblem: yes,
                  problemDescription: yes
                    ? current.problemDescription
                    : "",
                  problemResolved: yes
                    ? current.problemResolved
                    : null,
                }));
              }}
              options={[
                { value: "no", label: "No" },
                { value: "yes", label: "Yes" },
              ]}
            />

            {form.experiencedProblem && (
              <div className="problem-details">
                <label
                  className="field-label"
                  htmlFor="problem-description"
                >
                  What happened?
                </label>

                <textarea
                  id="problem-description"
                  className="feedback-textarea"
                  maxLength={1200}
                  rows={3}
                  placeholder="A few details will help us understand..."
                  value={form.problemDescription}
                  onChange={(event) =>
                    updateForm(
                      "problemDescription",
                      event.target.value
                    )
                  }
                />

                <div className="field-label field-label-spaced">
                  Was the issue resolved?
                </div>

                <ChoiceGroup<ResolutionChoice>
                  label="Was the issue resolved?"
                  value={form.problemResolved}
                  onChange={(value) =>
                    updateForm("problemResolved", value)
                  }
                  options={[
                    { value: "yes", label: "Yes" },
                    { value: "partially", label: "Partially" },
                    { value: "no", label: "No" },
                  ]}
                />
              </div>
            )}
          </section>

          {/* Return intention and recommendation */}
          <section
            className="form-card"
            aria-labelledby="return-label"
          >
            <div className="section-heading-row">
              <div>
                <p className="section-kicker">
                  05 / UNTIL NEXT TIME
                </p>

                <h2 id="return-label">
                  We hope to see you again
                </h2>
              </div>

              <span className="optional-note">Optional</span>
            </div>

            <div className="question-block">
              <div className="field-label">
                Would you stay with us again?
              </div>

              <ChoiceGroup<ReturnChoice>
                label="Would you stay with us again?"
                value={form.wouldReturn}
                onChange={(value) =>
                  updateForm("wouldReturn", value)
                }
                options={[
                  { value: "definitely", label: "Definitely" },
                  { value: "probably", label: "Probably" },
                  { value: "not_sure", label: "Not sure" },
                  { value: "probably_not", label: "Probably not" },
                ]}
              />
            </div>

            <div className="question-block recommendation-block">
              <div className="field-label">
                How likely are you to recommend us?
              </div>

              <div
                className="recommendation-scale"
                role="group"
                aria-label="Recommendation score, 0 to 10"
              >
                {Array.from({ length: 11 }, (_, score) => (
                  <button
                    type="button"
                    key={score}
                    className={`scale-button${
                      form.recommendation === score
                        ? " is-selected"
                        : ""
                    }`}
                    aria-pressed={form.recommendation === score}
                    aria-label={`${score} out of 10`}
                    onClick={() =>
                      updateForm("recommendation", score)
                    }
                  >
                    {score}
                  </button>
                ))}
              </div>

              <div className="scale-ends">
                <span>0 · Not at all likely</span>
                <span>10 · Extremely likely</span>
              </div>
            </div>
          </section>

          {/* Follow-up contact details */}
          <section
            className="form-card contact-card"
            aria-labelledby="contact-label"
          >
            <div className="section-heading-row">
              <div>
                <p className="section-kicker">
                  06 / ONLY IF YOU'D LIKE
                </p>

                <h2 id="contact-label">
                  Would you like us to follow up?
                </h2>
              </div>

              <span className="optional-note">Optional</span>
            </div>

            <ChoiceGroup
              label="Would you like us to contact you about your feedback?"
              value={
                form.followUp === null
                  ? null
                  : form.followUp
                    ? "yes"
                    : "no"
              }
              onChange={(value) =>
                updateForm("followUp", value === "yes")
              }
              options={[
                { value: "no", label: "No, thank you" },
                { value: "yes", label: "Yes, please" },
              ]}
            />

            {form.followUp && (
              <div className="contact-fields">
                <div className="contact-field">
                  <label
                    className="field-label"
                    htmlFor="guest-name"
                  >
                    Name
                  </label>

                  <input
                    id="guest-name"
                    className="feedback-input"
                    maxLength={100}
                    autoComplete="name"
                    placeholder="Your name"
                    value={form.guestName}
                    onChange={(event) =>
                      updateForm("guestName", event.target.value)
                    }
                  />
                </div>

                <div className="contact-field">
                  <label
                    className="field-label"
                    htmlFor="guest-phone"
                  >
                    Phone number
                  </label>

                  <input
                    id="guest-phone"
                    className="feedback-input"
                    type="tel"
                    maxLength={24}
                    autoComplete="tel"
                    placeholder="Your phone number"
                    value={form.guestPhone}
                    onChange={(event) =>
                      updateForm("guestPhone", event.target.value)
                    }
                  />
                </div>

                <div className="contact-field contact-field-wide">
                  <label
                    className="field-label"
                    htmlFor="guest-email"
                  >
                    Email address
                  </label>

                  <input
                    id="guest-email"
                    className="feedback-input"
                    type="email"
                    maxLength={255}
                    autoComplete="email"
                    placeholder="Your email address"
                    value={form.guestEmail}
                    onChange={(event) =>
                      updateForm("guestEmail", event.target.value)
                    }
                  />
                </div>

                <p className="privacy-note">
                  Your contact details are used only to follow up
                  about your feedback. Please provide a phone
                  number or email address.
                </p>
              </div>
            )}
          </section>

          {message && (
            <p className="form-alert" role="alert">
              {message}
            </p>
          )}

          <div className="submit-area">
            <button
              type="submit"
              className="primary-button submit-button"
              disabled={submitting}
            >
              {submitting
                ? "Sending your feedback…"
                : "Submit feedback"}

              {!submitting && (
                <span aria-hidden="true">→</span>
              )}
            </button>

            <p>
              Your answers are shared privately with our hotel team.
            </p>
          </div>
        </form>

        <p className="feedback-footer">
          Thank you for choosing Seamless Hotels and Apartments.
        </p>
      </div>
    </main>
  );
}

function StarRating({
  label,
  value,
  onChange,
  large = false,
  compact = false,
}: {
  label: string;
  value: number | null;
  onChange: (value: number) => void;
  large?: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={`star-rating${
        large ? " star-rating-large" : ""
      }${compact ? " star-rating-compact" : ""}`}
      role="group"
      aria-label={label}
    >
      {Array.from({ length: 5 }, (_, index) => {
        const rating = index + 1;

        return (
          <button
            type="button"
            key={rating}
            className={`star-button${
              value !== null && rating <= value
                ? " is-filled"
                : ""
            }`}
            aria-label={`${label}: ${rating} ${
              rating === 1 ? "star" : "stars"
            }`}
            aria-pressed={value === rating}
            onClick={() => onChange(rating)}
          >
            <span aria-hidden="true">★</span>
          </button>
        );
      })}
    </div>
  );
}

function ChoiceGroup<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T | null;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div
      className="choice-group"
      role="group"
      aria-label={label}
    >
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          className={`choice-button${
            value === option.value ? " is-selected" : ""
          }`}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}