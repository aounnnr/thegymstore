"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CONSENT_EVENT,
  readConsent,
  saveConsent,
} from "@/modules/consent/consent";

/** Shown until the visitor chooses. Both choices look the same: no nudging. */
export function CookieBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const sync = () => setShow(readConsent() === null);
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);
  if (!show) return null;
  const btn =
    "rounded border border-white/30 px-4 py-2 font-label text-label-lg text-on-surface hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
  return (
    <section
      aria-label="Cookie choices"
      className="glass-strong fixed inset-x-3 bottom-3 z-50 max-w-md rounded-lg p-4 sm:left-4 sm:right-auto"
    >
      <p className="text-body-sm text-on-surface">
        We use essential storage for your cart and sign-in. With your OK we also
        remember which link or ad brought you here. See{" "}
        <Link href="/cookies" className="underline">
          Cookie settings
        </Link>
        .
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          className={btn}
          onClick={() => saveConsent(false)}
        >
          Essential only
        </button>
        <button type="button" className={btn} onClick={() => saveConsent(true)}>
          Accept all
        </button>
      </div>
    </section>
  );
}
