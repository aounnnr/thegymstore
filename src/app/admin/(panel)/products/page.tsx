import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { listProducts } from "@/modules/catalog/repository";
import { formatPkr } from "@/modules/catalog/helpers";

export const metadata = { title: "Products" };

const STATUS_STYLE: Record<string, string> = {
  published: "bg-green-100 text-green-800",
  draft: "bg-neutral-100 text-neutral-700",
  archived: "bg-amber-100 text-amber-800",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin();
  const { q } = await searchParams;
  const products = await listProducts(q?.trim() || undefined);
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Link
          href="/admin/products/new"
          className="rounded bg-black px-3 py-1.5 text-sm text-white"
        >
          Add product
        </Link>
      </div>
      <form className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search by title"
          className="rounded border border-neutral-300 px-2 py-1 text-sm"
        />
        <button className="rounded border px-3 py-1 text-sm">Search</button>
      </form>
      <div className="overflow-x-auto rounded border">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
            <tr>
              <th className="p-2">Title</th>
              <th className="p-2">Status</th>
              <th className="p-2">Variants</th>
              <th className="p-2">Price</th>
              <th className="p-2">Margin</th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 && (
              <tr>
                <td colSpan={5} className="p-4 text-neutral-500">
                  No products yet.
                </td>
              </tr>
            )}
            {products.map((p) => {
              const prices = p.product_variants.map((v) =>
                Number(v.selling_price),
              );
              const withCost = p.product_variants.filter(
                (v) => v.supplier_cost !== null,
              );
              const margin = withCost.length
                ? Math.min(
                    ...withCost.map(
                      (v) => Number(v.selling_price) - Number(v.supplier_cost),
                    ),
                  )
                : null;
              return (
                <tr key={p.id} className="border-t">
                  <td className="p-2">
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="underline"
                    >
                      {p.title}
                    </Link>
                  </td>
                  <td className="p-2">
                    <span
                      className={`rounded px-2 py-0.5 text-xs ${STATUS_STYLE[p.status]}`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="p-2">{p.product_variants.length}</td>
                  <td className="p-2">
                    {prices.length ? formatPkr(Math.min(...prices)) : "-"}
                  </td>
                  <td className="p-2">
                    {margin === null ? "-" : `${formatPkr(margin)} min`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
