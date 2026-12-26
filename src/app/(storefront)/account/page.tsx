import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requireCustomer } from "@/lib/customer";
import {
  listAddresses,
  getProfile,
  type Address,
} from "@/modules/accounts/repository";
import {
  deleteAddressAction,
  saveAddressAction,
  saveProfileAction,
} from "./actions";
import { logoutAction } from "./auth-actions";

export const metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};
const input = "w-full rounded border border-neutral-300 px-2 py-1.5 text-sm";
const label = "flex flex-col gap-1 text-xs text-neutral-600";

function AddressFields({ a }: { a?: Address }) {
  return (
    <div className="grid gap-2 md:grid-cols-2">
      {a && <input type="hidden" name="id" value={a.id} />}
      <label className={label}>
        Label (Home, Office…)
        <input name="label" defaultValue={a?.label ?? ""} className={input} />
      </label>
      <label className={label}>
        City
        <input name="city" required defaultValue={a?.city} className={input} />
      </label>
      <label className={`${label} md:col-span-2`}>
        Full address
        <textarea
          name="address"
          required
          rows={2}
          defaultValue={a?.address}
          className={input}
        />
      </label>
      <label className={label}>
        Nearby landmark (optional)
        <input
          name="landmark"
          defaultValue={a?.landmark ?? ""}
          className={input}
        />
      </label>
      <label className="flex items-center gap-2 pt-5 text-sm">
        <input
          type="checkbox"
          name="is_default"
          defaultChecked={a?.is_default}
        />{" "}
        Use as my default address
      </label>
    </div>
  );
}

export default async function AccountPage() {
  const customer = await requireCustomer("/account");
  const [profile, addresses] = await Promise.all([
    getProfile(),
    listAddresses(),
  ]);
  return (
    <main className="mx-auto max-w-2xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">My account</h1>
          <p className="text-sm text-neutral-600">{customer.email}</p>
        </div>
        <form action={logoutAction}>
          <button className="text-sm underline">Log out</button>
        </form>
      </div>

      <p>
        <Link href="/account/orders" className="underline">
          My orders
        </Link>
      </p>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Your details</h2>
        <ActionForm
          action={saveProfileAction}
          submitLabel="Save"
          className="space-y-3"
        >
          <label className={label}>
            Full name
            <input
              name="full_name"
              required
              defaultValue={profile?.full_name ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Mobile number (used to prefill checkout)
            <input
              name="phone"
              type="tel"
              defaultValue={profile?.phone ?? ""}
              placeholder="0300 1234567"
              className={input}
            />
          </label>
        </ActionForm>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Saved addresses</h2>
        {addresses.length === 0 && (
          <p className="text-sm text-neutral-500">No saved addresses yet.</p>
        )}
        {addresses.map((a) => (
          <div key={a.id} className="space-y-2 rounded border p-3">
            {a.is_default && (
              <p className="text-xs font-medium text-green-700">
                Default address
              </p>
            )}
            <ActionForm
              action={saveAddressAction}
              submitLabel="Save address"
              className="space-y-2"
            >
              <AddressFields a={a} />
            </ActionForm>
            <ActionForm
              action={deleteAddressAction}
              submitLabel="Delete"
              danger
              confirm="Delete this address?"
            >
              <input type="hidden" name="id" value={a.id} />
            </ActionForm>
          </div>
        ))}
        <div className="rounded border border-dashed p-3">
          <h3 className="mb-2 text-sm font-semibold">Add an address</h3>
          <ActionForm
            action={saveAddressAction}
            submitLabel="Add address"
            className="space-y-2"
          >
            <AddressFields />
          </ActionForm>
        </div>
      </section>
    </main>
  );
}
