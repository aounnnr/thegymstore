import type { Metadata } from "next";
import "./globals.css";

const siteUrl = (process.env.SITE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "TheGYMStore", template: "%s | TheGYMStore" },
  description: "TheGYMStore online store.",
  openGraph: {
    type: "website",
    siteName: "TheGYMStore",
    locale: "en_PK",
    images: [{ url: "/og-default.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
