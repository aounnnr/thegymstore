"use client";

import { withNetworkGuard } from "@/lib/network-guard";
import { useActionState, useRef, type ReactNode } from "react";
import { HoldButton } from "@/components/fx/hold-button";
import { ProgressButton } from "@/components/fx/progress-button";

export type FormState = { error?: string; ok?: string };

/** A form that shows the server action's error or success message. */
export function ActionForm({
  action,
  children,
  submitLabel,
  className,
  danger,
  confirm,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  children?: ReactNode;
  submitLabel: string;
  className?: string;
  danger?: boolean;
  confirm?: string;
}) {
  const [state, run] = useActionState(
    withNetworkGuard(action),
    {} as FormState,
  );
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form ref={ref} action={run} className={className}>
      {children}
      {confirm ? (
        <HoldButton onConfirm={() => ref.current?.requestSubmit()}>
          Hold to {submitLabel.toLowerCase()}
        </HoldButton>
      ) : (
        <ProgressButton
          pendingLabel="Saving…"
          className={`px-3 py-1.5 text-sm text-white disabled:opacity-60 ${danger ? "bg-red-600" : "bg-black"}`}
        >
          {submitLabel}
        </ProgressButton>
      )}
      {confirm && <p className="mt-1 text-xs opacity-70">{confirm}</p>}
      {state.error && (
        <p role="alert" className="mt-1 text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.ok && <p className="mt-1 text-sm text-green-700">{state.ok}</p>}
    </form>
  );
}
