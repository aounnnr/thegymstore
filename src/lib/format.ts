import { latinDigits, normalizePkPhone } from "./phone";

/** Splits a run of digits into easy-to-read groups, e.g. 1234567890 -> "1234 5678 90". */
export function groupDigits(value: string, size = 4): string {
  const d = latinDigits(value).replace(/\s+/g, "");
  return d.replace(new RegExp(`(.{${size}})(?=.)`, "g"), "$1 ");
}

/** Formats a Pakistani mobile number as the user types: 0300 1234567. */
export function formatPhoneInput(raw: string): string {
  const d = latinDigits(raw).replace(/[^\d+]/g, "");
  if (d.startsWith("+92") || d.startsWith("92")) {
    const rest = d.replace(/^\+?92/, "");
    return `+92 ${rest.slice(0, 3)}${rest.length > 3 ? " " + rest.slice(3, 10) : ""}`.trim();
  }
  const n = d.replace(/\D/g, "").slice(0, 11);
  return n.length > 4 ? `${n.slice(0, 4)} ${n.slice(4)}` : n;
}

/** Shows a stored +923XXXXXXXXX number as 0300 1234567; other values come back unchanged. */
export function displayPhone(stored: string | null | undefined): string {
  if (!stored) return "";
  const n = normalizePkPhone(stored);
  if (!n) return stored;
  const local = `0${n.slice(3)}`;
  return `${local.slice(0, 4)} ${local.slice(4)}`;
}
