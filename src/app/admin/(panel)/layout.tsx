import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin/auth";
import { countByStatus } from "@/modules/orders/admin-repository";
import { ChatWidget } from "@/modules/chat/chat-widget";
import { adminChatAction } from "./ai-actions";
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
      <ChatWidget
        action={adminChatAction}
        title="Admin assistant"
        greeting="Hi! Ask me how to use the admin panel, the order workflow, or for product title ideas. I cannot change anything in the store."
        placeholder="Ask the assistant"
      />
    </AdminShell>
  );
}
