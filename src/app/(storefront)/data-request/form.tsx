"use client";

import { withNetworkGuard } from "@/lib/network-guard";
import { useActionState } from "react";
import { ProgressButton } from "@/components/fx/progress-button";
import { dataRequestAction, type RequestState } from "./actions";

const input = "w-full rounded border border-neutral-300 px-3 py-2 text-sm";

export function DataRequestForm() {
  const [state, action] = useActionState<RequestState, FormData>(
    withNetworkGuard(dataRequestAction),
    {},
  );
  if (state.ok)
    return (
      <p role="status" className="rounded-xl bg-[var(--soft)] p-4 text-sm">
        {state.ok}
      </p>
    );
  return (
    <form action={action} className="space-y-3">
      <label className="block text-sm">
        What would you like?
        <select name="kind" defaultValue="delete" className={input}>
          <option value="delete">Delete my personal data</option>
          <option value="export">Send me a copy of my data</option>
        </select>
      </label>
      <label className="block text-sm">
        Your name
        <input name="name" required autoComplete="name" className={input} />
      </label>
      <label className="block text-sm">
        Mobile number you ordered with
        <input
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          className={input}
        />
      </label>
      <label className="block text-sm">
        Account email (only if you made an account)
        <input
          name="email"
          type="email"
          autoComplete="email"
          className={input}
        />
      </label>
      <label className="block text-sm">
        Anything else (optional)
        <textarea name="note" rows={2} maxLength={500} className={input} />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <ProgressButton pendingLabel="Sending…" className="btn">
        Send request
      </ProgressButton>
    </form>
  );
}
