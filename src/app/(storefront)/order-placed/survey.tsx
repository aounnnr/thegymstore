"use client";

import { useActionState } from "react";
import { withNetworkGuard } from "@/lib/network-guard";
import { ProgressButton } from "@/components/fx/progress-button";
import { surveyAction, type SurveyState } from "./actions";

const OPTIONS: [string, string][] = [
  ["facebook_instagram", "Facebook or Instagram"],
  ["tiktok", "TikTok"],
  ["youtube", "YouTube"],
  ["google", "Google search"],
  ["friend_family", "Friend or family"],
  ["other", "Other"],
];

/** One optional question after the order: no personal data, one tap. */
export function Survey({ order }: { order: string }) {
  const [state, action] = useActionState<SurveyState, FormData>(
    withNetworkGuard(surveyAction),
    {},
  );
  if (state.ok)
    return (
      <p role="status" className="rounded-xl bg-[var(--soft)] p-4 text-sm">
        {state.ok}
      </p>
    );
  return (
    <form action={action} className="space-y-3 rounded-xl bg-[var(--soft)] p-4">
      <input type="hidden" name="order" value={order} />
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">
          Optional: how did you hear about us?
        </legend>
        <div className="flex flex-wrap gap-2">
          {OPTIONS.map(([v, l]) => (
            <label
              key={v}
              className="cursor-pointer rounded-full border border-neutral-400 px-3 py-1.5 text-sm has-[:checked]:border-[#e31837] has-[:checked]:bg-[#e31837] has-[:checked]:text-white has-[:focus-visible]:ring-2"
            >
              <input
                type="radio"
                name="source"
                value={v}
                className="sr-only"
                required
              />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <ProgressButton pendingLabel="Sending…" className="btn">
        Send
      </ProgressButton>
    </form>
  );
}
