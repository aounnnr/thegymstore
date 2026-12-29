import Link from "next/link";
import { ContactLines, LegalPage } from "@/components/store/legal";
import { getSettings } from "@/modules/storefront/queries";

export const metadata = {
  title: "Contact Us",
  description: "How to reach The Gym Store about an order or a product.",
};

export default async function ContactPage() {
  const s = await getSettings().catch(() => null);
  const b = s?.business;
  const any = b && (b.phone || b.email || b.address);
  return (
    <LegalPage title="Contact Us" showDate={false}>
      {any ? (
        <ContactLines />
      ) : (
        <p>
          Our contact details are being added. In the meantime you can use the
          chat button on this page or track an existing order below.
        </p>
      )}
      <p>
        Already ordered?{" "}
        <Link href="/track" className="underline">
          Track your order
        </Link>{" "}
        with your order number and phone number. We also call every customer to
        confirm their order.
      </p>
      <p>
        For privacy requests see the{" "}
        <Link href="/data-request" className="underline">
          data request page
        </Link>
        .
      </p>
    </LegalPage>
  );
}
