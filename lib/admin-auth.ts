
import "server-only";

import { NextRequest } from "next/server";
import { DecodedIdToken } from "firebase-admin/auth";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

export const SESSION_COOKIE_NAME = "__session";

export async function getAdminUser(request: NextRequest) {
  const sessionCookie = request.cookies.get(
    SESSION_COOKIE_NAME
  )?.value;

  if (!sessionCookie) {
    return null;
  }

  try {
    const decodedToken: DecodedIdToken =
      await adminAuth.verifySessionCookie(sessionCookie, true);

    const adminDoc = await adminDb
      .collection("admins")
      .doc(decodedToken.uid)
      .get();

    if (!adminDoc.exists || adminDoc.data()?.active !== true) {
      return null;
    }

    return {
      uid: decodedToken.uid,
      email: decodedToken.email ?? null,
      name: decodedToken.name ?? null,
      role: adminDoc.data()?.role ?? "admin",
    };
  } catch {
    return null;
  }
}
