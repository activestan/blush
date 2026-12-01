# Blush N Bundles · Storefront + owner studio

A mobile-first, genuinely multi-page baby-pink hair store, with a private VPS backend and a clearly labelled GitHub Pages demo. The redundant hero eyebrow has been removed; the announcement bar remains. Champagne-gold is now a restrained accent.

## Two distinct deployments

| | GitHub Pages | VPS / live backend |
|---|---|---|
| Build | `npm run build:pages` → `docs/` | `npm run build` → `dist/` |
| Storefront | Browse, variants, saved bag/favourites | Same, with database-driven products and page images |
| Signup / checkout | Explicitly disabled | Customer signup/signin, Flutterwave hosted checkout |
| `admin.html` | Fictional sample data; changes only in this browser | Private owner login, real protected APIs |
| Images | Demo uploads stay in browser storage | Owner uploads saved privately on server, served as public product/page media |
| Notifications | No messages sent | Durable Telegram + SMTP email outbox after confirmed payment |

Published demo: https://activestan.github.io/blush/ · Studio: `admin.html`.
GitHub Pages cannot execute Express, protect real customer records, store merchant keys, or send private notifications. Never put real customer information into the public demo. Demo edits do not sync to a VPS or another device; use View storefront / reload to see local demo edits. Large browser uploads may exceed localStorage capacity; the live server supports 8 MB uploads.

## Run locally

Requires Node.js 22 LTS and npm; native packages may need compiler/build tools on unsupported platforms.

```sh
npm ci
cp .env.example .env
# Set a separate ADMIN_EMAIL and unique ADMIN_PASSWORD (12–128 characters).
npm run dev
```

Open `http://localhost:3000/` and `http://localhost:3000/admin.html`. There is no default owner password. Public signup always creates customers, never administrators. Remove `ADMIN_PASSWORD` from `.env` after first startup. Owner email cannot silently promote an existing customer.

Production deployment and backups: **[VPS-SETUP.md](VPS-SETUP.md)**.
Owner instructions: **[OWNER-GUIDE.md](OWNER-GUIDE.md)**.
Public demo publishing: **[PUBLISH-ON-GITHUB.md](PUBLISH-ON-GITHUB.md)**.
Merchant onboarding: **[CLIENT-FLUTTERWAVE-SETUP.md](CLIENT-FLUTTERWAVE-SETUP.md)**.

## Owner studio

- **Overview:** paid order value, members, product counts, seven-day sales chart, fulfillment stages, recent orders, low stock, quick actions.
- **Orders:** search/filter, CSV export, detailed customer/address/contact/items/totals/payment view, courier references, internal notes, fulfillment updates, archive/restore. Manual orders start pending; recording an actual offline payment never charges a card. Website payments can only be confirmed by Flutterwave verification. Paid line items/totals stay immutable.
- **Products:** create/read/edit/archive, active/draft visibility, length-specific prices and stock, main photo and up to eight gallery photos. Zero stock cannot check out.
- **Members:** registered customers, order history, creation/editing, suspension/archive/reactivation. Archiving preserves order/account audit history; it is not irreversible erasure.
- **Media:** JPG/PNG/WebP/AVIF upload, image processing to optimized WebP, labels/alt metadata, deletion of unreferenced assets. Referenced product/page/historical-order images cannot be removed accidentally. Alt metadata is saved in the library; public page/product alt text currently uses descriptive slot/product labels.
- **Pages & imagery:** homepage hero, story, care, account, bundles and ponytails images; hero text/script, announcement and delivery configuration.
- **Notifications:** configuration status and delivery trail, retry blocked/failed jobs, Telegram connection test. Credentials never appear in the browser dashboard.
- **Settings:** contacts/socials, shipping rates/free threshold, notification toggles, owner password and audit trail.

Archiving is the safe delete operation for business records. It does not refund a payment. Process refunds directly in Flutterwave and reconcile separately. Media supports actual deletion when unused. Members can be restored by editing their status; products and orders can be restored in their archived views.

## Payments + notifications

Server prices and stock are authoritative. Flutterwave v3 verification checks transaction status, currency, exact amount and stored reference, not browser claims. Signed webhooks and the browser-return endpoint both use the same idempotent confirmation transaction. Stock changes and one outbox entry per order/channel are committed together. Callback repeats do not decrement stock or queue messages again.

Telegram includes full customer/recipient name, email, phone, full delivery address and note, each item/length/quantity/price, subtotal/delivery/total, payment reference and an owner-signin order link. Use a private staff destination only. Customer emails contain order/paid total/items/delivery details and account link. SMTP errors retry with backoff; missing credentials show blocked rather than pretending to send. Remote delivery is at-least-once: a provider accepting a message just before a process crash can produce a duplicate on retry.

No real merchant transaction, Telegram send, or SMTP send has been tested without the owner's credentials. The application remains pre-launch until configured and end-to-end acceptance tested.

## Storage / security boundaries

SQLite (`data/store.sqlite`, WAL) holds salted scrypt passwords, hashed session tokens, CSRF secrets, products, members, orders, settings, audit and outbox. Uploaded public images live in `data/media/`. Old `data/store.json` user/order data is imported once; legacy sessions are intentionally discarded. Back up and restrict both the database and media. Never publish them to GitHub. The server is single-instance; do not run multiple notification workers against the same database.

Owner APIs require an active admin session. Mutation requests enforce CSRF for authenticated sessions and same-origin checks; auth endpoints are rate-limited. Production cookies require HTTPS. Internal staff notes/stock warnings are omitted from customer order responses. Uploads are raster-only, size/pixel limited, decoded and re-encoded; no SVG/HTML uploads. API responses use no-store. Do not expose the Vite development server publicly in production.

## Pages / source

15 HTML entry points: home, shop, product, about, hair-care, faq, cart, account, checkout, delivery, contact, privacy, terms, 404, admin. Query parameters select product/filter/admin views; page links load actual documents.

- `src/pages.jsx`, `components.jsx`, `commerce.jsx`, `styles.css`: public store.
- `src/admin.jsx`, `admin.css`, `admin-data.js`: owner UI, live API adapter and fictional static mode.
- `src/store.jsx`: catalog/content/session/cart API context.
- `shared/catalog.js`, `shared/content.js`: first-run product/default content seeds.
- `server.js`, `backend/db.js`, `backend/notifications.js`: private server and outbox.
- `public/`: local fonts/licenses and illustrative images.
- `docs/`: generated static demo, safe to publish; no secrets or real records.

## Validation

```sh
npx playwright install --with-deps chromium
npm run build:pages
# Run npm run preview:pages in another terminal, port 3000.
npm test
# A separate disposable backend on 3001, without real payment/provider keys:
PORT=3001 DATA_DIR=./data/test ADMIN_EMAIL=owner@example.test ADMIN_PASSWORD='Choose-A-Test-Password!' npm run dev
# In another terminal:
TEST_ADMIN_PASSWORD='Choose-A-Test-Password!' node tests/admin.mjs
node tests/live.mjs
# Fully isolated mock-provider verification/webhook test:
node tests/payment.mjs
# With static preview running:
node tests/admin-static.mjs
```

Use disposable test storage only: tests create accounts/products/manual orders and may mark manual payments received. Never run them on production. `tests/admin.mjs` defaults to a documented test-only password; that password is not an application default or a deployed credential. Configure `TEST_URL`, `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD` for an isolated instance. Tests cover 14 public pages at four widths, eight admin views at four widths, owner isolation, CSRF/origin, image constraints, immutable paid totals, idempotent stock/outbox, guest/signup/bag continuity, and missing-key payment gate. Provider-mocked tests are not a substitute for real merchant acceptance tests.

## Remaining launch work

- Configure actual VPS HTTPS domain, owner, Flutterwave test/live keys + webhook, private Telegram bot/chat and verified SMTP sender. Test delivery and provider failures.
- Approve actual catalog/stock/claims/discounts, photograph rights, contacts, taxes, delivery timelines and final legal/privacy/returns text. Catalog photography is illustrative AI imagery; use accurate owned product photos before trading. The homepage portrait is now cropped from the supplied reference screenshot, preserving the original face/hair/clothing; obtain the original high-resolution portrait and confirm its rights before launch.
- Add operational monitoring, secure offsite backups and restore drills. Arrange password recovery (no self-service reset/email verification is included), owner MFA/SSO or a private admin access layer if required, and privacy/retention/erasure procedures.
- Inventory is checked before checkout and decremented at payment confirmation, not reserved. Concurrent paid checkouts can oversell; warnings flag shortages. Add timed reservations before running scarce/high-volume stock.
- Automated refund/reversal reconciliation, multi-admin permissions, customer password reset and cross-device carts are not included. Shipping edits do not resend email automatically.
