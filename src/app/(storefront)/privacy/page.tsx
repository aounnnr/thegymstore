import Link from "next/link";
import { ContactLines, LegalPage } from "@/components/store/legal";

export const metadata = {
  title: "Privacy Policy",
  description:
    "What personal information The Gym Store collects, why, who sees it and how you can have it removed.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        This explains what we collect when you browse or order, why we need it,
        and what you can do about it. We only ask for what is needed to deliver
        your order.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Orders:</strong> your name, mobile number, city, full address,
          optional landmark and order notes, and what you ordered.
        </li>
        <li>
          <strong>Accounts (optional):</strong> your name, email and a password
          (stored only as a secure hash by our sign-in provider). If you choose
          &quot;Continue with Google&quot;, Google tells us your name and email.
        </li>
        <li>
          <strong>Chat:</strong> messages you type into the chat assistant.
          Please do not type personal details into it.
        </li>
        <li>
          <strong>Technical:</strong> your IP address, used briefly to stop
          abuse (rate limiting). If you accept it in Cookie settings, we also
          remember the campaign link you arrived from (utm tags) and save it
          with your order.
        </li>
      </ul>
      <h2>Why we use it</h2>
      <ul>
        <li>To phone you and confirm the order before dispatch.</li>
        <li>
          To pack, ship and deliver it, and to handle refusals or returns.
        </li>
        <li>To show your order history and let you track an order.</li>
        <li>To keep accounting records and prevent fraud and misuse.</li>
      </ul>
      <p>
        We do not sell your information and we do not send marketing emails or
        messages.
      </p>
      <h2>Who receives it</h2>
      <ul>
        <li>
          <strong>Our supplier and the courier</strong> receive your name,
          phone, address and items so the parcel can be delivered.
        </li>
        <li>
          <strong>Service providers</strong> that run the shop for us: our
          hosting provider (Netlify), our database and sign-in provider
          (Supabase), and Google if you use Google login.
        </li>
        <li>
          <strong>AI providers</strong> (Groq and OpenAI) process what you type
          in the chat assistant to produce replies. Your orders and contact
          details are never sent to them.
        </li>
      </ul>
      <h2>How long we keep it</h2>
      <p>
        Order records are kept for accounting. When you ask us to delete your
        data, we remove your name, phone, address and notes from them and keep
        only the amounts and items, which no longer identify you.
      </p>
      <h2>Your choices</h2>
      <ul>
        <li>
          Ask for a copy of your data, a correction, or deletion on our{" "}
          <Link href="/data-request" className="underline">
            data request page
          </Link>
          .
        </li>
        <li>
          Change your cookie and storage choices at any time in{" "}
          <Link href="/cookies" className="underline">
            Cookie settings
          </Link>
          .
        </li>
        <li>Shop without an account: guest checkout is always available.</li>
      </ul>
      <h2>Children</h2>
      <p>
        Our shop is for adults. People under 18 should only order with a parent
        or guardian&apos;s permission, and we do not knowingly collect data from
        children for any other purpose.
      </p>
      <h2>Contact</h2>
      <ContactLines />
    </LegalPage>
  );
}
