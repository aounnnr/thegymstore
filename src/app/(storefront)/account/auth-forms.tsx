"use client";

import { withNetworkGuard } from "@/lib/network-guard";
import Link from "next/link";
import { useActionState, useState } from "react";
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

export const googleEnabled = () =>
  process.env.NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED === "true";

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** Primary sign-in option. Shown only when NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED=true, after Google is set up in Supabase. */
export function GoogleButton({
  next,
  label = "Continue with Google",
}: {
  next: string;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  if (!googleEnabled()) return null;
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={busy}
        className="flex w-full items-center justify-center gap-3 rounded-lg !bg-white px-4 py-3 text-base font-semibold !text-neutral-900 shadow hover:!bg-neutral-100 disabled:opacity-70"
        onClick={async () => {
          setBusy(true);
          const { error } = await browserClient().auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
            },
          });
          if (error) setBusy(false);
        }}
      >
        <GoogleIcon />
        {busy ? "Opening Google…" : label}
      </button>
      <p className="text-center text-xs text-neutral-500">
        By continuing you accept our{" "}
        <Link href="/terms" className="underline">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}

/** Email is the secondary option: collapsed under Google, or open when Google is not set up. */
export function EmailOption({
  summary,
  children,
}: {
  summary: string;
  children: React.ReactNode;
}) {
  if (!googleEnabled()) return <>{children}</>;
  return (
    <details className="rounded-lg border border-neutral-700 p-3">
      <summary className="cursor-pointer text-center text-sm font-medium">
        {summary}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}
