import Link from "next/link";
import { Brand } from "./site-header";

const link = "transition-colors hover:text-on-surface";

export function SiteFooter({
  categories,
  pages = [],
  business,
  shippingNote,
}: {
  categories: { id: string; name: string; slug: string }[];
  pages?: { slug: string; title: string }[];
  business?: { name: string; address: string; phone: string; email: string };
  shippingNote: string;
}) {
  return (
    <footer
      id="footer"
      className="border-t border-outline-variant bg-surface-container"
    >
      <div className="mx-auto max-w-7xl px-gutter-md py-section-sm sm:px-gutter-lg">
        <div className="grid grid-cols-1 gap-gutter-xl border-b border-outline-variant pb-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-4">
            <Brand />
            <p className="max-w-xs font-body text-body-sm text-on-surface-variant">
              Fitness gear, strength equipment and training essentials,
              delivered across Pakistan.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="font-label text-label-md uppercase tracking-wider text-on-surface">
              Shop
            </h3>
            <ul className="flex flex-col gap-2 font-body text-body-sm text-on-surface-variant">
              {categories.slice(0, 5).map((c) => (
                <li key={c.id}>
                  <Link href={`/products?category=${c.slug}`} className={link}>
                    {c.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/products" className={link}>
                  All Products
                </Link>
              </li>
            </ul>
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="font-label text-label-md uppercase tracking-wider text-on-surface">
              Customer Support
            </h3>
            <ul className="flex flex-col gap-2 font-body text-body-sm text-on-surface-variant">
              <li>
                <Link href="/track" className={link}>
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/account" className={link}>
                  My Account
                </Link>
              </li>
              <li>
                <Link href="/cart" className={link}>
                  Your Cart
                </Link>
              </li>
              <li>
                <Link href="/contact" className={link}>
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className={link}>
                  Saved Items
                </Link>
              </li>
              {pages.map((p) => (
                <li key={p.slug}>
                  <Link href={`/pages/${p.slug}`} className={link}>
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="font-label text-label-md uppercase tracking-wider text-on-surface">
              Delivery &amp; Payment
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              {shippingNote} Cash on delivery. We confirm every order by phone
              before dispatch.
            </p>
            {business &&
              (business.phone || business.email || business.address) && (
                <address className="font-body text-body-sm not-italic text-on-surface-variant">
                  {business.name && <div>{business.name}</div>}
                  {business.address && <div>{business.address}</div>}
                  {business.phone && <div>{business.phone}</div>}
                  {business.email && <div>{business.email}</div>}
                </address>
              )}
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-4 pt-6 sm:flex-row">
          <p className="font-body text-body-sm text-on-surface-variant">
            © {new Date().getFullYear()} THE GYM STORE Pakistan. All rights
            reserved.
          </p>
          <nav
            aria-label="Legal"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-body text-body-sm text-on-surface-variant"
          >
            <Link href="/privacy" className={link}>
              Privacy
            </Link>
            <Link href="/terms" className={link}>
              Terms
            </Link>
            <Link href="/refund-policy" className={link}>
              Refunds
            </Link>
            <Link href="/cookies" className={link}>
              Cookie settings
            </Link>
            <span className="rounded-sm border border-outline-variant bg-surface px-2.5 py-1 font-label text-label-sm text-on-surface">
              Cash on Delivery
            </span>
          </nav>
        </div>
      </div>
    </footer>
  );
}
