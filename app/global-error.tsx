"use client";

// Replaces the root layout when it fails, so it must render its own <html> and <body>.
// Keep it dependency-free: the providers that normally supply styles may be the cause.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "Lato, 'Helvetica Neue', Arial, sans-serif", background: "#f6f6f3", color: "#202124" }}>
        <main role="alert" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.75rem", margin: "0 0 0.75rem" }}>Something went wrong</h1>
          <p style={{ color: "#666b73", maxWidth: "28rem", margin: "0 0 1.5rem" }}>
            The Niyo Arts site hit an unexpected error. Please try again.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{ background: "#b28a27", color: "#fff", border: 0, borderRadius: 10, padding: "0.75rem 1.5rem", fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
