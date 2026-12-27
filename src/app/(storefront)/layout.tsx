import "@fontsource/sofia-sans-semi-condensed/700.css";
import "@fontsource/sofia-sans-semi-condensed/800.css";
import "@fontsource/afacad-flux/400.css";
import "@fontsource/afacad-flux/600.css";
import "@fontsource/source-code-pro/500.css";
import "@fontsource/source-code-pro/600.css";
import "material-symbols/outlined.css";
import { PageShell } from "@/components/store/page-shell";
import { SiteFooter } from "@/components/store/site-footer";
import { SiteHeader } from "@/components/store/site-header";
import { formatPkr } from "@/modules/catalog/helpers";
import { chatAction } from "@/app/(storefront)/chat/actions";
import { ChatWidget } from "@/modules/chat/chat-widget";
import { UtmCapture } from "@/modules/cart/utm-capture";
import { getCategories, getSettings } from "@/modules/storefront/queries";

export const dynamic = "force-dynamic";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, categories] = await Promise.all([
    getSettings().catch(() => null),
    getCategories().catch(() => []),
  ]);
  const shippingNote = settings?.shipping_fee_enabled
    ? `Shipping: ${formatPkr(settings.shipping_fee_amount)} per order.`
    : "Free shipping across Pakistan.";
  return (
    <div className="store flex min-h-screen flex-1 flex-col bg-surface font-body text-on-surface antialiased selection:bg-primary selection:text-on-primary">
      <UtmCapture />
      <ChatWidget action={chatAction} />
      <SiteHeader />
      <PageShell>{children}</PageShell>
      <SiteFooter categories={categories} shippingNote={shippingNote} />
    </div>
  );
}
