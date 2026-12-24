import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { SESSION_COOKIE_NAME } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const categories = [
  { key: "cleanliness_rating", label: "Room cleanliness" },
  { key: "comfort_rating", label: "Room comfort" },
  { key: "staff_service_rating", label: "Staff service" },
  { key: "checkin_checkout_rating", label: "Check-in / Check-out" },
  { key: "facilities_rating", label: "Facilities" },
  { key: "value_rating", label: "Value for money" },
] as const;

async function isApprovedAdmin(request: NextRequest): Promise<boolean> {
  const cookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!cookie) return false;

  try {
    const decoded = await adminAuth.verifySessionCookie(cookie, true);
    const doc = await adminDb.collection("admins").doc(decoded.uid).get();

    if (!doc.exists) return false;

    const admin = doc.data();

    return typeof admin?.access === "boolean"
      ? admin.access
      : admin?.active === true;
  } catch {
    return false;
  }
}

function numericValue(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") {
    return null;
  }

  if (typeof value === "string" && !value.trim()) return null;

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function average(values: number[]): number | null {
  if (!values.length) return null;

  return (
    Math.round(
      (values.reduce((sum, value) => sum + value, 0) / values.length) * 100
    ) / 100
  );
}

function getDate(value: unknown): Date | null {
  if (!value) return null;

  if (
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate();
  }

  if (value instanceof Date) return value;

  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

function weekStart(date: Date): string {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));

  return start.toISOString().slice(0, 10);
}

export async function GET(request: NextRequest) {
  try {
    if (!(await isApprovedAdmin(request))) {
      return NextResponse.json(
        { error: "Unauthorized or access not approved." },
        { status: 401 }
      );
    }

    const snapshot = await adminDb.collection("guest_feedback").get();
    const records = snapshot.docs.map((doc) => doc.data());

    const overallRatings: number[] = [];
    const recommendationScores: number[] = [];
    const weeklyRatings: Record<string, number[]> = {};

    let returnYes = 0;
    let returnAnswered = 0;
    let needsAttention = 0;

    for (const record of records) {
      const overall = numericValue(record.overall_rating);
      const recommendation = numericValue(record.recommendation_score);

      if (overall !== null) overallRatings.push(overall);
      if (recommendation !== null) recommendationScores.push(recommendation);

      if (
        ["definitely", "probably", "not_sure", "probably_not"].includes(
          record.would_return
        )
      ) {
        returnAnswered++;

        if (
          record.would_return === "definitely" ||
          record.would_return === "probably"
        ) {
          returnYes++;
        }
      }

      if (record.needs_attention === true) needsAttention++;

      const date = getDate(record.created_at);

      if (date && overall !== null) {
        const week = weekStart(date);
        (weeklyRatings[week] ??= []).push(overall);
      }
    }

    const categoryAverages = categories.flatMap(({ key, label }) => {
      const values = records
        .map((record) => numericValue(record[key]))
        .filter((value): value is number => value !== null);

      const rating = average(values);

      return rating === null
        ? []
        : [{ category: label, average_rating: rating }];
    });

    const trends = Object.entries(weeklyRatings)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([week, ratings]) => ({
        week_start: week,
        average_rating: average(ratings)!,
      }));

    return NextResponse.json(
      {
        summary: {
          total_feedback: records.length,
          average_overall_rating: average(overallRatings),
          average_recommendation_score: average(recommendationScores),
          would_return_percent: returnAnswered
            ? Math.round((returnYes / returnAnswered) * 100)
            : 0,
          needs_attention_count: needsAttention,
        },
        categories: categoryAverages,
        trends,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to load admin overview:", error);

    return NextResponse.json(
      { error: "Failed to load dashboard overview." },
      { status: 500 }
    );
  }
}