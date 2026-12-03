import { NextRequest, NextResponse } from "next/server";
import { createOAuthState, googleOAuthStateCookie } from "@/lib/integrations/google-oauth/state";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
}

export async function POST(request: NextRequest) {
  if (process.env.VERCEL_ENV !== "preview") {
    return NextResponse.json({ error: "Google account recovery is restricted to Preview deployments." }, { status: 404 });
  }

  const host = request.headers.get("host") ?? "";
  const origin = request.headers.get("origin") ?? "";
  const redirectUri = required("GOOGLE_OAUTH_REDIRECT_URI");
  const redirectHost = new URL(redirectUri).host;
  if (!origin || new URL(origin).host !== host || host !== redirectHost) {
    return NextResponse.json({ error: "Open the configured Preview recovery address and try again." }, {
      status: 403,
      headers: { "Cache-Control": "private, no-store" }
    });
  }

  required("GOOGLE_OAUTH_OWNER_EMAIL");
  const { state, challenge, cookieValue } = createOAuthState();
  const params = new URLSearchParams({
    client_id: required("GOOGLE_OAUTH_CLIENT_ID"),
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.file",
    access_type: "offline",
    prompt: "consent select_account",
    include_granted_scopes: "true",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256"
  });

  const response = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, 303);
  response.cookies.set(googleOAuthStateCookie.name, cookieValue, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/api/integrations/google/oauth",
    maxAge: googleOAuthStateCookie.maxAge
  });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
