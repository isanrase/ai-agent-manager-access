"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="page">
      <section className="card">
        <h1>Something went wrong</h1>
        <p className="lead">Please try again in a moment.</p>
        <button className="button" type="button" onClick={() => reset()}>
          Try again
        </button>
      </section>
    </main>
  );
}
