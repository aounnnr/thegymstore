"use client";

import { useSyncExternalStore } from "react";

const KEY = "wishlist.v1";
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
let cache = "";
function snapshot() {
  const s = JSON.stringify(read());
  cache = s;
  return cache;
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
export function useWishlist(): string[] {
  const s = useSyncExternalStore(subscribe, snapshot, () => "[]");
  return JSON.parse(s) as string[];
}
export function toggleWish(slug: string) {
  const cur = read();
  const next = cur.includes(slug)
    ? cur.filter((s) => s !== slug)
    : [...cur, slug].slice(-100);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked */
  }
  listeners.forEach((l) => l());
}

/** Heart that fills like liquid. Saved on this device only (no account needed). */
export function LiquidHeart({
  slug,
  title,
  className = "",
}: {
  slug: string;
  title: string;
  className?: string;
}) {
  const saved = useWishlist().includes(slug);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from saved items` : `Save ${title}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWish(slug);
      }}
      className={`fx-heart ${className}`}
      data-saved={saved}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <defs>
          <clipPath id={`h-${slug}`}>
            <path d="M12 21s-7.5-4.6-9.6-9.3C.8 8 3 4.5 6.6 4.5c2 0 3.6 1 5.4 3 1.8-2 3.4-3 5.4-3 3.6 0 5.8 3.5 4.2 7.2C19.5 16.4 12 21 12 21z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#h-${slug})`}>
          <rect className="fx-heart-fill" x="0" y="0" width="24" height="24" />
        </g>
        <path
          d="M12 21s-7.5-4.6-9.6-9.3C.8 8 3 4.5 6.6 4.5c2 0 3.6 1 5.4 3 1.8-2 3.4-3 5.4-3 3.6 0 5.8 3.5 4.2 7.2C19.5 16.4 12 21 12 21z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
