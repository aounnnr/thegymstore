import { LegalPage } from "@/components/store/legal";
import { CookieSettings } from "@/components/store/cookie-settings";

export const metadata = {
  title: "Cookie Policy & Settings",
  description:
    "What this website stores on your device and how to change your choice.",
};

const rows: [string, string, string, string][] = [
  ["Cart", "Items you added to your cart", "Essential", "Until you clear it"],
  [
    "Sign-in",
    "Keeps you logged in (only if you have an account)",
    "Essential",
    "Session / up to 1 week",
  ],
  [
    "Your choice",
    "Remembers this cookie decision",
    "Essential",
    "Until you change it",
  ],
  [
    "Saved items",
    "Products you hearted, kept on this device only",
    "You asked for it",
    "Until you remove them",
  ],
  [
    "Campaign tags",
    "Which link or ad you came from, saved with your order",
    "Only if you accept",
    "Until you order or opt out",
  ],
];

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie Policy &amp; Settings">
      <p>
        This website stores a small amount of information on your device. We do
        not use advertising or third-party tracking cookies, and we do not load
        analytics services from other companies.
      </p>
      <CookieSettings />
      <h2>What is stored</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-300">
              <th className="py-2 pr-3">Name</th>
              <th className="py-2 pr-3">Purpose</th>
              <th className="py-2 pr-3">Type</th>
              <th className="py-2">Kept</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]} className="border-b border-neutral-200 align-top">
                {r.map((c, i) => (
                  <td key={i} className="py-2 pr-3">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>You can also clear this data any time in your browser settings.</p>
    </LegalPage>
  );
}
