import Link from "next/link";
import { ClearCart } from "@/modules/cart/clear-cart";
import { Survey } from "./survey";

export const metadata = {
  title: "Order received",
  robots: { index: false, follow: false },
};

export default async function OrderPlaced({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;
  const number = /^GS-\d{3,9}$/.test(order ?? "") ? order : null;
  return (
    <main className="mx-auto max-w-xl space-y-4">
      <ClearCart />
      <h1 className="text-2xl font-semibold">
        Thank you, your order is received
      </h1>
      {number && (
        <p className="text-lg">
          Order number: <strong>{number}</strong>
        </p>
      )}
      <p>
        We will call you shortly on the number you gave us to confirm your
        order. Your order is dispatched only after that call. Please keep your
        phone nearby.
      </p>
      <p className="text-sm text-neutral-600">
        Pay cash when it arrives. You can follow your order any time with your
        order number and phone number.
      </p>
      {number && <Survey order={number} />}
      <p className="flex gap-4">
        <Link href="/track" className="underline">
          Track your order
        </Link>
        <Link href="/products" className="underline">
          Keep shopping
        </Link>
      </p>
    </main>
  );
}
