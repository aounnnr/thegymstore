"use client";

import { withNetworkGuard } from "@/lib/network-guard";
import Link from "next/link";
import { useActionState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { loginAction, signupAction, type AuthState } from "./auth-actions";

const input = "w-full rounded border border-neutral-300 px-3 py-2";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    withNetworkGuard(loginAction),
    {},
  );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <label className="block text-sm">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.fields?.email}
          className={input}
        />
      </label>
      <label className="block text-sm">
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={input}
        />
      </label>
      <label className="flex items-start gap-2 text-xs">
        <input
          type="checkbox"
          name="consent"
          required
          className="mt-0.5 h-4 w-4"
        />
        <span>
          I am 18 or older (or have a parent or guardian&apos;s permission) and
          I accept the{" "}
          <Link href="/terms" className="underline">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </span>
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="w-full btn">
        {pending ? "Logging in…" : "Log in"}
      </button>
      <p className="text-sm">
        New here?{" "}
        <Link
          href={`/account/signup?next=${encodeURIComponent(next)}`}
          className="underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignupForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    withNetworkGuard(signupAction),
    {},
  );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <label className="block text-sm">
        Full name
        <input
          name="name"
          required
          autoComplete="name"
          defaultValue={state.fields?.name}
          className={input}
        />
      </label>
      <label className="block text-sm">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.fields?.email}
          className={input}
        />
      </label>
      <label className="block text-sm">
        Password (at least 8 characters)
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={input}
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.notice && (
        <p role="status" className="text-sm text-green-700">
          {state.notice}
        </p>
      )}
      <button disabled={pending} className="w-full btn">
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-sm">
        Already have an account?{" "}
        <Link
          href={`/account/login?next=${encodeURIComponent(next)}`}
          className="underline"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}

/** Shown only when NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED=true, after Google is set up in Supabase. */
export function GoogleButton({ next }: { next: string }) {
  if (process.env.NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED !== "true") return null;
  return (
    <div className="space-y-2">
      <p className="text-center text-xs text-neutral-500">or</p>
      <button
        type="button"
        className="w-full rounded border px-4 py-2"
        onClick={async () => {
          await browserClient().auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
            },
          });
        }}
      >
        Continue with Google
      </button>
    </div>
  );
}
