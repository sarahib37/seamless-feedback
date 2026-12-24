
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import { feedbackSchema } from "@/lib/feedback-schema";
import { calculateNeedsAttention } from "@/lib/feedback-utils";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = feedbackSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          error: "Please check your feedback and try again.",
          details: result.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const feedback = result.data;

    const source =
      feedback.source
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, 80) || "website";

    const record = {
      ...feedback,
      source,
      status: "new",
      needs_attention: calculateNeedsAttention(feedback),
      created_at: FieldValue.serverTimestamp(),
      updated_at: FieldValue.serverTimestamp(),
    };

    const docRef = await adminDb
      .collection("guest_feedback")
      .add(record);

    return NextResponse.json(
      {
        success: true,
        id: docRef.id,
        message: "Thank you for sharing your feedback.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Feedback submission error:", error);

    return NextResponse.json(
      { error: "Unable to submit feedback. Please try again." },
      { status: 500 }
    );
  }
}
