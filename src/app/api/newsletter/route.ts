import { NextResponse } from "next/server";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Newsletter sign-up. Forwards the address to NEWSLETTER_WEBHOOK_URL (your email platform's form
 * endpoint). Until that is configured, nothing is stored and the response says so honestly.
 */
export async function POST(req: Request) {
  let email = "";
  try {
    email = String((await req.json())?.email ?? "").trim().toLowerCase();
  } catch {
    return NextResponse.json({ ok: false, message: "Something went wrong. Please try again." }, { status: 400 });
  }
  if (!EMAIL.test(email) || email.length > 200) {
    return NextResponse.json({ ok: false, message: "Enter a valid email address." }, { status: 400 });
  }
  const endpoint = process.env.NEWSLETTER_WEBHOOK_URL;
  if (!endpoint) {
    return NextResponse.json({ ok: false, notConnected: true, message: "Sign-ups open soon — our mailing list isn't connected yet, so your address wasn't saved." }, { status: 503 });
  }
  try {
    const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, source: "website" }) });
    if (!res.ok) throw new Error(String(res.status));
    return NextResponse.json({ ok: true, message: "You're on the list. Thank you." });
  } catch {
    return NextResponse.json({ ok: false, message: "We couldn't sign you up just now. Please try again later." }, { status: 502 });
  }
}
