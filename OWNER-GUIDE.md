# Your store studio · Owner quick guide

Open **`your-store-domain/admin.html`**. On the VPS you sign in with your separately provisioned owner account. A customer account cannot access the studio.

**On GitHub Pages this is only a sample:** fictional people/orders, browser-only changes, no real payment or messages. Never enter real customer information there. Reset demo clears local sample edits/uploads. View storefront opens another tab; reload that tab to see local edits.

## Your daily routine

1. Check **Overview** for paid orders needing attention and low stock.
2. Open **Orders**, filter paid / to fulfill, and select the order reference or arrow.
3. Read recipient, phone, full address/note, each item/length/quantity and payment reference.
4. Change fulfillment to **Processing**, then **Shipped** when dispatched; add courier/tracking reference. Save.
5. Use **Delivered** after delivery. Internal notes are for staff only and are not returned by customer order APIs.
6. Check **Notifications** for blocked/failed customer confirmations or Telegram alerts. Correct private server configuration with your developer, then retry the affected job.

Paid item prices and totals are read-only so records stay trustworthy. Editing a shipping address does not resend the original email. Do not put card information, account passwords or payment keys into notes. Archiving is not a refund; use Flutterwave for refunds and keep reconciliation records.

## Add / change a product

Products → **Add product**. Fill name, category, description and key details. Choose a main image, optionally add gallery photos, then set each length's whole-naira price and stock. A price is per bundle or ponytail, not a photographed group. Use a genuine compare-at base price only when appropriate.

- **Draft:** saved but not public.
- **Active:** appears in the store.
- **Archived:** hidden but history remains.
- **Stock 0:** that length cannot check out. Stock falls after payment confirmation, not merely when someone adds to their bag.

Check the storefront after publishing. The app does not reserve stock during hosted checkout; monitor scarce products, and arrange reservations with your developer before a high-volume launch.

## Upload / replace pictures

Media library → **Upload image**, choose JPG/PNG/WebP/AVIF (up to 8 MB, under 24 megapixels), add a label and alt description, then upload. Images are resized/re-encoded to WebP. They are public storefront media; do not upload IDs, receipts, screenshots containing customer information, or other private documents.

- Product photos: edit the product → **Choose or upload image**.
- Page photos: **Pages & imagery** → choose the relevant slot → select/upload.
- Supported slots: homepage hero, our story, hair care, account, bundles collection and ponytail collection.
- Save the page/product changes, then reload the storefront.

Changing a page image does not overwrite an image used elsewhere. An image referenced by a product, page or historical order cannot be deleted accidentally. Uploading an image alone does not put it on a page. The library stores alt metadata; current storefront images use product/slot-specific descriptive alt labels.

## Members

Members contains registered customers, not every guest visitor. Search by name/email, open a member for contact details and order history. Create a member only with permission; an owner-created account needs a temporary password of at least 12 characters, delivered securely. There is no automatic invitation or self-service password-reset flow yet.

Suspension blocks login and revokes existing sessions. Archive preserves historical records; reactivate by editing status to active. This is not a privacy erasure tool—handle lawful deletion/retention requests with your developer.

## Manual / offline orders

Orders → **Create order**. Choose a member or enter customer email, recipient/delivery details and current products/lengths. Save as **pending**. This does not charge anyone.

Only after you genuinely receive an offline payment, open the order and choose **Record manual payment received**. This decreases stock and queues the two notifications, just like a confirmed website order. It cannot be undone as a refund. Do not use manual orders to imitate successful Flutterwave charges. Website orders must be verified directly with Flutterwave and have no manual payment override.

## Settings / alerts

Store settings changes your contact email, Instagram profile, delivery fees and free-delivery threshold. Pages & imagery changes hero copy and announcement. New visitors/orders use saved values; historical orders keep their original totals.

Telegram and email switches enable/disable future processing of queued notifications; they do not configure credentials. Provider keys are set only by your developer on the VPS. Telegram alerts contain full customer/delivery details and an order link: restrict the bot chat to trusted staff. Customer emails confirm payment, not dispatch.

- **Sent:** provider accepted the send request; not proof of reading/inbox placement.
- **Blocked:** missing configuration or channel disabled. Fix and retry.
- **Retrying:** automatic backoff after a delivery error.
- **Failed:** automatic attempts exhausted. Investigate, then retry.
- **Demo:** sample only, nothing sent.

Changing a toggle does not automatically retry older blocked jobs. The audit trail records important owner actions. Change your owner password in settings; other owner sessions are revoked. Ask your developer for recovery assistance if you lose access.
