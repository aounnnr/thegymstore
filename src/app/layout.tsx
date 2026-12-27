import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TheGYMStore", template: "%s | TheGYMStore" },
  description: "TheGYMStore online store.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Afacad+Flux:wght@400;600&family=Sofia+Sans+Semi+Condensed:wght@700;800&family=Source+Code+Pro:wght@500;600&display=swap"
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
