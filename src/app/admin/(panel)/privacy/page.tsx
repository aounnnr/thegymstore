import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import { listDataRequests } from "@/modules/ops/repository";
import { closeRequestAction, eraseRequestAction } from "./actions";

export const metadata = { title: "Privacy requests" };

export default async function PrivacyAdminPage() {
  await requireAdmin();
  const rows = await listDataRequests();
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Privacy requests</h1>
      <p className="text-sm opacity-70">
        Phone the customer on the number below to confirm it is really them
        before erasing anything. Erasing keeps order amounts and items but
        removes name, phone, address and notes, and deletes the sign-in account.
        For an &quot;export&quot; request, copy their details from Customers and
        Orders and send them yourself.
      </p>
      {rows.map((r) => (
        <div key={r.id} className="space-y-2 rounded border p-3 text-sm">
          <div>
            <strong>
              {r.kind === "delete" ? "Delete data" : "Export data"}
            </strong>{" "}
            · {r.name} · {r.phone}
            {r.email ? ` · ${r.email}` : ""} ·{" "}
            {new Date(r.created_at).toLocaleDateString("en-GB", {
              timeZone: "Asia/Karachi",
            })}{" "}
            · <em>{r.status}</em>
          </div>
          {r.note && <p>{r.note}</p>}
          {r.status === "open" && (
            <div className="flex flex-wrap gap-2">
              {r.kind === "delete" && (
                <ActionForm
                  action={eraseRequestAction}
                  submitLabel="Erase"
                  danger
                  confirm="This permanently removes the personal data."
                >
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="phone" value={r.phone} />
                  <input type="hidden" name="email" value={r.email ?? ""} />
                </ActionForm>
              )}
              <ActionForm action={closeRequestAction} submitLabel="Mark done">
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="status" value="done" />
              </ActionForm>
              <ActionForm
                action={closeRequestAction}
                submitLabel="Reject"
                danger
              >
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="status" value="rejected" />
              </ActionForm>
            </div>
          )}
        </div>
      ))}
      {rows.length === 0 && <p className="text-sm">No requests.</p>}
    </section>
  );
}
