import { z } from "zod";
import { normalizePkPhone } from "@/lib/phone";

const clean = (max: number) => z.string().trim().max(max);

export const signupSchema = z.object({
  consent: z.literal("on", {
    message:
      "Please tick the box to confirm you accept the Terms and Privacy Policy.",
  }),
  name: clean(100).min(2, "Please enter your full name."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password is too long (72 characters at most)."),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password.").max(72),
});

export const profileSchema = z.object({
  full_name: clean(100).min(2, "Please enter your full name."),
  phone: z
    .string()
    .trim()
    .default("")
    .transform((v, ctx) => {
      if (v === "") return null;
      const p = normalizePkPhone(v);
      if (!p)
        ctx.addIssue({
          code: "custom",
          message: "Enter a valid Pakistani mobile number, like 0300 1234567.",
        });
      return p;
    }),
});

export const addressSchema = z.object({
  label: clean(40)
    .default("")
    .transform((v) => v || null),
  city: clean(80).min(2, "Please enter the city."),
  address: clean(400).min(5, "Please enter the full address."),
  landmark: clean(200)
    .default("")
    .transform((v) => v || null),
  is_default: z
    .string()
    .optional()
    .transform((v) => v === "on"),
});

export const MAX_ADDRESSES = 5;

/** Maps Supabase Auth errors to messages a customer can act on, without leaking details. */
export function authErrorMessage(
  message: string,
  kind: "login" | "signup",
): string {
  const m = message.toLowerCase();
  if (
    kind === "signup" &&
    (m.includes("already registered") || m.includes("already been registered"))
  )
    return "An account with this email already exists. Please log in instead.";
  if (kind === "signup" && m.includes("password"))
    return "Choose a stronger password (at least 8 characters).";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many attempts. Please wait a few minutes and try again.";
  if (
    kind === "login" &&
    (m.includes("invalid login") || m.includes("invalid credentials"))
  )
    return "Incorrect email or password.";
  if (kind === "login" && m.includes("not confirmed"))
    return "Please confirm your email address first, then log in.";
  return kind === "login"
    ? "Could not log you in. Please try again."
    : "Could not create your account. Please try again.";
}
