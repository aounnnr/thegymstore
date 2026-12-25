import { requireAdmin } from "@/lib/admin/auth";

export default async function AdminHome() {
  await requireAdmin();
  return (
    <section>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-2 text-neutral-600">
        Signed in. Products, orders, analytics and settings arrive in the next
        modules.
      </p>
    </section>
  );
}
