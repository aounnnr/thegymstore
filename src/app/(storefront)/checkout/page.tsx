import { CheckoutForm } from "@/modules/cart/checkout-form";

export const metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">Checkout</h1>
      <CheckoutForm />
    </main>
  );
}
