import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
      <p className="text-sm text-slate-600 max-w-md">
        The link may be wrong or the page was moved.
      </p>
      <div className="flex flex-wrap gap-2 justify-center">
        <Link href="/" className="rounded-lg bg-slate-900 text-white text-sm px-4 py-2">
          Home
        </Link>
        <Link href="/services" className="rounded-lg border border-slate-300 text-sm px-4 py-2">
          Services
        </Link>
      </div>
    </div>
  );
}
