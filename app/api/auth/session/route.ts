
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

// Supports existing admin records while making access the
// explicit approval field for new records.
function hasAccess(data: FirebaseFirestore.DocumentData) {
  if (typeof data.access === "boolean") {
    return data.access === true;
  }

  // Backwards compatibility for existing admin documents.
  return data.active === true;
}

function clearSessionCookie(response: NextResponse) {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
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

    // Verify the Firebase ID token.
    const decodedToken = await adminAuth.verifyIdToken(
      idToken,
      true
    );

    const adminRef = adminDb
      .collection("admins")
      .doc(decodedToken.uid);

    // Create a pending staff record if this is their first sign-in.
    const accessGranted = await adminDb.runTransaction(
      async (transaction) => {
        const adminDoc = await transaction.get(adminRef);

        if (!adminDoc.exists) {
          transaction.create(adminRef, {
            uid: decodedToken.uid,
            email: decodedToken.email ?? null,
            displayName: decodedToken.name ?? null,
            role: "staff",
            access: false,
            active: false,
            createdAt:
              new Date(),
          });

          return false;
        }

        const adminData = adminDoc.data();

        return adminData ? hasAccess(adminData) : false;
      }
    );

    // Do not create a session for pending or unapproved staff.
    if (!accessGranted) {
      const response = NextResponse.json(
        {
          code: "ACCESS_PENDING",
          error:
            "Your access request has been received and is awaiting administrator approval.",
        },
        { status: 403 }
      );

      return clearSessionCookie(response);
    }

    // Only approved staff can create an authenticated session.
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

    const adminData = adminDoc.data();

    if (!adminDoc.exists || !adminData || !hasAccess(adminData)) {
      return clearSessionCookie(
        NextResponse.json(
          { authenticated: false },
          { status: 403 }
        )
      );
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        uid: decodedToken.uid,
        email: decodedToken.email ?? null,
        name: decodedToken.name ?? null,
        role: adminData.role ?? "staff",
      },
    });
  } catch {
    return clearSessionCookie(
      NextResponse.json(
        { authenticated: false },
        { status: 401 }
      )
    );
  }
}

// Clear the server-side session cookie on sign-out.
export async function DELETE(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  return clearSessionCookie(
    NextResponse.json({ success: true })
  );
}
