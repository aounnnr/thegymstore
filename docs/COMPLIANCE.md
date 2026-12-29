# Compliance, trust and launch checklist

This is an engineering checklist, **not legal advice**. Have a lawyer or qualified adviser review the Privacy, Terms and Refund pages and your business registration before launch.

## Status of the 20 items

| #   | Item                     | Status                                                                                                                                                                                                               |
| --- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Privacy policy           | Built (`/privacy`), written from what the code really does. Review it.                                                                                                                                               |
| 2   | Terms of service         | Built (`/terms`). Review it.                                                                                                                                                                                         |
| 3   | Refund policy            | Page built (`/refund-policy`) but **you must write the policy** (Admin → Content Management, page slug `refund-policy`). Until then it says "not published yet"; nothing is invented.                                |
| 4   | Cookie policy            | Built (`/cookies`), lists every item stored.                                                                                                                                                                         |
| 5   | Cookie banner            | Built. Equal buttons ("Essential only" / "Accept all"); nothing optional runs before a choice.                                                                                                                       |
| 6   | Check form consents      | Checkout and sign-up have an unticked, required consent box (terms + privacy + age). Enforced on the server too.                                                                                                     |
| 7   | Collect only needed data | Checkout asks only name, phone, city, address; landmark and notes optional; email only for accounts.                                                                                                                 |
| 8   | Audit third-party SDKs   | None loaded in the browser (no analytics, ads, pixels, chat SDKs, external fonts). Server-side services: Supabase, Netlify, Groq/OpenAI (chat text only), Google sign-in (optional). Re-audit if you add any script. |
| 9   | Remove dark patterns     | No countdowns, no fake scarcity, no pre-ticked boxes, no hidden extras, equal cookie buttons, discount badge only for real compare-at prices.                                                                        |
| 10  | No hidden fees           | Shipping is a separate line on product, cart and checkout; total includes it; COD only.                                                                                                                              |
| 11  | No fake reviews          | Reviews only from delivered orders, owner-approved, never edited. No ratings shown without reviews.                                                                                                                  |
| 12  | No unsupported claims    | Removed "premium", "commercial-gym", "warehouse", "zero risk" wording. Re-check any new copy.                                                                                                                        |
| 13  | Alt text                 | Product, category and gallery images use product/category names or alt text; decorative images use empty alt. Add alt text to every product image in Admin.                                                          |
| 14  | Colour contrast          | Checked and fixed (see DESIGN.md).                                                                                                                                                                                   |
| 15  | Keyboard navigation      | Skip link, visible focus rings, Esc closes menus/search, hold-to-confirm works with Space/Enter.                                                                                                                     |
| 16  | Business details         | Admin → Settings → Business details (name, address, phone, email, hours). Shown on Contact page and footer only when filled. **You must enter real details.**                                                        |
| 17  | Age consent for kids     | Consent box says 18+ or parent/guardian permission; Terms and Privacy say the same.                                                                                                                                  |
| 18  | Unsubscribe link         | Not applicable: the store sends no marketing email or messages (stated in the Privacy Policy). If you ever add email marketing, add an unsubscribe link first.                                                       |
| 19  | License stock images     | **Cannot be verified by me.** Images in `public/design` and `public/brand` came from your design files. Confirm you own or have licences for them, or replace them with your own photos.                             |
| 20  | Data deletion option     | `/data-request` form → Admin → Privacy Requests. "Erase" anonymises orders (keeps amounts/items) and deletes the sign-in account; refuses while an order is in progress.                                             |

## Website checklist

Useful 404 (done) · clear first-screen CTA (done) · titles and descriptions on every page (done) · Open Graph image and favicon (done) · robots.txt and sitemap.xml (done, includes info and legal pages) · image alt text (see 13) · mobile navigation and CTA (done) · loading, error, thank-you states (done: skeletons, error page, order-placed page, form errors) · privacy, terms, cookie settings (done) · analytics (first-party only: Admin → Analytics; no third-party tracking) · working contact details (**you must fill in Settings**).

## Before launch (owner)

1. Fill Business details in Settings with real details.
2. Write the Refund policy page and any Shipping/About pages in Content Management.
3. Have the legal pages reviewed.
4. Confirm image licences.
5. Rotate API keys.
