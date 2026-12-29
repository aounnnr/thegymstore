import Link from "next/link";
import { ContactLines, LegalPage } from "@/components/store/legal";

export const metadata = {
  title: "Terms of Service",
  description: "The terms that apply when you order from The Gym Store.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        By placing an order or creating an account you agree to these terms.
      </p>
      <h2>Ordering</h2>
      <ul>
        <li>
          Placing an order is a request to buy. We confirm every order by phone
          before dispatch, and an order is only accepted once we have confirmed
          it.
        </li>
        <li>
          We may cancel an order we cannot confirm (for example if we cannot
          reach you), if an item is unavailable, or if there is an obvious price
          or listing error. We will tell you if we do.
        </li>
        <li>You must give correct name, phone and address details.</li>
      </ul>
      <h2>Prices and payment</h2>
      <ul>
        <li>All prices are in Pakistani rupees (PKR).</li>
        <li>
          Payment is cash on delivery only. The shipping fee, if any, is shown
          as a separate line before you order and is included in the total.
        </li>
        <li>
          Discount codes follow the conditions shown with them (for example a
          minimum order or an expiry date) and cannot be exchanged for cash.
        </li>
      </ul>
      <h2>Delivery</h2>
      <p>
        We deliver across Pakistan through courier partners. Delivery times are
        estimates, not guarantees. If you refuse or cannot be reached at
        delivery, the order may be marked refused or returned, and we may take
        this into account for future orders.
      </p>
      <h2>Returns and refunds</h2>
      <p>
        See our{" "}
        <Link href="/refund-policy" className="underline">
          Refund policy
        </Link>
        .
      </p>
      <h2>Reviews</h2>
      <p>
        Reviews can be left only by customers who received the product. We
        publish reviews after checking them and do not alter their content.
      </p>
      <h2>Using this website</h2>
      <p>
        Do not misuse the site, attempt to break or overload it, or place orders
        you do not intend to accept. Product photos and descriptions are
        provided for information; colours and finish may vary slightly.
      </p>
      <h2>Our responsibility</h2>
      <p>
        We are responsible for delivering what you ordered in the condition
        described. To the extent the law allows, we are not liable for indirect
        losses. Nothing here limits any rights you have under the law.
      </p>
      <h2>Age</h2>
      <p>
        You must be 18 or older, or have a parent or guardian&apos;s permission.
      </p>
      <h2>Governing law and contact</h2>
      <p>These terms are governed by the laws of Pakistan.</p>
      <ContactLines />
    </LegalPage>
  );
}
