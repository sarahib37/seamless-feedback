import { NextRequest, NextResponse } from "next/server";
import { FieldPath } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { SESSION_COOKIE_NAME } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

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

function serializeValue(value: unknown): unknown {
  if (value === undefined || value === null) return null;

  if (value instanceof Date) return value.toISOString();

  if (
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().toISOString();
  }

  if (Array.isArray(value)) return value.map(serializeValue);

  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        serializeValue(item),
      ])
    );
  }

  return value;
}

export async function GET(request: NextRequest) {
  try {
    if (!(await isApprovedAdmin(request))) {
      return NextResponse.json(
        { error: "Unauthorized or access not approved." },
        { status: 401 }
      );
    }

    const params = request.nextUrl.searchParams;

    const q = params.get("q")?.trim().toLowerCase() ?? "";
    const rating = params.get("rating");
    const status = params.get("status");
    const source = params.get("source");
    const attention = params.get("attention");
    const from = params.get("from");
    const to = params.get("to");
    const cursor = params.get("cursor");

    const collection = adminDb.collection("guest_feedback");

    let query = collection
      .orderBy("created_at", "desc")
      .orderBy(FieldPath.documentId(), "desc");

    if (cursor) {
      if (cursor.includes("/")) {
        return NextResponse.json(
          { error: "Invalid pagination cursor." },
          { status: 400 }
        );
      }

      const cursorDoc = await collection.doc(cursor).get();

      if (!cursorDoc.exists) {
        return NextResponse.json(
          { error: "Invalid pagination cursor." },
          { status: 400 }
        );
      }

      query = query.startAfter(cursorDoc);
    }

    // Apply filters before selecting the page. This supports
    // case-insensitive text search across multiple fields.
    const snapshot = await query.get();

    const records = snapshot.docs
      .map((doc) => ({
        ...(serializeValue(doc.data()) as Record<string, unknown>),
        id: doc.id,
      }))
      .filter((record: Record<string, unknown>) => {
        if (rating && String(record.overall_rating) !== rating) return false;
        if (status && record.status !== status) return false;
        if (source && record.source !== source) return false;

        if (
          attention === "true" &&
          record.needs_attention !== true
        ) return false;

        if (
          attention === "false" &&
          record.needs_attention !== false
        ) return false;

        const createdAt =
          typeof record.created_at === "string"
            ? record.created_at
            : "";

        const date = createdAt.slice(0, 10);

        if (from && (!date || date < from)) return false;
        if (to && (!date || date > to)) return false;

        if (q) {
          const searchable = [
            record.guest_name,
            record.guest_email,
            record.guest_phone,
            record.enjoyed_most,
            record.improvement_feedback,
            record.problem_description,
            record.source,
            record.status,
          ]
            .filter((value) => value != null)
            .join(" ")
            .toLowerCase();

          if (!searchable.includes(q)) return false;
        }

        return true;
      });

    const hasMore = records.length > PAGE_SIZE;
    const feedback = records.slice(0, PAGE_SIZE);

    const nextCursor =
      hasMore && feedback.length
        ? feedback[feedback.length - 1].id
        : null;

    return NextResponse.json(
      {
        feedback,
        pageSize: PAGE_SIZE,
        hasMore,
        nextCursor,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to load guest feedback:", error);

    return NextResponse.json(
      { error: "Failed to load guest feedback." },
      { status: 500 }
    );
  }
}