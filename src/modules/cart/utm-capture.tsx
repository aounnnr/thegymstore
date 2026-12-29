"use client";

import { useEffect } from "react";
import { attributionAllowed, CONSENT_EVENT } from "@/modules/consent/consent";

export const UTM_KEY = "utm.v1";

/** Remembers ad campaign tags from the first visit so they can be saved on the order. */
export function UtmCapture() {
  useEffect(() => {
    const capture = () => {
      try {
        if (!attributionAllowed()) return;
        const p = new URLSearchParams(window.location.search);
        const found: Record<string, string> = {};
        for (const k of ["utm_source", "utm_medium", "utm_campaign"]) {
          const v = p.get(k);
          if (v) found[k] = v.slice(0, 100);
        }
        if (Object.keys(found).length)
          window.localStorage.setItem(UTM_KEY, JSON.stringify(found));
      } catch {
        /* storage blocked */
      }
    };
    capture();
    window.addEventListener(CONSENT_EVENT, capture);
    return () => window.removeEventListener(CONSENT_EVENT, capture);
  }, []);
  return null;
}
