"use client";

import Link from "next/link";

/** Shown when a page can't be built, e.g. while the database is unreachable. No technical details. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-lux py-24 lg:py-32">
      <p className="eyebrow text-gold">We&rsquo;ll be right back</p>
      <h1 className="caps t-campaign mt-3">This page couldn&rsquo;t load</h1>
      <p className="mt-4 max-w-[46ch] text-muted">Something went wrong on our side. Please try again in a moment.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="btn btn-dark">
          Try again
        </button>
        <Link href="/" className="btn btn-outline">
          Back to home
        </Link>
      </div>
    </div>
  );
}
