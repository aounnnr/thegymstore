import { describe, expect, it } from "vitest";
import { withNetworkGuard } from "./network-guard";

type S = { error?: string; ok?: string };
const fd = new FormData();

describe("withNetworkGuard", () => {
  it("passes results through", async () => {
    const a = withNetworkGuard<S>(async () => ({ ok: "yes" }));
    expect(await a({}, fd)).toEqual({ ok: "yes" });
  });
  it("turns a network failure into a form error and keeps state", async () => {
    const a = withNetworkGuard<S>(async () => {
      throw new TypeError("Failed to fetch");
    });
    const r = await a({ ok: "old" }, fd);
    expect(r.error).toMatch(/Could not reach the server/);
    expect(r.ok).toBe("old");
  });
  it("lets redirects through", async () => {
    const err = Object.assign(new Error("redirect"), {
      digest: "NEXT_REDIRECT;x",
    });
    const a = withNetworkGuard<S>(async () => {
      throw err;
    });
    await expect(a({}, fd)).rejects.toBe(err);
  });
});
