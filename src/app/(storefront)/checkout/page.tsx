import { getCustomer } from "@/lib/customer";
import { getProfile, listAddresses } from "@/modules/accounts/repository";
import { CheckoutForm } from "@/modules/cart/checkout-form";

export const metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const customer = await getCustomer();
  let prefill: Record<string, string> | undefined;
  if (customer) {
    try {
      const [profile, addresses] = await Promise.all([
        getProfile(),
        listAddresses(),
      ]);
      const a = addresses.find((x) => x.is_default) ?? addresses[0];
      prefill = {
        name: profile?.full_name ?? "",
        phone: profile?.phone ?? "",
        city: a?.city ?? "",
        address: a?.address ?? "",
        landmark: a?.landmark ?? "",
      };
    } catch {
      prefill = undefined; // checkout still works without saved details
    }
  }
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">Checkout</h1>
      <CheckoutForm
        prefill={prefill}
        email={customer?.email ?? null}
        signedIn={Boolean(customer)}
      />
    </main>
  );
}
