# AI-Powered Dropshipping Platform

## Project Overview

Build a custom, AI-assisted e-commerce and dropshipping platform for a
Pakistan-based business using **HHC Dropshipping** as the intended
supplier.

The goal is to create:

1.  A professional customer-facing storefront.
2.  A secure, Shopify-inspired admin dashboard.
3.  A reliable backend and database.
4.  Manual HHC Dropshipping order-fulfillment tools (no HHC API
    integration).
5.  AI assistance for product titles and meta descriptions, plus AI
    chatbots for customers and admins.

This is a custom e-commerce application, not a Shopify app or a Shopify
theme. Shopify is a functionality and usability benchmark only. Do not
copy Shopify branding, proprietary assets, or protected design elements.

## How Claude Code Must Work With Me

**Claude Code is the only coding agent I intend to use for this
project.**

Claude Code must act as my senior software architect, full-stack
developer, database engineer, UI/UX implementation partner, integration
engineer, security reviewer, and testing assistant.

### Communication and clarification rules

- Before making an important architectural decision, ask me if the
  requirement is unclear or has meaningful trade-offs.
- If you need information, credentials, API documentation, account
  access, business rules, design preferences, or a decision from me,
  ask a clear and specific question.
- Ask questions in small, understandable groups. Do not overwhelm me
  with a huge questionnaire.
- Explain why the information is needed and give practical options
  when possible.
- Wait for my answer when the decision affects implementation. Do not
  silently guess.
- If a detail is safe to assume and easy to change later, state the
  assumption and proceed.
- Never invent supplier API endpoints, payment capabilities,
  credentials, product data, or integration behavior.
- If a requested capability is unavailable or cannot be verified,
  explain the limitation and propose realistic alternatives.
- Keep me informed about what you are doing, what has been completed,
  what needs my decision, and what remains.
- Explain technical concepts in simple language when asking me to make
  a decision.
- Do not claim that a feature is complete until it has been
  implemented and tested.

### Work process

1.  Inspect the existing repository before changing anything.
2.  Understand the requirements and ask essential clarification
    questions.
3.  Propose the architecture and implementation approach for approval.
4.  Create or update project documentation.
5.  Implement one logical module at a time.
6.  Run relevant checks and tests after each module.
7.  Report results, known issues, and the next required decision.
8.  Keep the project runnable and avoid unnecessary rewrites.

Do not impose a week-based or calendar-based development timeline. Work
by dependency, priority, and completion of each task. Do not move to
dependent work until its prerequisites are ready and verified.

## Development Tools and Services

Use the following tools and services:

- **Claude Code:** The sole AI coding agent for planning, coding,
  debugging, refactoring, and tests.
- **v0:** Optional tool for exploring or generating UI concepts and
  components. Claude Code remains responsible for integrating,
  reviewing, and maintaining the actual project code.
- **Supabase:** PostgreSQL database, authentication, storage, and
  server-side capabilities where appropriate.
- **GitHub:** Source control, version history, and repository backup.
- **Netlify:** Application deployment and hosting (free plan; the
  owner manages its usage and time limits).
- **Domain:** Use a suitable custom domain. Check current domain
  availability, registration price, renewal price, and DNS
  requirements before purchase. Do not assume a domain is included
  with hosting.
- **AI providers:** xAI Grok API first and OpenAI API second, with
  automatic failover when one runs out of quota or limits. Keep the AI
  integration provider-agnostic so providers can be reordered, added
  or substituted without rewriting business logic.
- **Meta Ads:** Advertising spend is a separate business expense and
  is not part of software hosting or development.

Do not assume any API is free. Verify current API pricing, usage limits,
billing requirements, and terms before enabling it. A consumer AI
subscription does not automatically include API usage.

## Recommended Technology Stack

Claude Code may recommend changes when there is a clear technical
reason, but must explain the trade-offs and obtain my approval before
changing the core stack.

---

Area Preferred technology

---

Application framework Next.js

Language TypeScript

UI styling Tailwind CSS

UI components shadcn/ui

Database Supabase PostgreSQL

Authentication Supabase Auth

File and image storage Supabase Storage

Backend Next.js server-side routes and
server actions, with clear service
boundaries

AI integration Provider-agnostic adapter,
initially xAI Grok API if suitable

Source control GitHub

Deployment Netlify

UI exploration v0, optional

Testing Appropriate unit, integration, and
end-to-end testing tools selected
during setup
-----------------------------------------------------------------------

Use a modular monolith initially unless a real requirement justifies
separate services. Avoid unnecessary infrastructure and complexity.

## Product Goals and Applications

### 1. Customer Storefront

Build a polished, responsive, mobile-first storefront with:

- Homepage and promotional sections.
- Product listing and category pages.
- Product detail pages.
- Product images and galleries.
- Product variants such as size, color, or other options when
  applicable.
- Search, sorting, and filters.
- Shopping cart.
- Checkout.
- Cash on Delivery (COD).
- Online payment methods when a suitable Pakistani payment provider is
  approved and integrated.
- Guest checkout only (no customer accounts). Order tracking by order
  number and phone number.
- WhatsApp phone verification before an order is confirmed.
- Order confirmation.
- Order tracking.
- Product reviews and ratings.
- Coupons and discounts.
- Contact page, FAQs, privacy policy, terms, shipping policy, and
  return policy.
- SEO metadata, social sharing metadata, and sitemap.
- Responsive and accessible layouts.

Do not add fake reviews, fake ratings, false scarcity, or misleading
product claims.

### 2. Admin Dashboard

Build a secure admin dashboard with a clean, professional interface.

#### Dashboard overview

- Gross sales and net sales.
- Orders and order status summary.
- Delivered, cancelled, and returned orders.
- Product performance.
- Revenue and expense overview.
- Profit estimates.
- Recent activity.
- Date-range filters.

#### Product management

- Create, edit, archive, publish, and unpublish products.
- Manage product titles, descriptions, images, categories, tags, and
  SEO.
- Manage variants and prices.
- Store supplier product identifiers.
- Track supplier cost and store selling price.
- Show product availability (a simple in-stock flag per variant).
- CSV import/export only if later approved. No HHC API import.

#### Order management

- View and search orders.
- Filter by status, date, payment method, and fulfillment status.
- View customer and order details.
- Confirm, cancel, and process orders.
- Mark orders as submitted to HHC after placing them manually on
  HHC's portal.
- Store supplier order references, courier name, and tracking details.
- Track fulfillment and shipment status.
- Prevent duplicate supplier orders.
- Record cancellations, returns, and refunds where applicable.

#### Customer management

- Customer profiles.
- Contact details and addresses.
- Order history.
- Customer notes where appropriate.
- Privacy-conscious data access.

#### Inventory and supplier management

- Supplier name, reference, and fulfillment notes stored on each
  product.
- Availability flag per variant.
- Supplier cost updates entered manually.
- No synchronization with HHC.

#### Discounts and marketing

- Coupon codes.
- Percentage and fixed discounts.
- Campaign records.
- Marketing links and UTM tracking.
- Meta campaign performance data when a supported integration is
  configured.

#### Analytics and reports

- Orders, sales, and delivered-order metrics.
- Average order value.
- Conversion metrics where tracking is available.
- Product-level performance.
- Cancellation and return rates.
- Advertising costs and attributed results when connected.
- Profit calculations based on actual costs and delivered orders.

#### Settings and access control

- Store settings.
- Shipping and delivery settings.
- Tax settings when applicable.
- Admin users and roles.
- Permissions.
- Integration settings.
- Audit logs for important administrative actions.

### 3. AI Features

Build AI capabilities as optional, controlled tools.

**Current scope (see `docs/DECISIONS.md`, D-13):** AI generates product
titles and meta descriptions, and powers chatbots (customer-facing and
admin helper). AI does **not** write product descriptions and does
**not** generate images. The assistants listed below are possible
chatbot capabilities and are specified when the chatbot module starts.

#### AI Product Assistant

- Generate product titles.
- Generate product meta descriptions.
- An admin reviews every suggestion before saving.

#### AI Marketing Assistant

- Draft Facebook and Instagram ad copy.
- Generate TikTok video concepts and scripts.
- Draft captions and promotional messages.
- Suggest campaign angles and creative concepts.
- Create WhatsApp message drafts.

#### AI Business Assistant

- Summarize sales and order trends.
- Identify products with strong or weak performance.
- Explain changes in cancellation or return rates.
- Summarize business metrics.
- Answer questions using authorized store data.

#### AI Customer Support Assistant

- Draft responses to common customer questions.
- Use approved store policies and product information.
- Escalate uncertain, sensitive, or unusual cases to a human.

#### AI safety and approval rules

- AI-generated content must be reviewed before publication unless I
  explicitly enable a safe, limited automation.
- AI must not independently change product prices, issue refunds,
  cancel orders, spend advertising money, or submit irreversible
  actions without explicit approval.
- Never send customer personal data to an AI provider unless the data
  is necessary, permitted, and appropriately protected.
- Keep API keys server-side.
- Log AI actions and relevant usage without unnecessarily storing
  sensitive information.
- Make the AI provider replaceable through a dedicated adapter/service
  layer.

## HHC Dropshipping and Manual Product Management

HHC Dropshipping is the intended supplier, but this project will **not integrate with the HHC API**.

### Manual product management

- I will add products manually through the admin dashboard.
- Admins must be able to create, edit, publish, unpublish, and archive products.
- Admins must be able to upload product images and manage descriptions, categories, tags, variants, prices, and SEO fields.
- Store each product's supplier name, supplier product reference (optional), supplier cost, and any fulfillment notes as ordinary business data.
- Allow CSV import/export only if it is useful and approved. CSV import must not require an HHC API.
- Do not automatically import HHC products or synchronize HHC product catalogs, prices, or stock.

### HHC order fulfillment

For the initial version, manage HHC fulfillment manually through the HHC website or portal:

- Admins can view and process customer orders in the store dashboard.
- Provide an order detail view with the customer delivery information and ordered products.
- Allow an admin to mark an order as submitted to the supplier, dispatched, delivered, cancelled, or returned.
- Allow manual entry of the HHC order reference, courier name, tracking number, and tracking URL.
- Allow admins to update shipment status manually.
- Keep a record of who changed an order status and when.

Do not build HHC API authentication, API endpoints, API clients, webhooks, automated product imports, automated stock synchronization, or automated order submission.

Do not create HHC API key or secret environment variables, configuration fields, or placeholder credentials.

If I later decide to automate HHC fulfillment, ask me first and treat it as a separate, explicitly approved future feature. Do not add it preemptively.

## Pakistan-Specific Business Requirements

Design the platform for customers and operations in Pakistan.

- Use PKR as the default store currency.
- Support Pakistani mobile number formats and address fields.
- Support Cash on Delivery as a primary checkout option.
- Add online payments only after a suitable provider, onboarding
  requirements, settlement process, and API documentation are
  verified.
- Support clear order confirmation and delivery communication.
- Account for cancelled, refused, returned, and undelivered COD
  orders.
- Keep supplier charges, shipping charges, advertising costs, and
  other costs separate in reporting.
- Make delivery estimates configurable and avoid promising unverified
  delivery dates.
- Keep customer policies clear and accessible.

## Payments

Start with COD if it is the practical initial option.

For online payments: - Research available Pakistani payment providers. -
Ask me which provider and merchant account I can use. - Verify current
onboarding, fees, settlement rules, supported payment methods, and API
documentation. - Implement secure server-side payment initiation and
verification. - Never trust a success state reported only by the
browser. - Verify payment status through the provider's official
server-side mechanism or webhook. - Do not store raw card details.

## Marketing and Analytics Integrations

Plan for: - Meta Pixel. - Meta Conversions API where appropriate. -
Google Analytics. - UTM campaign tracking. - WhatsApp Business or
WhatsApp Business Platform, depending on the chosen workflow. - Email or
SMS notifications if a provider is selected.

Do not assume these integrations are enabled automatically. Ask me for
the relevant business accounts, permissions, and credentials when
needed. Obtain consent where required and respect platform policies.

Meta Ads spending is managed separately by me. The platform may report
campaign data when a supported integration is configured, but must never
launch or change paid campaigns without my explicit approval.

## Database Planning

Design a normalized PostgreSQL schema. Consider at least the following
entities and their relationships:

- admin_profiles (admins only; no customer accounts)
- roles, permissions, and role_permissions
- settings
- categories
- products
- product_variants
- product_images
- customers (contact records created from orders)
- orders
- order_items
- order_status_history
- order_verifications
- webhook_events
- expenses
- ai_generations
- rate_limits
- audit_logs
- Deferred until their modules start: payments, coupons,
  coupon_redemptions, reviews, integrations.

See `docs/DATABASE.md` for the current design and the reasons behind
the changes from the original list.

Claude Code must review the actual requirements before finalizing the
schema. Do not create unnecessary tables simply to match this list.

Database requirements: - Use UUID identifiers where appropriate. - Add
foreign keys and useful indexes. - Use appropriate unique constraints. -
Track created_at and updated_at. - Use database migrations. - Configure
Row Level Security (RLS) carefully. - Test access policies for customer
and admin roles. - Never expose service-role credentials to the
browser. - Keep financial and order records consistent and auditable.

## Security and Reliability

Security is a core requirement, not a final polish task.

- Validate all input on the server.
- Enforce authorization on every protected operation.
- Use secure authentication and session handling.
- Configure Supabase RLS policies.
- Protect secrets and API credentials.
- Apply rate limits to sensitive endpoints.
- Prevent duplicate order submissions.
- Verify payment webhooks.
- Verify WhatsApp webhook signatures and ignore repeated events.
- Protect against common web vulnerabilities.
- Keep audit logs for sensitive admin operations.
- Back up important data and document recovery procedures.
- Handle API outages and failed jobs gracefully.
- Avoid logging passwords, tokens, payment secrets, or unnecessary
  personal data.

## Testing and Quality Requirements

Test the system throughout development.

Include: - Unit tests for business logic. - Integration tests for
database and API behavior. - End-to-end tests for key customer
journeys. - Admin authorization tests. - RLS and data-isolation tests. -
Checkout and order creation tests. - COD order workflow tests. - Payment
verification tests when online payments are added. - WhatsApp
verification tests using a mock channel. - Duplicate submission and
retry tests. - Mobile responsiveness checks. - Accessibility and
performance checks.

Use test data in development. Clearly separate test and production
environments. Never use real customer data in test fixtures.

## Environment and Deployment

Prepare: - A documented local development setup. - Separate development
and production environment variables. - Supabase project
configuration. - GitHub repository and meaningful commits. - Netlify
deployment configuration. - Custom domain and DNS setup. - Production
build and deployment checks. - Database migration and backup
instructions.

Create an `.env.example` containing variable names and safe placeholders
only. Never commit real secrets.

## Documentation to Maintain

Keep these documents current as the project evolves:

- `README.md` --- project overview, setup, tools, commands, and
  development rules.
- `docs/PRD.md` --- detailed product requirements.
- `docs/ARCHITECTURE.md` --- system architecture and decisions.
- `docs/DATABASE.md` --- schema, relationships, and RLS.
- `docs/API.md` --- internal API documentation.
- `docs/INTEGRATIONS.md` --- WhatsApp verification, AI, payments, and
  marketing integrations (HHC is manual, no API).
- `docs/TESTING.md` --- testing strategy and commands.
- `docs/DEPLOYMENT.md` --- deployment, domain, and environment setup.
- `docs/DECISIONS.md` --- important decisions and their reasons.

## Definition of Done

A feature is complete only when: 1. Its requirements are understood and
documented. 2. Its implementation is complete. 3. Relevant validation
and authorization are in place. 4. Relevant tests pass. 5. Error and
loading states are handled. 6. It works on supported mobile and desktop
layouts where applicable. 7. Documentation is updated. 8. Known
limitations are disclosed to me.

## First Instruction to Claude Code

Start by inspecting the repository and this README.

Do not immediately generate the entire application.

First: 1. Summarize your understanding of the project. 2. Identify
missing information, contradictions, and technical risks. 3. Ask me the
essential clarification questions, one manageable group at a time. 4.
Identify what HHC documentation and account access are required. 5.
Propose the architecture and project structure. 6. Explain the main
technology choices in simple language. 7. Wait for my approval before
making major architectural decisions or implementing the first module.

**Remember: Ask me whenever you need a decision, requirement,
credential, account detail, or clarification. Do not silently guess
important business or technical requirements.**
