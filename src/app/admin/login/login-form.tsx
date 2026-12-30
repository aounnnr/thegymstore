"use client";

import { withNetworkGuard } from "@/lib/network-guard";
import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({ twoStep }: { twoStep: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    withNetworkGuard(loginAction),
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Password
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
          className="rounded border border-neutral-300 px-3 py-2 text-base"
        />
      </label>
      {twoStep && (
        <label className="flex flex-col gap-1 text-sm">
          6-digit code from your authenticator app
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            required
            className="rounded border border-neutral-300 px-3 py-2 text-base tracking-widest"
          />
        </label>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-black px-4 py-2.5 font-bold text-white disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
