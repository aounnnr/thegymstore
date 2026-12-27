"use client";

import { usePathname } from "next/navigation";

/** The home page is full-bleed (it lays out its own sections); every other page sits in a centered container. */
export function PageShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/") return <main className="flex-1">{children}</main>;
  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-gutter-md py-gutter-xl sm:px-gutter-lg">
      {children}
    </div>
  );
}
