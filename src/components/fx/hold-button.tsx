"use client";

import { useRef, useState, type ReactNode } from "react";

/**
 * Destructive actions need a deliberate press-and-hold (about 1 second).
 * Works with mouse, touch and keyboard (hold Space or Enter).
 */
export function HoldButton({
  children,
  onConfirm,
  holdMs = 1000,
  className = "",
  disabled,
}: {
  children: ReactNode;
  onConfirm: () => void;
  holdMs?: number;
  className?: string;
  disabled?: boolean;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = () => {
    if (disabled || timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onConfirm();
    }, holdMs);
  };
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  return (
    <button
      type="button"
      disabled={disabled}
      className={`fx-hold ${className}`}
      data-holding={holding}
      style={{ ["--hold-ms" as string]: `${holdMs}ms` }}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") cancel();
      }}
      onBlur={cancel}
    >
      <span className="fx-hold-fill" aria-hidden="true" />
      <span className="relative">{children}</span>
      <span className="sr-only"> (press and hold to confirm)</span>
    </button>
  );
}
