import { LegalPage } from "@/components/store/legal";
import { DataRequestForm } from "./form";

export const metadata = {
  title: "Delete or export my data",
  description:
    "Ask The Gym Store to delete your personal data or send you a copy.",
};

export default function DataRequestPage() {
  return (
    <LegalPage title="Delete or export my data" showDate={false}>
      <p>
        You can ask us to delete your personal data or send you a copy. To make
        sure nobody else can do this in your name, we phone you on the number
        you enter before we act.
      </p>
      <ul>
        <li>
          Deletion removes your name, phone, address and notes from your orders
          and deletes your account if you have one. We keep the order amounts
          and items for accounting, without anything that identifies you.
        </li>
        <li>
          We cannot delete while an order of yours is still on its way. We will
          tell you if that is the case.
        </li>
      </ul>
      <DataRequestForm />
    </LegalPage>
  );
}
