import { CartView } from "@/modules/cart/cart-view";

export const metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">Your cart</h1>
      <CartView />
    </main>
  );
}
