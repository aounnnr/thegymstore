"use client";

import { useId, useState } from "react";

/** Accessible switch whose knob squashes while pressed, then springs back. */
export function Toggle({
  label,
  description,
  defaultChecked = false,
  checked,
  onChange,
  disabled,
  name,
}: {
  label: string;
  description?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (v: boolean) => void;
  disabled?: boolean;
  name?: string;
}) {
  const id = useId();
  const [inner, setInner] = useState(defaultChecked);
  const on = checked ?? inner;
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label
          htmlFor={id}
          className="font-label text-label-lg text-on-surface"
        >
          {label}
        </label>
        {description && (
          <p className="text-body-sm text-on-surface-variant">{description}</p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        disabled={disabled}
        onClick={() => {
          setInner(!on);
          onChange?.(!on);
        }}
        className="fx-toggle"
        data-on={on}
      >
        <span className="fx-toggle-knob" />
      </button>
      {name && <input type="hidden" name={name} value={on ? "on" : ""} />}
    </div>
  );
}
