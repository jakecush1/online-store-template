<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## This project

A store template for handmade, made-to-order goods. `README.md` is the manual; read it first.

Rules that are easy to break by accident:

- **No monthly fees.** The owner chose this stack so that nothing bills monthly (Stripe, PayPal and Resend's free tier only take a cut or are free). Do not add a service with a subscription without asking.
- **No database.** An order travels with its payment (Stripe metadata, a sealed PayPal return link) and is delivered by email. Keep it that way unless asked.
- **Store content lives in `content/*.json`**, not in components. The owner edits those files by hand, so `lib/catalog.ts` must keep failing the build with a message that names the product and field.
- **Prices are worked out on the server only**, in `lib/pricing.ts`. The browser sends slugs, options and quantities, never amounts.
- **`lib/catalog.ts` and anything that reads secrets is server-only.** Client components get product data through props.
