# Integrations

Status: **v0.2, updated 25 Dec 2026.** Prices and rules were researched on 24 Dec 2026 and can change; verify before relying on them.

## 1. HHC Dropshipping: manual only

No API, webhooks, import, sync or credentials. The admin places each order on HHC's portal and records the reference, courier and tracking by hand.

## 2. Order verification: manual phone call

The owner calls every customer and records the result. **WhatsApp and email verification are not built.** Research from 24 Dec 2026, kept for the future: messages from a user to a business are not charged by Meta, so a WhatsApp "customer sends a code" flow could be added later; it needs a Meta app, webhook, public URL and a registered number.

## 3. Customer sign-in

- Email + password through Supabase Auth, without email confirmation for now.
- Google login: needs a Google Cloud OAuth client, entered in Supabase (Authentication, Providers). No `.env` entry.
- Password reset and confirmation emails need an email service (open item O-3). Findings: Supabase's built-in email reaches only team members at 2 per hour; Resend's free sender only emails your own address until a domain is verified; Brevo rejects Gmail sender addresses. A cheap domain solves this.

## 4. AI providers

|          | Groq (first)                                                             | OpenAI (second)                |
| -------- | ------------------------------------------------------------------------ | ------------------------------ |
| Used for | Product titles, meta descriptions, later chatbots and analytics insights | Same, as failover              |
| Notes    | Key prefix `gsk_`; Llama models; limits and terms unchecked (O-5)        | Billed separately from ChatGPT |

Rules: providers are tried in the admin-set order; quota, rate-limit and billing errors move to the next; if all fail, only the AI feature shows "Something went wrong, try again in X minutes". Model names are settings (`ai_models` in the settings table, or `GROQ_MODELS` / `OPENAI_MODELS` (comma-separated lists, tried in order; the single `GROQ_MODEL` / `OPENAI_MODEL` still work)); built-in defaults are only a fallback and were not checked against the providers' current model lists. Keys are server-side only. No customer personal data is sent. Usage is logged without prompt text. The owner funds both accounts and sets spending limits.

## 5. Payments

COD only. Online payments are not started.

## 6. Marketing and analytics (later)

Meta Pixel, Conversions API, Google Analytics. UTM parameters are captured on orders from the start. The owner runs all marketing and ads.

## 7. Environment variables

Names only. Real values live in a local `.env` (git-ignored) and in Netlify. `.env.example` holds placeholders.

| Variable                                   | Purpose                                         | Needed              |
| ------------------------------------------ | ----------------------------------------------- | ------------------- |
| `SITE_URL`                                 | Public site address                             | Module 1            |
| `NEXT_PUBLIC_SUPABASE_URL`                 | Supabase project URL                            | Module 1            |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`            | Publishable key (limited by RLS)                | Module 1            |
| `SUPABASE_SERVICE_ROLE_KEY`                | Secret key, server only                         | Module 1            |
| `ADMIN_PASSWORD_HASH`                      | Hash of the admin password                      | Module 1            |
| `ADMIN_TOTP_SECRET`                        | Optional. Turns on authenticator-app 2FA        | `npm run admin:2fa` |
| `SESSION_SECRET`                           | Signs the admin cookie                          | Module 1            |
| `GROQ_API_KEY`                             | Groq key                                        | AI module           |
| `OPENAI_API_KEY`                           | OpenAI key                                      | AI module           |
| `GROQ_MODEL`, `OPENAI_MODEL`               | Default model names (also editable as settings) | AI module           |
| `SMTP_*` or `RESEND_API_KEY`, `EMAIL_FROM` | Email service                                   | Email features      |

All development keys were shared in chat, so they must be rotated before go-live (O-7).
