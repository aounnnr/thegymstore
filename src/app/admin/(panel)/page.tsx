import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import {
  countByStatus,
  STATUSES,
  STATUS_LABEL,
} from "@/modules/orders/admin-repository";

export default async function AdminHome() {
  await requireAdmin();
  let counts: Record<string, number> | null = null;
  let detail = "";
  try {
    counts = await countByStatus();
  } catch (e) {
    detail = e instanceof Error ? e.message : "";
  }
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      {counts === null ? (
        <p role="alert" className="text-red-600">
          Could not load order counts. Check the database connection.
          {detail && (
            <span className="mt-1 block text-sm text-neutral-400">
              Details: {detail}
            </span>
          )}
        </p>
      ) : (
        <>
          {(counts.pending_verification ?? 0) > 0 && (
            <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">
              <Link
                href="/admin/orders?status=pending_verification"
                className="font-semibold underline"
              >
                {counts.pending_verification} order(s) waiting for a
                confirmation call
              </Link>
            </p>
          )}
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {STATUSES.map((s) => (
              <li key={s}>
                <Link
                  href={`/admin/orders?status=${s}`}
                  className="block rounded border p-3"
                >
                  <span className="block text-2xl font-semibold">
                    {counts[s] ?? 0}
                  </span>
                  <span className="text-sm text-neutral-600">
                    {STATUS_LABEL[s]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-sm text-neutral-600">
            Sales, margin and analytics charts come in a later module.
          </p>
        </>
      )}
    </section>
  );
}
