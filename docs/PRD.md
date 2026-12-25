# Product Requirements (PRD)

Status: **v0.2, updated 25 Dec 2026.** Reasons for each choice are in `docs/DECISIONS.md`.

## 1. Purpose

A custom dropshipping store for Pakistan with one all-in-one admin dashboard. The supplier is HHC Dropshipping, handled entirely by hand. The owner confirms every order by phone.

## 2. Scope

**Prototype:** storefront (browse, cart, guest or account checkout, order confirmation page, order tracking), admin (products, orders with manual HHC fields and status history, settings, basic sales and margin dashboard), AI title and meta suggestions.

**Right after:** customer and admin chatbots, AI analytics dashboard, SEO extras, coupons and reviews, email features, expenses in depth.

**Not planned:** HHC API, WhatsApp or email order verification (possible later), AI product descriptions, AI images, AI marketing, online payments, roles.

## 3. Users

| User     | Description                                                                                        |
| -------- | -------------------------------------------------------------------------------------------------- |
| Customer | In Pakistan, usually on a phone, paying by COD. Guest, or signed in with email/password or Google. |
| Admin    | One person or team sharing one password. Full access.                                              |

## 4. Storefront

- English, PKR, mobile-first, accessible.
- Pages: home, product list (category filter, search, sorting), product detail (images, variants), cart, checkout, confirmation, tracking, account pages, policy pages.
- Only published products are shown; availability is an in-stock flag per variant.
- No fake reviews, ratings, scarcity or claims.
- Cart lives in the browser; prices are re-read from the database at checkout.

## 5. Accounts

- Sign up and log in with email + password or Google. Guest checkout stays.
- Account holders see their orders and saved addresses.
- Email confirmation and password reset are deferred until an email service exists.

## 6. Checkout and confirmation

1. Customer enters name, Pakistani mobile number (normalised, for example `0300-1234567` to `+923001234567`), address, optional notes.
2. The order is created as `pending_verification`. Double submits are blocked by an idempotency key. Shipping is added as its own line if enabled.
3. The owner calls the customer and records the outcome in the admin panel (confirmed, no answer, denied) with a note and attempt count.
4. The order becomes `confirmed`, `unverified` or `cancelled`. Only `confirmed` orders go to HHC.
5. Orders from a phone or address with earlier unverified, refused or cancelled orders are flagged.

## 7. Order lifecycle

| Status                  | Meaning                                          |
| ----------------------- | ------------------------------------------------ |
| `pending_verification`  | Placed, waiting for the owner's call             |
| `unverified`            | No answer or denied; can be retried or cancelled |
| `confirmed`             | Owner confirmed by phone                         |
| `submitted_to_supplier` | Placed on HHC's portal; reference recorded       |
| `dispatched`            | Courier has it; courier and tracking recorded    |
| `delivered`             | Delivered and paid                               |
| `cancelled`             | Cancelled, with reason                           |
| `refused`               | Customer refused the COD parcel                  |
| `returned`              | Parcel came back                                 |

Invalid jumps are rejected, each change is recorded with time and note, and an HHC reference cannot be reused on two orders.

## 8. Admin

Sign-in with the single password, then everything:

- **Products:** create, edit, publish, archive; title, manual description, images, category, tags, SEO fields, variants, price, supplier name and reference, supplier cost, weight, fulfillment notes, availability. AI suggests title and meta description for review.
- **Orders:** search and filter; call-confirmation panel; HHC reference, courier, tracking; status history; cancel, refuse, return with the actual costs.
- **Customers:** contact details, order history, notes.
- **Dashboard and analytics:** orders by status, sales, delivered/cancelled/refused/returned counts, product performance, average order value, expenses, profit (delivered orders), date filters, and AI insights explaining the numbers.
- **Settings:** store name, shipping fee on/off and amount, AI provider order and models.
- Important actions go to an audit log (recorded as "admin").

## 9. AI

- Title and meta description suggestions; chatbots and analytics insights later.
- Providers: Groq, then OpenAI, with failover and a friendly "try again in X minutes" if both fail.
- Chatbot rules: answers only from approved policies and product data; no price changes, refunds or cancellations; unclear cases go to a human; no customer personal data to providers; rate limits per visitor.

## 10. SEO

Unique titles and meta descriptions, Open Graph and Twitter cards, canonical URLs, sitemap, robots, product structured data, clean slugs, optimised images. Backlinks come from the owner's marketing.

## 11. Non-functional

- Server-side validation and authorization on every protected action; RLS on every table.
- Secrets only in server environment variables; nothing sensitive in logs.
- Responsive layouts; accessibility and performance check before launch.
- Tests per `docs/TESTING.md` (written with the first module).

## 12. Definition of done

Requirements documented, implementation complete, validation and authorization in place, tests passing, loading and error states handled, mobile and desktop checked, docs updated, known limits disclosed.
