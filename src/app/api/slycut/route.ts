import { NextRequest, NextResponse } from "next/server";

const UPSTREAM =
  (process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.sansekai.my.id/api") +
  "/dramabox";

export async function GET(request: NextRequest) {
  try {
    const bookId = request.nextUrl.searchParams.get("bookId");
    const targetUrl = bookId
      ? `${UPSTREAM}/allepisode?bookId=${encodeURIComponent(bookId)}`
      : `${UPSTREAM}/trending?lang=en`;

    const res = await fetch(targetUrl, { cache: "no-store" });
    if (!res.ok) {
      return NextResponse.json(
        { error: "Upstream failed", status: res.status },
        { status: res.status }
      );
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
