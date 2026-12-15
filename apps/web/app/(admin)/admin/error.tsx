"use client";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container shell">
      <div className="page-head">
        <div className="eyebrow">Admin error</div>
        <h1>Action failed</h1>
        <p>{error.message || "An unexpected error occurred."}</p>
      </div>
      <div className="inline">
        <button className="btn primary" onClick={reset}>Try again</button>
        <a className="btn secondary" href="/admin/stores">Back to admin</a>
      </div>
    </div>
  );
}
