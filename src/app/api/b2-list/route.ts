import { NextResponse } from "next/server";

export async function GET() {
  const keyId = process.env.B2_KEY_ID;
  const appKey = process.env.B2_APP_KEY;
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

  const listRes = await fetch(`${auth.apiUrl}/b2api/v2/b2_list_file_names`, {
    method: "POST",
    headers: {
      Authorization: auth.authorizationToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      bucketId: auth.allowed.bucketId,
      maxFileCount: 1000,
    }),
  });
  if (!listRes.ok) {
    return NextResponse.json({ error: "B2 list failed" }, { status: 502 });
  }
  const { files = [] } = await listRes.json();

  const seriesMap: Record<string, string[]> = {};
  for (const f of files) {
    if (!f.fileName.endsWith(".mp4")) continue;
    const parts = f.fileName.split("/");
    const seriesId = parts.length > 1 ? parts[0] : "default";
    if (!seriesMap[seriesId]) seriesMap[seriesId] = [];
    seriesMap[seriesId].push(f.fileName);
  }

  const series = Object.entries(seriesMap).map(([id, epFiles]) => {
    epFiles.sort();
    return {
      seriesId: id,
      title: `Drama ${id}`,
      episodes: epFiles.map((fileName, idx) => ({
        episodeNumber: idx + 1,
        videoUrl: `https://drama-app-mu.vercel.app/api/b2?file=${encodeURIComponent(fileName)}`,
      })),
    };
  });

  return NextResponse.json({ series });
}
