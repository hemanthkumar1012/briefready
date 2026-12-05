"use client";

/** Prevents a white screen if the application shell itself fails. */
export default function GlobalError() {
  return (
    <html>
      <body>
        <main>
          <h1>BriefReady needs a fresh start</h1>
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
      </body>
    </html>
  );
}
