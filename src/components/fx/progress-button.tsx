"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

/** Submit button that turns into a progress bar while its form is sending. */
export function ProgressButton({
  children,
  pendingLabel = "Sending…",
  className = "",
}: {
  children: ReactNode;
  pendingLabel?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      data-pending={pending}
      className={`fx-progress ${className}`}
    >
      <span className="fx-progress-bar" aria-hidden="true" />
      <span className="relative">{pending ? pendingLabel : children}</span>
    </button>
  );
}
