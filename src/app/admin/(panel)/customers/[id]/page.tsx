import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import { getCustomer } from "@/modules/ops/repository";
import { formatPkr } from "@/modules/catalog/helpers";
import {
  STATUS_LABEL,
  type OrderStatus,
} from "@/modules/orders/admin-repository";
import { saveCustomerNotesAction } from "../actions";

export const metadata = { title: "Customer" };

export default async function CustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await getCustomer(id);
  if (!r) notFound();
  const { customer: c, orders } = r;
  return (
    <section className="space-y-6">
      <Link href="/admin/customers" className="text-sm underline">
        ← Customers
      </Link>
      <h1 className="text-2xl font-semibold">{c.name || "(no name)"}</h1>
      <p className="text-sm">{c.phone}</p>
      <ActionForm
        action={saveCustomerNotesAction}
        submitLabel="Save notes"
        className="max-w-xl space-y-2 rounded border p-4"
      >
        <input type="hidden" name="id" value={c.id} />
        <label className="flex flex-col text-xs">
          Private notes (never shown to the customer)
          <textarea
            name="notes"
            rows={3}
            defaultValue={c.notes ?? ""}
            className="rounded border border-neutral-300 px-2 py-1 text-sm"
          />
        </label>
      </ActionForm>
      <h2 className="font-semibold">Orders ({orders.length})</h2>
      <ul className="space-y-1 text-sm">
        {orders.map((o) => (
          <li key={o.id}>
            <Link href={`/admin/orders/${o.id}`} className="underline">
              {o.order_number}
            </Link>{" "}
            · {STATUS_LABEL[o.status as OrderStatus] ?? o.status} ·{" "}
            {formatPkr(o.total)} · {o.city} ·{" "}
            {new Date(o.created_at).toLocaleDateString("en-GB", {
              timeZone: "Asia/Karachi",
            })}
          </li>
        ))}
      </ul>
    </section>
  );
}
