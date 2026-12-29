"use client";

import { useRef, type ReactNode } from "react";

/** Tilts toward the pointer; faster movement tilts a little more. Mouse only. */
export function TiltCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef({ x: 0, y: 0, t: 0 });
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const now = performance.now();
    const dt = Math.max(now - last.current.t, 1);
    const v = Math.min(
      Math.hypot(e.clientX - last.current.x, e.clientY - last.current.y) / dt,
      3,
    );
    last.current = { x: e.clientX, y: e.clientY, t: now };
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    const max = 4 + v * 2; // degrees
    el.style.transform = `perspective(800px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg)`;
  };
  const reset = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={reset}
      className={`fx-tilt ${className}`}
    >
      {children}
    </div>
  );
}
