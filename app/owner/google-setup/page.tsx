import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export default async function GoogleOwnerSetupPage() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "";
  const isPreviewHost = host.endsWith(".vercel.app") || host.includes("localhost");
  const ownerEmail = process.env.GOOGLE_OAUTH_OWNER_EMAIL ?? "the configured workbook owner";
  return (
    <main style={{ minHeight: "100vh", background: "#f5f2ec", padding: "clamp(24px,6vw,64px) 18px", color: "#292821" }}>
      <section style={{ width: "min(720px,100%)", margin: "0 auto", background: "#fffdf8", border: "1px solid #ded8cc", borderRadius: 14, padding: "clamp(22px,5vw,42px)", boxShadow: "0 18px 55px rgba(31,29,25,.08)" }}>
        <p style={{ fontSize: 10, letterSpacing: ".18em", fontWeight: 700, color: "#8b7658", margin: "0 0 12px" }}>LENS &amp; LIGHT · LEAD ADMIN SETUP</p>
        <h1 style={{ font: "400 clamp(30px,5vw,42px)/1.15 Georgia,serif", margin: "0 0 12px" }}>Reconnect your <em>Google account.</em></h1>
        <p style={{ color: "#68645c", fontSize: 13, lineHeight: 1.8, margin: "0 0 26px" }}>This recovery page is available only on Preview. Google itself verifies the configured workbook-owner identity before any refresh token is displayed. It does not sign you into the administrator portal.</p>
        <div style={{ display: "grid", gap: 12, marginBottom: 22 }}>
          <section style={{ border: "1px solid #e2ddd3", borderRadius: 9, padding: 17, background: "#faf8f3" }}>
            <strong style={{ fontSize: 13 }}>What this connection allows</strong>
            <ul style={{ color: "#68645c", fontSize: 12, lineHeight: 1.9, paddingLeft: 19, margin: "9px 0 0" }}>
              <li>Restore server access to the private Lens &amp; Light workbook.</li>
              <li>Restore app-created image file access in Google Drive.</li>
              <li>Only the verified configured Google owner can complete recovery.</li>
            </ul>
          </section>
          <section style={{ border: "1px solid #e2ddd3", borderRadius: 9, padding: 17 }}>
            <strong style={{ fontSize: 13 }}>Account and environment checks</strong>
            <div style={{ display: "grid", gap: 8, marginTop: 11, fontSize: 12, color: "#68645c" }}>
              <p style={{ margin: 0 }}><b style={{ color: "#292821" }}>Authorized account:</b> {ownerEmail}</p>
              <p style={{ margin: 0 }}><b style={{ color: "#292821" }}>Environment:</b> Preview only</p>
              <p style={{ margin: 0 }}><b style={{ color: "#292821" }}>Administrator sign-in:</b> Separate and unchanged</p>
            </div>
          </section>
          <section style={{ border: "1px solid #ead9c9", borderRadius: 9, padding: 17, background: "#fbf6ef" }}>
            <strong style={{ fontSize: 13 }}>Before you continue</strong>
            <p style={{ color: "#68645c", fontSize: 12, lineHeight: 1.8, margin: "8px 0 0" }}>Continue only if the Google account shown above is yours and you are using the Lens &amp; Light Preview site. Review Google's requested permissions before approving. Never share the refresh token with anyone or paste it into chat.</p>
          </section>
        </div>
        {!isPreviewHost ? <p role="alert" style={{ borderRadius: 8, padding: 14, background: "#fff0ed", color: "#8d281d", fontSize: 12 }}>For safety, this connection can only be started from a Preview host.</p> : (
          <form method="post" action="/api/integrations/google/oauth/start" style={{ display: "grid", gap: 10 }}>
            <button type="submit" style={{ padding: 14, borderRadius: 5, border: 0, background: "#292821", color: "#fff", fontWeight: 700, cursor: "pointer" }}>Continue to Google authorization</button>
            <a href="/" style={{ textAlign: "center", color: "#68645c", fontSize: 12, padding: 8 }}>Cancel and return to the public Preview site</a>
          </form>
        )}
        <p style={{ margin: "22px 0 0", paddingTop: 18, borderTop: "1px solid #e8e3da", fontSize: 11, lineHeight: 1.8, color: "#777064" }}>If Google verifies the configured owner, it will display a refresh token once. Enter it directly in Vercel as the Preview-only GOOGLE_OAUTH_REFRESH_TOKEN Secret for branch integration-foundation. Do not paste it into chat, GitHub, Sheets or source code.</p>
      </section>
    </main>
  );
}
