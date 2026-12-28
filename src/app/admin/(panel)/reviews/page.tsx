import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import { listReviews } from "@/modules/ops/repository";
import { deleteReviewAction, reviewStatusAction } from "./actions";

export const metadata = { title: "Reviews" };
const TABS = ["pending", "approved", "rejected"] as const;

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();
  const { status: s } = await searchParams;
  const status = TABS.find((t) => t === s) ?? "pending";
  const rows = await listReviews(status);
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Reviews</h1>
      <p className="text-sm opacity-70">
        Only customers with a delivered order for the product can leave a
        review, and nothing is shown on the store until you approve it. Reviews
        are never edited or invented.
      </p>
      <nav className="flex gap-3 text-sm">
        {TABS.map((t) => (
          <Link
            key={t}
            href={`/admin/reviews?status=${t}`}
            className={t === status ? "font-semibold underline" : "opacity-70"}
          >
            {t[0].toUpperCase() + t.slice(1)}
          </Link>
        ))}
      </nav>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.id} className="space-y-1 rounded border p-3 text-sm">
            <div>
              <strong>{r.product}</strong> · {"★".repeat(r.rating)}
              {"☆".repeat(5 - r.rating)} · {r.customer_name}
            </div>
            <p>{r.body}</p>
            <div className="flex flex-wrap gap-2">
              {status !== "approved" && (
                <ActionForm action={reviewStatusAction} submitLabel="Approve">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value="approved" />
                </ActionForm>
              )}
              {status !== "rejected" && (
                <ActionForm
                  action={reviewStatusAction}
                  submitLabel="Reject"
                  danger
                >
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value="rejected" />
                </ActionForm>
              )}
              <ActionForm
                action={deleteReviewAction}
                submitLabel="Delete"
                danger
                confirm="Delete this review?"
              >
                <input type="hidden" name="id" value={r.id} />
              </ActionForm>
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="text-sm">Nothing here.</p>}
      </div>
    </section>
  );
}
