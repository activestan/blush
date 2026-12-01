# Put Blush N Bundles on GitHub Pages

Your mobile-first, multi-page preview is built and ready for GitHub Pages. The source repository is https://github.com/activestan/blush. GitHub Pages must be enabled separately under repository settings. If the project files are already in that repository, skip directly to step 6 below. The upload instructions also work for a new repository.

## Easiest option: upload and publish the ready-built site

You do not need to install Node.js or run a build for this option.

1. **Download and extract** `Blush-N-Bundles-GitHub-Ready.zip`.
2. Sign in to GitHub and create a **public repository**. A suitable name is `blush-n-bundles`.
3. In the repository, select **Add file → Upload files**.
4. Drag the extracted files/folders into the upload area. **Keep the `docs` folder intact at the repository root.** In particular, you should have `docs/index.html`, not `blush-n-bundles/docs/index.html` inside an extra nesting folder. You can upload only the `docs` folder if you just want the preview; upload everything to keep the editable source as well.
5. Commit the upload to the **main** branch.
6. Open **Settings → Pages**.
7. Under **Build and deployment**, select **Deploy from a branch**.
8. Choose the **main** branch and the **/docs** folder, then **Save**.
9. Wait for GitHub's Pages deployment to finish. The Pages settings screen will show the actual public website link. Use that link to show the store.

**Do not upload the ZIP as a single repository file and expect it to run. Extract it first.** Do not upload `.env`, `data/`, `node_modules/`, private customer information, or payment secrets. Those are not included in the package.

### What you can show

- A mobile-first homepage with persistent bottom navigation
- A separate shop page with category filters, search, sorting, and saved favourites
- Individual product URLs with length and quantity selection
- A separate saved-bag page
- Separate account and checkout-design preview pages
- Our story, hair care guide, FAQs, delivery, contact, privacy, and terms pages
- Shareable `.html` URLs that work on refresh and in a repository subfolder

The site uses actual separate HTML pages and normal page links — not one long page with navigation that just jumps between sections. Product detail URLs share a product-page template and identify the product in the query string.

### What GitHub Pages cannot do by itself

GitHub Pages hosts static files. It does **not** run the included Node server. Therefore:

- Browsing, selecting lengths/quantities, saved favourites, and a saved browser bag work.
- Account creation and sign-in are visibly disabled. No fake account is created.
- After adding items, the account page lets viewers **Preview delivery & totals** without pretending they are authenticated.
- Delivery estimates update when the state is changed, but no address is submitted or saved by the app.
- Payment is disabled and no real order is created.
- Newsletter signup is not active; no email addresses are collected by the app.

For real accounts and Flutterwave payments later, deploy the Node app with a production backend, or connect the frontend to a separately hosted secure backend. Never put a Flutterwave secret key into GitHub Pages, client JavaScript, public repository settings, or chat.

## Updating the design later

Edit the source, then run:

```sh
npm install
npm run build:pages
```

Upload/commit the refreshed `docs` folder, including its HTML files and asset folders. Remove old hashed asset files if replacing the folder manually. GitHub will redeploy the updated committed site.

## Optional: build and publish with GitHub Actions

An optional workflow is available in the downloadable source package at `.github/workflows/deploy-pages.yml`. It was omitted from this repository because the publishing token did not grant workflow permission. You do not need it for the simpler main → /docs publishing option. It is manual by default.

1. Upload the source files and the `.github` workflow folder.
2. Set **Settings → Pages → Source → GitHub Actions** instead of deploying a branch.
3. Open **Actions → Deploy storefront to GitHub Pages → Run workflow**.
4. The workflow installs dependencies, builds the static preview, and deploys it. Its successful deployment will show the public URL.

Choose **one** Pages publishing method: the committed `/docs` folder, or GitHub Actions.

## Before going live as a shop

The catalog, prices, discounts, product claims, AI-generated model/product images, delivery rates, business contacts, and policies are sample content. Confirm or replace them before accepting orders. The real Flutterwave payment path has not been tested with merchant credentials in this preview.
