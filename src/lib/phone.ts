/** Converts Arabic-Indic and Persian digits (for example on an Arabic keyboard) to 0-9. */
export function latinDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
}

/** Normalises a Pakistani mobile number to +923XXXXXXXXX, or returns null. */
export function normalizePkPhone(input: string): string | null {
  const digits = latinDigits(input).replace(/\D/g, "");
  let national: string | null = null;
  if (digits.startsWith("0092")) national = digits.slice(4);
  else if (digits.startsWith("92") && digits.length === 12)
    national = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11)
    national = digits.slice(1);
  else if (digits.length === 10) national = digits;
  if (!national || !/^3\d{9}$/.test(national)) return null;
  return `+92${national}`;
}
