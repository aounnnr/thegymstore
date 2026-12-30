import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requireCustomer } from "@/lib/customer";
import {
  listAddresses,
  getProfile,
  listMyOrders,
  listMyReviews,
  type Address,
} from "@/modules/accounts/repository";
import {
  deleteAddressAction,
  saveAddressAction,
  saveProfileAction,
} from "./actions";
import { logoutAction } from "./auth-actions";
import { formatPkr } from "@/modules/catalog/helpers";
import { CUSTOMER_STATUS_LABEL, karachiTime } from "@/modules/orders/labels";

const REVIEW_STATUS = {
  pending: "Waiting for approval",
  approved: "Published",
  rejected: "Not published",
} as const;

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
  const [profile, addresses, orders, reviews] = await Promise.all([
    getProfile(),
    listAddresses(),
    listMyOrders(customer.id).catch(() => null),
    listMyReviews(customer.id).catch(() => null),
  ]);
  const defaultAddress = addresses.find((a) => a.is_default) ?? addresses[0];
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

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Recent orders</h2>
          <Link href="/account/orders" className="text-sm underline">
            All orders
          </Link>
        </div>
        {orders === null ? (
          <p role="alert" className="text-sm text-red-600">
            We could not load your orders right now.
          </p>
        ) : orders.length === 0 ? (
          <p className="text-sm text-neutral-500">
            No orders yet. Orders you place while logged in appear here.
          </p>
        ) : (
          <ul className="space-y-2">
            {orders.slice(0, 3).map((o) => (
              <li key={o.order_number} className="card text-sm">
                <Link
                  href={`/account/orders/${o.order_number}`}
                  className="font-medium underline"
                >
                  {o.order_number}
                </Link>
                <span className="ml-2 text-neutral-500">
                  {karachiTime(o.created_at)}
                </span>
                <p>
                  {CUSTOMER_STATUS_LABEL[o.status] ?? o.status} ·{" "}
                  {formatPkr(o.total)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Your reviews</h2>
        {reviews === null ? (
          <p role="alert" className="text-sm text-red-600">
            We could not load your reviews right now.
          </p>
        ) : reviews.length === 0 ? (
          <p className="text-sm text-neutral-500">
            You have not written any reviews yet. After an order is delivered,
            you can review it on the product page.
          </p>
        ) : (
          <ul className="space-y-2">
            {reviews.map((r) => (
              <li key={r.id} className="card text-sm">
                <Link
                  href={`/products/${r.product_slug}`}
                  className="font-medium underline"
                >
                  {r.product_title}
                </Link>
                <p>
                  {"★".repeat(r.rating)}
                  {"☆".repeat(5 - r.rating)}{" "}
                  <span className="text-neutral-500">
                    {REVIEW_STATUS[r.status]}
                  </span>
                </p>
                <p className="whitespace-pre-line text-neutral-700">{r.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Your saved preferences</h2>
        <dl className="card space-y-1 text-sm">
          <div>
            <dt className="inline text-neutral-500">Payment method: </dt>
            <dd className="inline">
              Cash on delivery (our only payment method, so no card details are
              ever saved)
            </dd>
          </div>
          <div>
            <dt className="inline text-neutral-500">Mobile number: </dt>
            <dd className="inline">{profile?.phone || "Not saved yet"}</dd>
          </div>
          <div>
            <dt className="inline text-neutral-500">Default address: </dt>
            <dd className="inline">
              {defaultAddress
                ? `${defaultAddress.address}, ${defaultAddress.city}`
                : "Not saved yet"}
            </dd>
          </div>
        </dl>
        <p className="text-xs text-neutral-500">
          Your number and default address prefill checkout.{" "}
          <Link href="/wishlist" className="underline">
            View saved items
          </Link>{" "}
          (kept on this device).
        </p>
      </section>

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
          <div key={a.id} className="space-y-2 card">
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
