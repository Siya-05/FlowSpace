"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main style={{ padding: "2rem" }}>
          <h2>Something went wrong</h2>
          <button onClick={reset}>Try again</button>
        </main>
      </body>
    </html>
  );
}