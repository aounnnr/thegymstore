"use client";

import { useId, useState } from "react";
import type { Validator } from "@/lib/validators";

const base =
  "w-full rounded border bg-transparent px-3 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5c6c]";

/**
 * Text field with instant feedback: it validates as the person types once they have
 * left the field (or typed something) and shows a tick when it is fine.
 */
export function Field({
  name,
  label,
  value,
  onChange,
  validate,
  format,
  multiline,
  rows = 3,
  hint,
  optional,
  ...rest
}: {
  name: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  validate?: Validator;
  format?: (raw: string) => string;
  multiline?: boolean;
  rows?: number;
  hint?: string;
  optional?: boolean;
  type?: string;
  autoComplete?: string;
  inputMode?: "text" | "tel" | "email" | "numeric";
  placeholder?: string;
}) {
  const id = useId();
  const [touched, setTouched] = useState(false);
  const err = validate && (touched || value) ? validate(value) : "";
  const showErr = touched && err;
  const ok = !optional && validate && value && !err;
  const common = {
    id,
    name,
    value,
    required: !optional,
    "aria-invalid": showErr ? true : undefined,
    "aria-describedby": `${id}-msg`,
    onBlur: () => setTouched(true),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(format ? format(e.target.value) : e.target.value),
    className: `${base} ${showErr ? "border-red-500" : ok ? "border-green-500" : "border-neutral-300"}`,
    ...rest,
  };
  return (
    <div className="text-sm">
      <label htmlFor={id} className="mb-1 block">
        {label}
        {optional ? " (optional)" : ""}
      </label>
      <div className="relative">
        {multiline ? (
          <textarea rows={rows} {...common} />
        ) : (
          <input {...common} />
        )}
        {ok && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-2.5 text-green-500"
          >
            ✓
          </span>
        )}
      </div>
      <p
        id={`${id}-msg`}
        aria-live="polite"
        className={`mt-1 min-h-4 text-xs ${showErr ? "text-red-500" : "text-neutral-500"}`}
      >
        {showErr ? err : hint}
      </p>
    </div>
  );
}
