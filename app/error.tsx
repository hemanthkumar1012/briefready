"use client";

/** Gives visitors a recovery path if an unexpected page error occurs. */
export default function ErrorPage() {
  return (
    <main className="mx-auto max-w-xl p-8">
      <h1>Something went wrong</h1>
      <p>Please start again.</p>
      <button
        onClick={() => {
          try {
            localStorage.removeItem("briefready:v2");
          } catch {}
          location.reload();
        }}
      >
        Start again
      </button>
    </main>
  );
}
