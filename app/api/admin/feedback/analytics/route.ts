
import { NextRequest, NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import { getAdminUser } from "@/lib/admin-auth";

type FeedbackData = Record<string, unknown>;

const categories = [
  { key: "cleanliness_rating", label: "Cleanliness" },
  { key: "comfort_rating", label: "Comfort" },
  { key: "staff_service_rating", label: "Staff service" },
  { key: "checkin_checkout_rating", label: "Check-in / check-out" },
  { key: "facilities_rating", label: "Facilities" },
  { key: "value_rating", label: "Value for money" },
] as const;

function getDate(value: unknown): Date | null {
  if (value instanceof Timestamp) {
    return value.toDate();
  }

  if (value instanceof Date) {
    return value;
  }

  if (typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

function getWeekStart(date: Date): Date {
  const result = new Date(date);
  result.setUTCHours(0, 0, 0, 0);

  const day = result.getUTCDay();
  result.setUTCDate(result.getUTCDate() - ((day + 6) % 7));

  return result;
}

function isValidRating(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 1 &&
    value <= 5
  );
}

export async function GET(request: NextRequest) {
  const admin = await getAdminUser(request);

  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorised." },
      { status: 401 }
    );
  }

  try {
    const snapshot = await adminDb
      .collection("guest_feedback")
      .get();

    const records: FeedbackData[] = snapshot.docs.map(
      (doc) => doc.data() as FeedbackData
    );

    const total = records.length;

    const overallRatings = records
      .map((item) => item.overall_rating)
      .filter(isValidRating);

    const averageRating = overallRatings.length
      ? overallRatings.reduce((sum, value) => sum + value, 0) /
        overallRatings.length
      : 0;

    const recommendationRecords = records
      .map((item) => item.recommendation_score)
      .filter(
        (value): value is number =>
          typeof value === "number" && Number.isFinite(value)
      );

    const averageRecommendation = recommendationRecords.length
      ? recommendationRecords.reduce(
          (sum, value) => sum + value,
          0
        ) / recommendationRecords.length
      : 0;

    const returnRecords = records.filter(
      (item) => typeof item.would_return === "string"
    );

    const positiveReturns = returnRecords.filter(
      (item) =>
        item.would_return === "definitely" ||
        item.would_return === "probably"
    ).length;

    const returnPercentage = returnRecords.length
      ? (positiveReturns / returnRecords.length) * 100
      : 0;

    const attentionCount = records.filter(
      (item) => item.needs_attention === true
    ).length;

    const categoryAverages = categories.map((category) => {
      const values = records
        .map((item) => item[category.key])
        .filter(isValidRating);

      const average = values.length
        ? values.reduce((sum, value) => sum + value, 0) /
          values.length
        : 0;

      return {
        category: category.label,
        key: category.key,
        average: Number(average.toFixed(2)),
        count: values.length,
      };
    });

    const weeklyMap = new Map<
      string,
      { total: number; count: number }
    >();

    for (const record of records) {
      const date = getDate(record.created_at);
      const rating = record.overall_rating;

      if (!date || !isValidRating(rating)) {
        continue;
      }

      const week = getWeekStart(date);
      const key = week.toISOString().slice(0, 10);

      const current = weeklyMap.get(key) ?? {
        total: 0,
        count: 0,
      };

      current.total += rating;
      current.count += 1;

      weeklyMap.set(key, current);
    }

    const weeklyTrends = Array.from(weeklyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-10)
      .map(([week, value]) => ({
        week,
        average: Number(
          (value.total / value.count).toFixed(2)
        ),
        count: value.count,
      }));

    return NextResponse.json({
      summary: {
        total_feedback: total,
        average_rating: Number(averageRating.toFixed(2)),
        average_recommendation: Number(
          averageRecommendation.toFixed(2)
        ),
        would_return_percentage: Number(
          returnPercentage.toFixed(1)
        ),
        needs_attention: attentionCount,
      },
      categories: categoryAverages,
      weekly_trends: weeklyTrends,
    });
  } catch (error) {
    console.error("Feedback analytics error:", error);

    return NextResponse.json(
      { error: "Unable to load feedback analytics." },
      { status: 500 }
    );
  }
}
