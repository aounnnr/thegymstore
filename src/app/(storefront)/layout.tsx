import "@fontsource/sofia-sans-semi-condensed/700.css";
import "@fontsource/sofia-sans-semi-condensed/800.css";
import "@fontsource/afacad-flux/400.css";
import "@fontsource/afacad-flux/600.css";
import "@fontsource/source-code-pro/500.css";
import "@fontsource/source-code-pro/600.css";
import "material-symbols/outlined.css";
import { PageShell } from "@/components/store/page-shell";
import { SiteFooter } from "@/components/store/site-footer";
import { OfflineBanner } from "@/components/offline-banner";
import { CookieBanner } from "@/components/store/cookie-banner";
import { SiteHeader } from "@/components/store/site-header";
import { formatPkr } from "@/modules/catalog/helpers";
import { chatAction } from "@/app/(storefront)/chat/actions";
import { ChatWidget } from "@/modules/chat/chat-widget";
import { UtmCapture } from "@/modules/cart/utm-capture";
import {
  getCategories,
  getPages,
  getSettings,
} from "@/modules/storefront/queries";

export const dynamic = "force-dynamic";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, categories, pages] = await Promise.all([
    getSettings().catch(() => null),
    getCategories().catch(() => []),
    getPages().catch(() => []),
  ]);
  const shippingNote = settings?.shipping_fee_enabled
    ? `Shipping: ${formatPkr(settings.shipping_fee_amount)} per order.`
    : "Free shipping across Pakistan.";
  return (
    <div className="store flex min-h-screen flex-1 flex-col bg-surface font-body text-on-surface antialiased selection:bg-primary selection:text-on-primary">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <OfflineBanner />
      <UtmCapture />
      <CookieBanner />
      <ChatWidget action={chatAction} />
      {settings?.announcement && (
        <div className="bg-primary px-4 py-2 text-center font-label text-label-md text-on-primary">
          {settings.announcement}
        </div>
      )}
      <SiteHeader />
      <PageShell>{children}</PageShell>
      <SiteFooter
        categories={categories}
        pages={pages}
        business={settings?.business}
        shippingNote={shippingNote}
      />
    </div>
  );
}
