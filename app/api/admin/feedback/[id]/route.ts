
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import { getAdminUser } from "@/lib/admin-auth";
import {
  serializeFeedback,
  calculateNeedsAttention,
} from "@/lib/feedback-utils";
import {
  feedbackStatusSchema,
} from "@/lib/feedback-schema";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  const admin = await getAdminUser(request);

  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorised." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;

    const doc = await adminDb
      .collection("guest_feedback")
      .doc(id)
      .get();

    if (!doc.exists) {
      return NextResponse.json(
        { error: "Feedback not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      feedback: serializeFeedback(doc.data()!, doc.id),
    });
  } catch (error) {
    console.error("Feedback detail error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve this feedback." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  const admin = await getAdminUser(request);

  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorised." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const result = feedbackStatusSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid feedback status." },
        { status: 400 }
      );
    }

    const docRef = adminDb
      .collection("guest_feedback")
      .doc(id);

    const doc = await docRef.get();

    if (!doc.exists) {
      return NextResponse.json(
        { error: "Feedback not found." },
        { status: 404 }
      );
    }

    const current = doc.data()!;

    const updated = {
      status: result.data.status,
      updated_at: FieldValue.serverTimestamp(),
    };

    await docRef.update(updated);

    return NextResponse.json({
      success: true,
      feedback: {
        ...serializeFeedback(
          {
            ...current,
            ...updated,
            updated_at: new Date().toISOString(),
          },
          id
        ),
      },
    });
  } catch (error) {
    console.error("Feedback update error:", error);

    return NextResponse.json(
      { error: "Unable to update feedback." },
      { status: 500 }
    );
  }
}
