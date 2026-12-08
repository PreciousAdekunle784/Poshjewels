import { NextResponse, type NextRequest } from "next/server";
import { releaseExpired } from "@/lib/server/inventory";

/** Scheduled job (vercel.json): releases stock held by checkouts that were never paid. Needs CRON_SECRET. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  return NextResponse.json({ released: await releaseExpired() });
}
