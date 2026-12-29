"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="opacity-80">
        This page did not load. It is not your fault. Please try again.
      </p>
      <button
        onClick={reset}
        className="rounded bg-[#e31837] px-4 py-2 font-semibold text-white"
      >
        Try again
      </button>
    </main>
  );
}
