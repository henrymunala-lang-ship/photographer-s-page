import { NextRequest, NextResponse } from "next/server";
import { googleOAuthStateCookie, verifyOAuthState } from "@/lib/integrations/google-oauth/state";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TokenResponse = { access_token?: string; refresh_token?: string; scope?: string };
type GoogleUser = { email?: string; email_verified?: boolean };

function htmlPage(title: string, body: string, status = 200) {
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="font:16px system-ui;max-width:760px;margin:48px auto;padding:0 20px;color:#202124"><h1>${title}</h1>${body}</body></html>`,
    { status, headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      "Pragma": "no-cache",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    } }
  );
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const clearCookie = (response: NextResponse) => {
    response.cookies.set(googleOAuthStateCookie.name, "", {
      httpOnly: true, secure: true, sameSite: "lax",
      path: "/api/integrations/google/oauth", maxAge: 0
    });
    return response;
  };

  if (process.env.VERCEL_ENV !== "preview") {
    return clearCookie(htmlPage("Preview recovery only", "<p>This Google account recovery flow is disabled outside Preview.</p>", 404));
  }

  const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI?.trim() ?? "";
  if (!redirectUri || new URL(redirectUri).host !== request.headers.get("host")) {
    return clearCookie(htmlPage("Incorrect Preview address", "<p>Restart recovery from the configured Preview address so the security check can be completed.</p>", 400));
  }

  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state") ?? "";
  const stateCookie = request.cookies.get(googleOAuthStateCookie.name)?.value;
  const codeVerifier = verifyOAuthState(stateCookie, returnedState);

  if (!codeVerifier) {
    return clearCookie(htmlPage("Authorization could not be verified", "<p>The security check failed or expired. Restart from the Lens &amp; Light Preview recovery page.</p>", 400));
  }
  if (url.searchParams.has("error") || !code) {
    return clearCookie(htmlPage("Google authorization was not completed", "<p>No workbook connection was created. You can close this page and restart when ready.</p>", 400));
  }

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_OAUTH_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET ?? "",
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: codeVerifier
    }),
    cache: "no-store"
  });
  const token = await tokenResponse.json() as TokenResponse;
  if (!tokenResponse.ok || !token.access_token) {
    return clearCookie(htmlPage("Google token exchange failed", "<p>Check the OAuth client configuration and exact redirect URI in Google Cloud Console. No credentials have been saved.</p>", 502));
  }

  const identityResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${token.access_token}` }, cache: "no-store"
  });
  const identity = await identityResponse.json() as GoogleUser;
  const expectedOwner = (process.env.GOOGLE_OAUTH_OWNER_EMAIL ?? "").trim().toLowerCase();
  if (!identityResponse.ok || !identity.email_verified || !identity.email ||
      !expectedOwner || identity.email.toLowerCase() !== expectedOwner) {
    return clearCookie(htmlPage("Google account not authorized", "<p>The verified Google account does not match the configured workbook owner. No refresh token was retained.</p>", 403));
  }

  const scopes = (token.scope ?? "").split(" ");
  if (!scopes.includes("https://www.googleapis.com/auth/spreadsheets") ||
      !scopes.includes("https://www.googleapis.com/auth/drive.file")) {
    return clearCookie(htmlPage("Required permission was not granted", "<p>The grant is missing a required Google Sheets or restricted Drive file permission. No refresh token was retained.</p>", 403));
  }
  if (!token.refresh_token) {
    return clearCookie(htmlPage("A refresh token was not issued", "<p>Google did not return an offline refresh token. Revoke the existing grant for this OAuth client in Google Account security, then restart recovery with consent.</p>", 400));
  }

  const safeEmail = identity.email.replace(/[&<>"']/g, "");
  const escapedToken = token.refresh_token.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const body = `<p>Google verified <strong>${safeEmail}</strong>. This is the configured workbook owner.</p><p><strong>Next:</strong> copy the refresh token directly into Vercel as a Secret named <code>GOOGLE_OAUTH_REFRESH_TOKEN</code>, scoped only to Preview and branch <code>integration-foundation</code>. Never paste it into chat, GitHub or Sheets.</p><textarea readonly rows="4" style="box-sizing:border-box;width:100%;padding:12px">${escapedToken}</textarea><p>Replace the existing Preview-only value, keeping the integration-foundation branch scope. Then close this page.</p>`;
  return clearCookie(htmlPage("Owner identity verified", body));
}
