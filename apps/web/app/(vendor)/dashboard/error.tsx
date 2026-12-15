"use client";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container shell">
      <div className="page-head">
        <div className="eyebrow">Something went wrong</div>
        <h1>Could not complete that action</h1>
        <p>{error.message || "An unexpected error occurred."}</p>
      </div>
      <div className="inline">
        <button className="btn primary" onClick={reset}>Try again</button>
        <a className="btn secondary" href="/dashboard">Back to dashboard</a>
      </div>
    </div>
  );
}
