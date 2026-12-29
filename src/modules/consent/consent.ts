/** Cookie / storage choices. Essential storage is always on; campaign attribution is opt-in. */
export const CONSENT_KEY = "consent.v1";
export const CONSENT_EVENT = "consent-changed";

export interface Consent {
  attribution: boolean;
  decidedAt: string;
}

export function readConsent(): Consent | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(CONSENT_KEY) ?? "null");
    if (v && typeof v.attribution === "boolean") return v as Consent;
  } catch {
    /* storage blocked */
  }
  return null;
}

export function saveConsent(attribution: boolean) {
  const c: Consent = { attribution, decidedAt: new Date().toISOString() };
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(c));
    if (!attribution) window.localStorage.removeItem("utm.v1");
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export const attributionAllowed = () => readConsent()?.attribution === true;
