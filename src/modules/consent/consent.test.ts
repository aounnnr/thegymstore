import { beforeEach, describe, expect, it } from "vitest";
import { attributionAllowed, readConsent, saveConsent } from "./consent";

beforeEach(() => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: storage,
    dispatchEvent: () => true,
  };
});

describe("consent", () => {
  it("is not given until the visitor chooses", () => {
    expect(readConsent()).toBeNull();
    expect(attributionAllowed()).toBe(false);
  });
  it("stores an opt-in and an opt-out", () => {
    saveConsent(true);
    expect(attributionAllowed()).toBe(true);
    saveConsent(false);
    expect(attributionAllowed()).toBe(false);
    expect(readConsent()?.decidedAt).toBeTruthy();
  });
  it("opting out deletes saved campaign tags", () => {
    window.localStorage.setItem("utm.v1", "{}");
    saveConsent(false);
    expect(window.localStorage.getItem("utm.v1")).toBeNull();
  });
  it("ignores corrupted storage", () => {
    window.localStorage.setItem("consent.v1", "{bad");
    expect(readConsent()).toBeNull();
  });
});
