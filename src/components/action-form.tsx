"use client";

import { useActionState, type ReactNode } from "react";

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
  const [state, run, pending] = useActionState(action, {} as FormState);
  return (
    <form
      action={run}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      <button
        type="submit"
        disabled={pending}
        className={`rounded px-3 py-1.5 text-sm text-white disabled:opacity-60 ${danger ? "bg-red-600" : "bg-black"}`}
      >
        {pending ? "Saving…" : submitLabel}
      </button>
      {state.error && (
        <p role="alert" className="mt-1 text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.ok && <p className="mt-1 text-sm text-green-700">{state.ok}</p>}
    </form>
  );
}
