import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin/auth";
import { countByStatus } from "@/modules/orders/admin-repository";
import { logoutAction } from "./actions";

export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin(); // second check, in addition to the proxy
  const pending = await countByStatus()
    .then((c) => c.pending_verification ?? 0)
    .catch(() => 0);
  return (
    <AdminShell pending={pending} logout={logoutAction}>
      {children}
    </AdminShell>
  );
}
