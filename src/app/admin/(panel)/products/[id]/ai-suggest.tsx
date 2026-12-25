"use client";

import { useState, useTransition } from "react";
import { suggestTextAction, type Suggestion } from "../actions";

function setField(id: string, value: string) {
  const el = document.getElementById(id) as
    HTMLInputElement | HTMLTextAreaElement | null;
  if (!el) return;
  el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export function AiSuggest({ productId }: { productId: string }) {
  const [result, setResult] = useState<Suggestion | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2 rounded border border-dashed p-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => setResult(await suggestTextAction(productId)))
        }
        className="rounded border px-3 py-1.5 text-sm disabled:opacity-60"
      >
        {pending ? "Thinking…" : "Suggest title and meta description with AI"}
      </button>
      <p className="text-xs text-neutral-500">
        Suggestions only. Nothing changes until you click a suggestion and then
        Save.
      </p>
      {result && "error" in result && (
        <p role="alert" className="text-sm text-red-600">
          {result.error}
        </p>
      )}
      {result && "titles" in result && (
        <div className="space-y-2 text-sm">
          <ul className="space-y-1">
            {result.titles.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  className="text-left underline"
                  onClick={() => setField("title", t)}
                >
                  Use title: {t}
                </button>
              </li>
            ))}
          </ul>
          <p>
            <button
              type="button"
              className="text-left underline"
              onClick={() =>
                setField("meta_description", result.meta_description)
              }
            >
              Use meta description: {result.meta_description}
            </button>
          </p>
          <p className="text-xs text-neutral-500">
            Written by {result.provider}. Check the facts before saving.
          </p>
        </div>
      )}
    </div>
  );
}
