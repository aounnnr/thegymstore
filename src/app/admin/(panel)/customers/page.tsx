import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { listCustomers } from "@/modules/ops/repository";
import { formatPkr } from "@/modules/catalog/helpers";

export const metadata = { title: "Customers" };
const input = "rounded border border-neutral-300 px-2 py-1 text-sm";
const date = (d: string | null) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi" })
    : "-";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin();
  const { q } = await searchParams;
  const rows = await listCustomers(q?.trim() || undefined);
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Customers</h1>
      <p className="text-sm opacity-70">
        One record per phone number (guest or account). Failed orders mean
        refused or returned.
      </p>
      <form className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search name or phone"
          className={input}
        />
        <button className="rounded border px-3 py-1 text-sm">Search</button>
      </form>
      <div className="overflow-x-auto rounded border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-xs uppercase opacity-70">
              <th className="p-2">Customer</th>
              <th className="p-2">Phone</th>
              <th className="p-2">Orders</th>
              <th className="p-2">Delivered</th>
              <th className="p-2">Failed</th>
              <th className="p-2">Spent (delivered)</th>
              <th className="p-2">Last order</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="p-2">
                  <Link href={`/admin/customers/${c.id}`} className="underline">
                    {c.name || "(no name)"}
                  </Link>
                  {c.failed > 0 && (
                    <span className="ml-2 text-xs text-red-500">risk</span>
                  )}
                </td>
                <td className="p-2">{c.phone}</td>
                <td className="p-2">{c.orders}</td>
                <td className="p-2">{c.delivered}</td>
                <td className="p-2">{c.failed}</td>
                <td className="p-2">{formatPkr(c.spent)}</td>
                <td className="p-2">{date(c.last_order)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="p-3 text-sm">No customers found.</p>
        )}
      </div>
    </section>
  );
}
