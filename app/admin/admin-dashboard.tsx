
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  getAdminOverview,
  getFeedbackList,
  type AdminOverview,
  type FeedbackRecord,
  type FeedbackList,
} from "@/lib/admin-feedback";

export default function AdminDashboard() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [feedback, setFeedback] = useState<FeedbackList | null>(null);
  const [openResponse, setOpenResponse] = useState<FeedbackRecord | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError(null);

        const [overviewData, feedbackData] = await Promise.all([
            getAdminOverview(),
            getFeedbackList(),
          ]);

        if (!active) return;

        setOverview(overviewData);
        setFeedback(feedbackData);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load guest feedback."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  async function handleLoadMore() {
    if (!feedback?.nextCursor || loadingMore) return;
  
    try {
      setLoadingMore(true);
  
      const nextPage = await getFeedbackList({
        cursor: feedback.nextCursor,
      });
  
      setFeedback((current) => {
        if (!current) return nextPage;
  
        return {
          ...current,
          rows: [...current.rows, ...nextPage.rows],
          hasMore: nextPage.hasMore,
          nextCursor: nextPage.nextCursor,
        };
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load more feedback."
      );
    } finally {
      setLoadingMore(false);
    }
  }

  if (loading) {
    return (
      <main className="admin-page">
        <p>Loading guest feedback…</p>
      </main>
    );
  }

  if (error || !overview || !feedback) {
    return (
      <main className="admin-page">
        <h1 className="display-heading">
          Feedback could not be loaded
        </h1>

        <p className="admin-subtitle">
          {error || "Please refresh and try again."}
        </p>

        <button
          type="button"
          className="filter-action"
          onClick={() => window.location.reload()}
        >
          Refresh page
        </button>
      </main>
    );
  }

  const summary = overview.summary;

  return (
    <main className="admin-page">
      <div className="admin-heading">
        <div>
          <p className="eyebrow">SEAMLESS · TEAM ACCESS</p>

          <h1 className="display-heading">Guest feedback</h1>

          <p className="admin-subtitle">
            A clear view of how every stay is remembered.
          </p>
        </div>

        <Link href="/feedback" className="filter-action">
          Open guest form
        </Link>
      </div>

      {/* Dashboard metrics */}
      <section className="metric-grid" aria-label="Feedback summary">
        <Metric
          label="Total feedback"
          value={String(summary?.total_feedback ?? 0)}
        />

        <Metric
          label="Average rating"
          value={formatScore(summary?.average_overall_rating)}
          unit="/ 5"
        />

        <Metric
          label="Recommendation"
          value={formatScore(summary?.average_recommendation_score)}
          unit="/ 10"
        />

        <Metric
          label="Would return"
          value={`${Math.round(
            Number(summary?.would_return_percent ?? 0)
          )}%`}
        />

        <Metric
          label="Needs attention"
          value={String(summary?.needs_attention_count ?? 0)}
          attention
        />
      </section>

      {/* Rating analytics */}
      <section className="analytics-grid" aria-label="Rating analytics">
        <div className="analytics-card">
          <h2 className="panel-title">Rating by experience</h2>

          <p className="panel-subtitle">
            Average guest rating across each part of the stay
          </p>

          {overview.categories.length ? (
            <div className="category-bars">
              {overview.categories.map((category) => {
                const average = Number(category.average_rating ?? 0);

                return (
                  <div
                    className="category-bar-row"
                    key={category.category}
                  >
                    <span className="category-bar-label">
                      {category.category}
                    </span>

                    <div
                      className="category-bar-track"
                      aria-hidden="true"
                    >
                      <div
                        className="category-bar-fill"
                        style={{
                          width: `${Math.min(
                            100,
                            (average / 5) * 100
                          )}%`,
                        }}
                      />
                    </div>

                    <span className="category-bar-value">
                      {average.toFixed(1)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="empty-chart">
              Category ratings will appear when guests share their
              experience.
            </p>
          )}
        </div>

        <div className="analytics-card">
          <h2 className="panel-title">Recent weeks</h2>

          <p className="panel-subtitle">
            Weekly average overall rating · out of 5
          </p>

          {overview.trends.length ? (
            <div
              className="trend-chart"
              role="img"
              aria-label="Average guest rating by week"
            >
              {overview.trends.map((week) => {
                const average = Number(week.average_rating ?? 0);

                return (
                  <div
                    className="trend-column"
                    key={week.week_start}
                    title={`${average.toFixed(1)} out of 5`}
                  >
                    <span className="trend-value">
                      {average.toFixed(1)}
                    </span>

                    <div className="trend-bar-wrap">
                      <div
                        className="trend-bar"
                        style={{
                          height: `${Math.max(
                            4,
                            (average / 5) * 100
                          )}%`,
                        }}
                      />
                    </div>

                    <span className="trend-label">
                      {formatWeek(week.week_start)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="empty-chart">
              Weekly trends will appear as feedback arrives.
            </p>
          )}
        </div>
      </section>

      {/* Latest feedback */}
      <section
        className="responses-card"
        aria-labelledby="responses-title"
      >
        <div className="responses-heading">
          <div>
            <h2 className="panel-title" id="responses-title">
              Latest responses
            </h2>

            <p className="responses-count">
            Showing {feedback.rows.length} responses
            </p>
          </div>
        </div>

        <div className="feedback-list-header" aria-hidden="true">
          <span>Guest</span>
          <span>Overall</span>
          <span>Staff</span>
          <span>Recommend</span>
          <span>Source</span>
          <span>Status</span>
        </div>

        <div className="feedback-list">
          {feedback.rows.length ? (
            feedback.rows.map((row) => (
              <button
                className="feedback-list-row"
                type="button"
                key={row.id}
                aria-label={`Open feedback from ${guestLabel(
                  row
                )}, ${formatDate(row.created_at)}`}
                onClick={() => setOpenResponse(row)}
              >
                <span className="feedback-row-guest">
                  <span className="feedback-row-name">
                    {guestLabel(row)}
                  </span>

                  <span className="feedback-row-date">
                    {formatDate(row.created_at)}
                  </span>
                </span>

                <span className="feedback-row-rating">
                  <strong>{row.overall_rating}</strong> / 5
                </span>

                <span className="feedback-row-muted">
                  {row.staff_service_rating == null
                    ? "—"
                    : `${row.staff_service_rating} / 5`}
                </span>

                <span className="feedback-row-muted">
                  {row.recommendation_score == null
                    ? "—"
                    : `${row.recommendation_score} / 10`}
                </span>

                <span className="source-badge">
                  {row.source || "Untracked"}
                </span>

                <span className="feedback-row-status">
                  {row.needs_attention && (
                    <span className="attention-badge">
                      Needs attention
                    </span>
                  )}

                  <span
                    className={`status-badge status-${row.status.replaceAll(
                      "_",
                      "-"
                    )}`}
                  >
                    {formatStatus(row.status)}
                  </span>
                </span>
              </button>
            ))
          ) : (
            <p className="list-empty">
              No guest feedback has been submitted yet.
            </p>
          )}
        </div>

        {feedback.hasMore && (
  <button
    type="button"
    className="filter-action"
    onClick={handleLoadMore}
    disabled={loadingMore}
  >
    {loadingMore ? "Loading…" : "Load more responses"}
  </button>
)}
      </section>

      <FeedbackDialog
        response={openResponse}
        onClose={() => setOpenResponse(null)}
      />
    </main>
  );
}

/* Feedback detail dialog */

function FeedbackDialog({
  response,
  onClose,
}: {
  response: FeedbackRecord | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (response && !dialog.open) {
      dialog.showModal();
    }

    if (!response && dialog.open) {
      dialog.close();
    }
  }, [response]);

  const ratings: [string, number | null, number][] = response
    ? [
        ["Overall", response.overall_rating, 5],
        ["Room cleanliness", response.cleanliness_rating, 5],
        ["Room comfort", response.comfort_rating, 5],
        ["Staff & service", response.staff_service_rating, 5],
        ["Check-in / check-out", response.checkin_checkout_rating, 5],
        ["Facilities", response.facilities_rating, 5],
        ["Value for money", response.value_rating, 5],
        ["Would recommend", response.recommendation_score, 10],
      ]
    : [];

  const contact = response
    ? [response.guest_email, response.guest_phone]
        .filter(Boolean)
        .join(" · ")
    : "";

  return (
    <dialog
      ref={dialogRef}
      className="feedback-dialog"
      aria-labelledby="feedback-dialog-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      {response && (
        <div className="dialog-content">
          <div className="dialog-header">
            <div>
              <h2
                className="dialog-title"
                id="feedback-dialog-title"
              >
                {guestLabel(response)}
              </h2>

              <p className="dialog-meta">
                {formatDate(response.created_at)} ·{" "}
                {response.source || "Untracked"} ·{" "}
                {formatStatus(response.status)}
                {response.needs_attention
                  ? " · Needs attention"
                  : ""}
              </p>
            </div>

            <button
              className="dialog-close"
              type="button"
              aria-label="Close feedback"
              onClick={onClose}
            >
              ×
            </button>
          </div>

          <div className="dialog-body">
            <div className="dialog-rating-grid">
              {ratings.map(([label, value, outOf]) => (
                <div className="dialog-rating" key={label}>
                  <div className="dialog-rating-label">
                    {label}
                  </div>

                  <div className="dialog-rating-value">
                    {value == null ? "—" : `${value} / ${outOf}`}
                  </div>
                </div>
              ))}
            </div>

            <DialogSection
              title="What they enjoyed most"
              text={response.enjoyed_most}
            />

            <DialogSection
              title="What we could improve"
              text={response.improvement_feedback}
            />

            <DialogSection
              title="Problem during the stay"
              text={
                response.experienced_problem == null
                  ? null
                  : response.experienced_problem
                    ? response.problem_description ||
                      "The guest reported a problem but gave no details."
                    : "No problem reported."
              }
            />

            {response.experienced_problem && (
              <DialogSection
                title="Was it resolved?"
                text={formatAnswer(response.problem_resolved)}
              />
            )}

            <DialogSection
              title="Would stay again"
              text={formatAnswer(response.would_return)}
            />

            <DialogSection
              title="Contact details"
              text={contact || null}
            />

            <DialogSection
              title="Asked to be contacted"
              text={response.follow_up_requested ? "Yes" : "No"}
            />
          </div>
        </div>
      )}
    </dialog>
  );
}

/* Reusable components */

function DialogSection({
  title,
  text,
}: {
  title: string;
  text: string | null;
}) {
  return (
    <div className="dialog-section">
      <h3>{title}</h3>
      <p>{text || "Not answered"}</p>
    </div>
  );
}

function Metric({
  label,
  value,
  unit,
  attention = false,
}: {
  label: string;
  value: string;
  unit?: string;
  attention?: boolean;
}) {
  return (
    <article
      className={`metric-card${attention ? " metric-attention" : ""}`}
    >
      <div className="metric-label">{label}</div>

      <div className="metric-value">
        {value}
        {unit && <span className="metric-unit">{unit}</span>}
      </div>
    </article>
  );
}

/* Formatting helpers */

function guestLabel(row: FeedbackRecord) {
  return row.guest_name || row.guest_email || "Guest response";
}

function formatAnswer(value: string | null) {
  if (!value) return null;

  const text = value.replaceAll("_", " ");

  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatScore(value: number | null | undefined) {
  return value == null ? "—" : Number(value).toFixed(1);
}

function formatStatus(status: string) {
  return status === "follow_up_required"
    ? "Follow-up required"
    : status.charAt(0).toUpperCase() + status.slice(1);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(new Date(value));
}

function formatWeek(value: string | null) {
  return value
    ? new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
      }).format(new Date(`${value}T00:00:00`))
    : "—";
}
