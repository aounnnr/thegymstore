"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/store/icon";

export function InsightsPanel({
  range,
  action,
}: {
  range: string;
  action: (range: string) => Promise<{ text: string } | { error: string }>;
}) {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">AI Insights</h2>
          <p className="text-xs text-[var(--a-muted)]">
            A short summary of the selected period. The AI sees totals only,
            never customer details.
          </p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const r = await action(range);
              if ("text" in r) setText(r.text);
              else setError(r.error);
            })
          }
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--a-line2)] bg-[var(--a-elev)] px-4 py-2 text-sm font-bold hover:border-[var(--a-primary)] disabled:opacity-60"
        >
          <Icon
            name="auto_awesome"
            size={18}
            className="text-[var(--a-primary)]"
          />
          {pending
            ? "Thinking…"
            : text
              ? "Refresh insights"
              : "Generate insights"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-[var(--a-error)]">
          {error}
        </p>
      )}
      {text && (
        <p className="mt-4 whitespace-pre-line text-sm leading-6">{text}</p>
      )}
    </section>
  );
}
