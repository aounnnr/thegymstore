"use client";

import { useState, useSyncExternalStore } from "react";
import { Toggle } from "@/components/fx/toggle";
import {
  CONSENT_EVENT,
  readConsent,
  saveConsent,
} from "@/modules/consent/consent";

function subscribe(cb: () => void) {
  window.addEventListener(CONSENT_EVENT, cb);
  return () => window.removeEventListener(CONSENT_EVENT, cb);
}

export function CookieSettings() {
  const stored = useSyncExternalStore(
    subscribe,
    () => readConsent()?.attribution === true,
    () => false,
  );
  const [draft, setDraft] = useState<boolean | null>(null);
  const attr = draft ?? stored;
  const [saved, setSaved] = useState("");
  return (
    <div className="space-y-4 rounded-xl border border-neutral-300 p-5">
      <Toggle
        label="Essential storage"
        description="Your cart, sign-in and this choice. Always on, the shop cannot work without it."
        checked
        disabled
      />
      <Toggle
        label="Campaign attribution"
        description="If you arrive from one of our ads or links, remember which one and save it with your order. Off unless you turn it on."
        checked={attr}
        onChange={setDraft}
      />
      <button
        type="button"
        className="btn"
        onClick={() => {
          saveConsent(attr);
          setSaved("Your choice is saved.");
        }}
      >
        Save my choice
      </button>
      <p role="status" className="text-sm text-green-600">
        {saved}
      </p>
    </div>
  );
}
