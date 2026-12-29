"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";

export interface PillTab {
  href: string;
  label: string;
}

/** Link tabs with a pill that glides to the active one. */
export function PillTabs({
  tabs,
  active,
  label,
}: {
  tabs: PillTab[];
  active: string;
  label: string;
}) {
  const wrap = useRef<HTMLElement>(null);
  const [box, setBox] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = wrap.current?.querySelector<HTMLElement>(
      '[aria-current="page"]',
    );
    if (el) setBox({ left: el.offsetLeft, width: el.offsetWidth });
  }, [active]);
  return (
    <nav
      ref={wrap}
      aria-label={label}
      className="relative inline-flex rounded-full border border-outline-variant p-1 text-sm"
    >
      {box && (
        <span
          aria-hidden="true"
          className="fx-pill"
          style={{ left: box.left, width: box.width }}
        />
      )}
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.href === active ? "page" : undefined}
          className="relative z-10 rounded-full px-3 py-1 transition-colors aria-[current=page]:text-white"
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
