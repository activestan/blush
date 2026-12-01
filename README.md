# Blush N Bundles · Mobile-first, multi-page storefront

Baby pink with champagne-gold accents. React + Vite with true multi-page HTML entry points, plus a separate optional Express/Flutterwave backend.

## Publish on GitHub Pages

**Start with [PUBLISH-ON-GITHUB.md](PUBLISH-ON-GITHUB.md).** The committed `docs/` folder is the complete, already-built static storefront. GitHub Pages can publish directly from **main → /docs**, without installing or building anything. Source repository: https://github.com/activestan/blush. Publishing the repository does not automatically enable GitHub Pages; that is configured separately in repository settings.

### Page map

| Page | URL |
| --- | --- |
| Home | `index.html` |
| Shop | `shop.html` |
| Filtered collection | `shop.html?category=Ponytails` |
| Product detail | `product.html?id=body-wave` |
| Our story | `about.html` |
| Hair care guide | `hair-care.html` |
| FAQs | `faq.html` |
| Shopping bag | `cart.html` |
| Account | `account.html` |
| Checkout | `checkout.html` |
| Delivery & returns | `delivery.html` |
| Contact | `contact.html` |
| Privacy | `privacy.html` |
| Terms | `terms.html` |
| Not found | `404.html` |

These are **13 separate HTML pages, plus a 404 page**, not anchor sections on a single page. Links load normal documents; product query parameters identify products in the reusable product-page template. Browser storage preserves shopping state across those full page transitions.

## Mobile-first design

- Phone styles are the default; tablet/desktop use progressive `min-width` media queries.
- Persistent thumb-friendly Home / Shop / Bag / Account navigation on phones.
- Safe-area padding for modern phone screens, touch-friendly controls, two-column product cards, and vertically stacked forms.
- Dedicated shop search, category filters, favourites, sort controls, product length selectors, and quantity controls.
- Locally served fonts and optimized WebP images, no CDN dependency.
- Tested at 320px, 390px, 768px, and 1440px, including a repository-style subdirectory URL.

## Run the static GitHub Pages version locally

Requires Node.js 20.12+.

```sh
npm install
npm run build:pages
npm run preview:pages
```

Open port 3000. To test repository hosting specifically, open `/blush-n-bundles/` on the same server. Every page, image, font, and asset resolves under that prefix. `docs/` is deliberately committed/preserved as the upload-ready site.

Static mode is compiled with `VITE_STATIC_PREVIEW=true` by the `pages` build mode. No runtime backend detection or silent fake authentication is used.

### Static features and limits

Browsing, filtering, sorting, product variants, saved favourites, and the bag work entirely in the browser. The bag and favourites persist via localStorage on the same browser/device, not across devices. Accounts, orders, newsletter subscriptions, and payments require a backend and are visibly unavailable in this mode. The account screen links to a clearly labelled delivery/totals preview. Payment stays disabled. The delivery-preview form does not submit or store addresses.

The GitHub Pages build makes **zero `/api` requests** and includes no server, account database, cookies, API secrets, or simulated successful payments. GitHub may process technical hosting requests under its own terms.

## Run the backend-enabled version

```sh
npm install
npm run dev
```

This runs the separate Express server and development frontend on port 3000, with static-preview mode off. You can use another port through `PORT`.

For the production backend-enabled build:

```sh
npm run build
npm start
```

This version is intended for a Node-capable HTTPS host, **not GitHub Pages**.

### Account and checkout flow in backend mode

1. Guests browse and build a bag without an account.
2. Checkout sends guests to `account.html?next=checkout`.
3. Signup or sign-in creates a secure server session and navigates to `checkout.html`; the existing bag remains.
4. The server validates variants/quantities and recalculates prices and delivery.
5. Flutterwave Standard returns a hosted payment URL.
6. On return to `checkout.html?payment=return`, the server verifies the transaction's successful status, reference, currency, and exact amount with Flutterwave.
7. Only a verified payment marks the order paid and clears the bag. Confirmed orders appear on the account page.

Copy `.env.example` to `.env`, configure `FLW_SECRET_KEY` using a **test** secret key and set `PUBLIC_URL` to the live HTTPS origin without a trailing slash. Restart the server. Never put payment secrets in React code, public GitHub files, or chat. No public key is required for this hosted-payment integration.

Account, order, session, and newsletter data in this prototype uses `data/store.json`. Passwords use salted scrypt hashes. Sessions use HttpOnly and SameSite=Lax cookies, with Secure cookies in production. Development file serving denies access to the data directory. The JSON store is not appropriate for scaled/concurrent production use; see the launch checklist.

## Project files

- `src/main.jsx`: page entry selection and common shell
- `src/store.jsx`: persistent cart/favourites and server API boundary
- `src/components.jsx`: shared navigation, footer, product cards
- `src/pages.jsx`: home, shop, product, brand, care, and information pages
- `src/commerce.jsx`: bag, account, checkout
- `src/styles.css`: mobile-first responsive design
- `shared/catalog.js`: sample catalog and prices
- `public/images/`: optimized WebP assets
- `public/fonts/`: DM Sans / Playfair Display and their font licenses
- `vite.config.js`: multiple HTML build inputs and relative base URLs
- `docs/`: upload-ready static GitHub Pages build
- `server.js`: optional account/payment backend
- Optional GitHub Actions deployment workflow: available in the downloadable source package; omitted from this repository because the publishing token did not grant workflow permission. Use main → /docs for Pages hosting without Actions.
- `scripts/preview-pages.mjs`: static server with a repository-subdirectory test mount

## Tests

With the static preview running:

```sh
npx playwright install --with-deps chromium
npm test
```

The static smoke test covers all 14 page entry points at four viewport widths; image/route errors; horizontal overflow; real document navigation; product variants and quantities; persistent bag and favourites; filters/search/sorting; mobile navigation; transparent disabled account/payment states; delivery totals; and the absence of backend requests.

For the backend-enabled flow, run the dev server on port 3001, then:

```sh
node tests/live.mjs
```

This tests real signup, account session persistence across pages/refresh, checkout continuation with the selected variant, signout, bag preservation, and the missing-payment-key gate. It creates a local test account, which should be removed before launch. No real Flutterwave payment has been attempted.

## Production launch checklist

The backend is a functional prototype, not an audited production commerce system.

- Approve actual products, stock, claims, prices, discounts, image rights, delivery rates, business contacts, dispatch timelines, policies, and taxes.
- Replace AI-generated catalog photography with accurate, owned product images. The packaging photo was provided by the user.
- Migrate the JSON store to a transactional database with durable sessions, inventory, stock reservations, order management, and fulfillment.
- Implement authenticated Flutterwave webhooks, server-side re-verification, idempotency, and reconciliation. Browser-return verification alone misses abandoned callbacks.
- Add password reset, email verification, transactional messages, production-grade rate controls, monitoring, backups, and appropriate privacy/consent processes.
- Test the complete successful/cancelled/failed payment lifecycle with merchant test credentials, then configure live credentials securely.
