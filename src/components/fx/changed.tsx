"use client";

import { useState, type ReactNode } from "react";

/**
 * Makes a change visible: when `value` changes, the content briefly highlights and nudges.
 * Nothing happens on first render, so only real changes draw the eye.
 */
export function Changed({
  value,
  children,
  className = "",
}: {
  value: string | number;
  children: ReactNode;
  className?: string;
}) {
  const [prev, setPrev] = useState(value);
  const [count, setCount] = useState(0);
  if (prev !== value) {
    setPrev(value);
    setCount((c) => c + 1);
  }
  return (
    <span
      key={count}
      className={`${count > 0 ? "flash-change" : ""} ${className}`}
    >
      {children}
    </span>
  );
}
