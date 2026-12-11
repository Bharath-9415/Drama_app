import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const file = request.nextUrl.searchParams.get("file");
  if (!file) {
    return NextResponse.json({ error: "Missing ?file=" }, { status: 400 });
  }

  const keyId = process.env.B2_KEY_ID;
  const appKey = process.env.B2_APP_KEY;
  const bucket = process.env.B2_BUCKET || "slycut-videos-1";

  if (!keyId || !appKey) {
    return NextResponse.json({ error: "B2 keys not configured" }, { status: 500 });
  }

  const basicAuth = Buffer.from(`${keyId}:${appKey}`).toString("base64");
  const authRes = await fetch("https://api.backblazeb2.com/b2api/v2/b2_authorize_account", {
    headers: { Authorization: `Basic ${basicAuth}` },
    cache: "no-store",
  });
  if (!authRes.ok) {
    return NextResponse.json({ error: "B2 auth failed" }, { status: 502 });
  }
  const auth = await authRes.json();

  const dlAuthRes = await fetch(`${auth.apiUrl}/b2api/v2/b2_get_download_authorization`, {
    method: "POST",
    headers: {
      Authorization: auth.authorizationToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      bucketId: auth.allowed.bucketId,
      fileNamePrefix: file,
      validDurationInSeconds: 3600,
    }),
  });
  if (!dlAuthRes.ok) {
    return NextResponse.json({ error: "B2 download auth failed" }, { status: 502 });
  }
  const dlAuth = await dlAuthRes.json();

  const signedUrl = `${auth.downloadUrl}/file/${bucket}/${encodeURIComponent(file)}?Authorization=${dlAuth.authorizationToken}`;
  return NextResponse.redirect(signedUrl, 302);
}
