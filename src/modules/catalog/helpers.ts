export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** "Size=M, Color=Black" -> { Size: "M", Color: "Black" } */
export function parseOptions(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of text.split(/[,\n]/)) {
    const i = part.indexOf("=");
    if (i < 1) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k && v) out[k] = v;
  }
  return out;
}

export function formatOptions(
  options: Record<string, unknown> | null | undefined,
): string {
  return Object.entries(options ?? {})
    .map(([k, v]) => `${k}=${String(v)}`)
    .join(", ");
}

export function parseTags(text: string): string[] {
  return [
    ...new Set(
      text
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    ),
  ].slice(0, 20);
}

/** Margin for one unit: price minus supplier cost. Null when the cost is unknown. */
export function unitMargin(
  price: number,
  cost: number | null,
): { amount: number; percent: number } | null {
  if (cost === null || !(price > 0)) return null;
  const amount = Math.round((price - cost) * 100) / 100;
  return { amount, percent: Math.round((amount / price) * 1000) / 10 };
}

export const formatPkr = (n: number | string) =>
  `PKR ${Number(n).toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export function checkImage(file: {
  type: string;
  size: number;
}): string | null {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type))
    return "Use a JPG, PNG or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) return "Image is too large (max 4 MB).";
  if (file.size === 0) return "Choose an image first.";
  return null;
}

/** One benefit per line: trims, drops blanks and duplicates, keeps up to 6 of at most 120 characters. */
export function parseBenefits(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const t = line
      .replace(/^[\s•*-]+/, "")
      .trim()
      .slice(0, 120);
    if (!t || seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    out.push(t);
    if (out.length === 6) break;
  }
  return out;
}
