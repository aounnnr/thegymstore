import { normalizePkPhone } from "./phone";

/** Instant, friendly checks for forms. The server re-checks everything. Return "" when fine. */
export type Validator = (value: string) => string;

export const required =
  (msg: string): Validator =>
  (v) =>
    v.trim() ? "" : msg;
export const minLength =
  (n: number, msg: string): Validator =>
  (v) =>
    v.trim().length >= n ? "" : msg;
export const phone: Validator = (v) => {
  if (!v.trim()) return "Enter your mobile number.";
  return normalizePkPhone(v)
    ? ""
    : "Enter a Pakistani mobile number, like 0300 1234567.";
};
export const email: Validator = (v) =>
  /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim())
    ? ""
    : "Enter a valid email address.";
export const password: Validator = (v) =>
  v.length >= 8 ? "" : "Use at least 8 characters.";
export const fullName: Validator = (v) => {
  const t = v.trim();
  if (t.length < 2) return "Please enter your full name.";
  if (!/[\p{L}\p{Extended_Pictographic}]/u.test(t))
    return "Please enter your name using letters.";
  return "";
};
export const address: Validator = (v) =>
  v.trim().length >= 10
    ? ""
    : "Add house, street and area so the courier can find you.";
