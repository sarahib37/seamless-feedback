
import { NextRequest, NextResponse } from "next/server";
import {
  adminAuth,
  adminDb,
} from "@/lib/firebase-admin";
import { SESSION_COOKIE_NAME } from "@/lib/admin-auth";

const SESSION_DURATION = 5 * 24 * 60 * 60 * 1000;

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");

  return !origin || origin === new URL(request.url).origin;
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request)) {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 }
      );
    }

    const { idToken } = await request.json();

    if (typeof idToken !== "string" || !idToken) {
      return NextResponse.json(
        { error: "A valid ID token is required." },
        { status: 400 }
      );
    }

    const decodedToken = await adminAuth.verifyIdToken(
      idToken,
      true
    );

    // Only authorised staff can create admin sessions.
    const adminDoc = await adminDb
      .collection("admins")
      .doc(decodedToken.uid)
      .get();

    if (!adminDoc.exists || adminDoc.data()?.active !== true) {
      return NextResponse.json(
        { error: "You are not authorised to access the admin dashboard." },
        { status: 403 }
      );
    }

    const sessionCookie = await adminAuth.createSessionCookie(
      idToken,
      { expiresIn: SESSION_DURATION }
    );

    const response = NextResponse.json({
      success: true,
      user: {
        uid: decodedToken.uid,
        email: decodedToken.email ?? null,
        name: decodedToken.name ?? null,
      },
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: sessionCookie,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION / 1000,
    });

    return response;
  } catch (error) {
    console.error("Session creation error:", error);

    return NextResponse.json(
      { error: "Unable to create an authenticated session." },
      { status: 401 }
    );
  }
}

export async function GET(request: NextRequest) {
  const sessionCookie = request.cookies.get(
    SESSION_COOKIE_NAME
  )?.value;

  if (!sessionCookie) {
    return NextResponse.json(
      { authenticated: false },
      { status: 401 }
    );
  }

  try {
    const decodedToken = await adminAuth.verifySessionCookie(
      sessionCookie,
      true
    );

    const adminDoc = await adminDb
      .collection("admins")
      .doc(decodedToken.uid)
      .get();

    if (!adminDoc.exists || adminDoc.data()?.active !== true) {
      return NextResponse.json(
        { authenticated: false },
        { status: 403 }
      );
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        uid: decodedToken.uid,
        email: decodedToken.email ?? null,
        name: decodedToken.name ?? null,
        role: adminDoc.data()?.role ?? "admin",
      },
    });
  } catch {
    return NextResponse.json(
      { authenticated: false },
      { status: 401 }
    );
  }
}
