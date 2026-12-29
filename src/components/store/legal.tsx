import type { ReactNode } from "react";
import { getSettings } from "@/modules/storefront/queries";

export const LEGAL_UPDATED = "29 December 2026";

export function LegalPage({
  title,
  children,
  showDate = true,
}: {
  title: string;
  children: ReactNode;
  showDate?: boolean;
}) {
  return (
    <main className="mx-auto max-w-2xl space-y-5">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {showDate && (
          <p className="text-sm text-neutral-600">
            Last updated: {LEGAL_UPDATED}
          </p>
        )}
      </header>
      <div className="space-y-4 leading-relaxed text-neutral-800 [&_h2]:pt-2 [&_h2]:text-xl [&_h2]:font-bold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </main>
  );
}

/** Who to contact: only shows what the owner has actually filled in. */
export async function ContactLines() {
  const { business: b } = await getSettings().catch(() => ({
    business: { name: "", address: "", phone: "", email: "", hours: "" },
  }));
  const lines = [
    b.name && ["Business", b.name],
    b.address && ["Address", b.address],
    b.phone && ["Phone", b.phone],
    b.email && ["Email", b.email],
    b.hours && ["Hours", b.hours],
  ].filter(Boolean) as [string, string][];
  if (lines.length === 0)
    return (
      <p>
        Contact details are shown on our{" "}
        <a className="underline" href="/contact">
          Contact page
        </a>
        .
      </p>
    );
  return (
    <ul>
      {lines.map(([k, v]) => (
        <li key={k}>
          <strong>{k}:</strong> {v}
        </li>
      ))}
    </ul>
  );
}
