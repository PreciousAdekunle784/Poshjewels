import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-lux py-24 lg:py-32">
      <p className="eyebrow text-stone">Page not found</p>
      <h1 className="display t-title mt-3">This page has moved on.</h1>
      <p className="mt-4 max-w-[44ch] text-stone">The page you&rsquo;re looking for doesn&rsquo;t exist or is no longer available.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/new-arrivals" className="btn btn-dark">
          Shop new arrivals
        </Link>
        <Link href="/" className="btn btn-outline">
          Back to home
        </Link>
      </div>
    </div>
  );
}
