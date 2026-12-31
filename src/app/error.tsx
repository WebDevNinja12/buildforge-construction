"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[ui-error]", error?.message, error?.digest);
  }, [error]);

  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-xl font-semibold text-slate-900">Something went wrong</h1>
      <p className="text-sm text-slate-600 max-w-md">
        Please try again. Support reference:{" "}
        <code className="text-xs bg-slate-100 px-1 rounded">{error?.digest || "unknown"}</code>
      </p>
      <div className="flex flex-wrap gap-2 justify-center">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-lg bg-slate-900 text-white text-sm px-4 py-2"
        >
          Try again
        </button>
        <Link href="/" className="rounded-lg border border-slate-300 text-sm px-4 py-2">
          Home
        </Link>
      </div>
    </div>
  );
}
