import { WishlistView } from "./view";

export const metadata = {
  title: "Saved items",
  robots: { index: false, follow: true },
};

export default function WishlistPage() {
  return (
    <main className="space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">Saved items</h1>
      <p className="text-sm text-neutral-600">
        Kept on this device only. Nothing is sent to us until you order.
      </p>
      <WishlistView />
    </main>
  );
}
