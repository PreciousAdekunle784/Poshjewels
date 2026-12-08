import { NextResponse, type NextRequest } from "next/server";

/**
 * First line of defence for the admin area: requests without a session cookie are sent to the
 * sign-in page before anything renders. This is only an optimistic check: every admin page, server
 * action and API route verifies the session and the role's permission against the database.
 */
const PUBLIC_ADMIN = ["/admin/login", "/admin/setup", "/admin/forgot-password", "/admin/reset-password"];
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-pj_admin" : "pj_admin";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_ADMIN.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const hasSession = Boolean(request.cookies.get(COOKIE)?.value);

  if (pathname.startsWith("/api/admin/") && !hasSession) {
    return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  }
  if (pathname.startsWith("/admin") && !isPublic && !hasSession) {
    const url = new URL("/admin/login", request.url);
    if (pathname !== "/admin" && pathname !== "/admin/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "same-origin");
  return res;
}

export const config = { matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"] };
