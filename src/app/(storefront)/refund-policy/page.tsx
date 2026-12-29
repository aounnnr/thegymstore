import { LegalPage, ContactLines } from "@/components/store/legal";
import { getPage } from "@/modules/storefront/queries";

export const metadata = {
  title: "Refund Policy",
  description: "How returns and refunds work at The Gym Store.",
};

/**
 * The owner writes this policy in Admin → Content Management (page slug
 * "refund-policy"). Until then we say so plainly instead of inventing terms.
 */
export default async function RefundPage() {
  const page = await getPage("refund-policy").catch(() => null);
  if (!page)
    return (
      <LegalPage title="Refund Policy">
        <p>
          Our refund and return policy has not been published yet. If you have a
          question about returning or exchanging an item, please contact us
          before you order.
        </p>
        <h2>Contact</h2>
        <ContactLines />
      </LegalPage>
    );
  return (
    <LegalPage title={page.title}>
      {page.body
        .split(/\n\s*\n/)
        .filter(Boolean)
        .map((t, i) => (
          <p key={i} className="whitespace-pre-line">
            {t}
          </p>
        ))}
      <h2>Contact</h2>
      <ContactLines />
    </LegalPage>
  );
}
