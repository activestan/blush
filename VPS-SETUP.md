# Private VPS deployment

Keep the public GitHub Pages build as a demo. The live storefront, admin and APIs should share one HTTPS origin on the VPS; do not point a static demo at a private database. This guide assumes Ubuntu, Node 22 LTS, one application process, nginx and a domain you control.

## 1. Install and configure

Install Node 22 LTS, nginx, certificate tooling, git, and build essentials if native package installation needs them. Create an unprivileged `blush` service user, place source under `/srv/blush/app`, and create `/srv/blush/private` owned by that user with mode 700. Do not install into nginx's public document root.

As the service user:

```sh
cd /srv/blush/app
npm ci
npm run build
cp .env.example /srv/blush/private/store.env
chmod 600 /srv/blush/private/store.env
```

Edit the private environment file:

- `NODE_ENV=production`, `PORT=3000`, `PUBLIC_URL=https://your-domain.example` (no trailing slash).
- `DATA_DIR=/srv/blush/private/data`.
- Separate `ADMIN_EMAIL`, `ADMIN_NAME`, unique strong `ADMIN_PASSWORD` (12–128 characters). First startup provisions the account. Remove `ADMIN_PASSWORD` from the environment file immediately afterwards and restart. It is not a recurring password reset mechanism.
- Merchant Flutterwave TEST secret key and chosen webhook secret hash. Never use a `VITE_` environment variable for a secret.
- Telegram and SMTP fields as described below.

No `.env`, database, log, uploaded customer information or real secret belongs in Git. The example placeholders are not a working configuration.

## 2. One systemd service

Create `/etc/systemd/system/blush.service` as root (adjust user and paths):

```ini
[Unit]
Description=Blush N Bundles store
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=blush
Group=blush
WorkingDirectory=/srv/blush/app
Environment=NODE_ENV=production
EnvironmentFile=/srv/blush/private/store.env
ExecStart=/usr/bin/node /srv/blush/app/server.js
Restart=on-failure
RestartSec=5
UMask=0077
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/srv/blush/private

[Install]
WantedBy=multi-user.target
```

Confirm the Node path with `which node` and update `ExecStart` if needed. Use `sudo systemctl daemon-reload`, `sudo systemctl enable --now blush`, and `sudo journalctl -u blush -n 100`. Never paste log output containing provider credentials into public issues. Do not use PM2 cluster mode or multiple replicas: the included outbox worker assumes one process.

## 3. nginx + HTTPS

Example site server block (replace domain, obtain a TLS certificate with your certificate tooling, and redirect HTTP to HTTPS):

```nginx
server {
    listen 443 ssl;
    server_name your-domain.example;
    ssl_certificate /etc/letsencrypt/live/your-domain.example/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.example/privkey.pem;
    client_max_body_size 9m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

The app intentionally trusts one reverse-proxy hop. Firewall port 3000 against public access; expose only 80/443 and restricted SSH. nginx must proxy API/webhook/media requests as well as pages. Never serve the repository or private data directory as static content. Production serves only `dist/` and processed `/media/` images. Test `nginx -t` before reload.

## 4. Flutterwave

The client owns and verifies the merchant account; follow `CLIENT-FLUTTERWAVE-SETUP.md`.

1. Use the v3 merchant TEST key in `FLW_SECRET_KEY` first.
2. Configure `https://your-domain.example/api/webhooks/flutterwave` in the merchant dashboard.
3. Set a strong secret hash there and the identical `FLW_WEBHOOK_HASH` on the VPS. The v3 webhook uses `verif-hash`; the handler also checks an HMAC signature if supplied. Transactions are re-verified with Flutterwave, never trusted solely from the callback payload.
4. Restart the service and test successful, cancelled, failed, duplicate, delayed webhook and browser-return cases. Confirm exact amount/currency/ref, customer order visibility, one stock decrement, and one outbox job per channel.
5. Configure live keys only after business/legal/catalog approval and client signoff. Live keys belong solely in the protected server environment.

A configured key indicator does not prove that the merchant is activated or payouts work. No genuine merchant test was possible during development without account access.

## 5. Telegram owner alerts

1. In Telegram, use the official `@BotFather` to create a bot and save its token privately.
2. The owner must open the bot and press **Start**, or add the bot to a private staff group. Keep membership restricted.
3. Obtain the exact chat ID via the Telegram Bot API `getUpdates` after that interaction (or your administrator's trusted tooling). Group IDs may be negative. Do not use a third-party bot that asks for your private token.
4. Set `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, and optionally the numeric `TELEGRAM_THREAD_ID` for a forum topic. Set the HTTPS `PUBLIC_URL` for the correct private order link.
5. Restart. Open Studio → Notifications → test Telegram. Then make a merchant TEST payment and inspect the complete alert.

Full customer names, email, phone, address, delivery note and order details are sent to this destination as requested. Treat Telegram membership/device access as access to customer personal data; document this processing and apply retention rules. The bot must never post to a public channel. Bot delivery has no ordinary per-message fee, but your VPS and provider services may have costs.

## 6. Customer email

Use a transactional email/SMTP provider and a domain-verified sender. Set SPF, DKIM and DMARC as your provider instructs. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.

- Port 587 normally uses `SMTP_SECURE=false` with STARTTLS.
- Port 465 normally uses `SMTP_SECURE=true`.
- Ensure the VPS permits outbound SMTP to the chosen provider.

Restart and complete a merchant test order using a real recipient you control. Verify inbox/spam placement, sender, totals, items, shipping and account link. The Notifications view records sent/blocked/retrying/failed states, not proof that an inbox accepted/read the message. Retry failed/blocked jobs after correcting settings. Already-sent jobs cannot be resent from the retry button.

## 7. Backups and upgrades

Back up the SQLite database consistently and include `data/media/`. Copying only `store.sqlite` while running can omit WAL changes. A simple low-traffic maintenance backup:

```sh
sudo systemctl stop blush
sudo tar -C /srv/blush/private -czf /secure-backups/blush-$(date +%F-%H%M).tar.gz data
sudo systemctl start blush
```

Create and restrict `/secure-backups` first; encrypt and transfer backups offsite. Protect the environment file separately. Set retention and test restores on an isolated server without live notification keys. For zero-downtime backups use SQLite's online backup API / `.backup`, plus a coordinated media copy.

For an upgrade: back up, stop service, update source without replacing private data, run `npm ci && npm run build`, restart, inspect logs, test storefront and owner access. `docs/` is a demo build and must not replace `dist/` on the live server.

## Launch gate

Approve real product imagery/claims/prices/stock, actual shipping timelines/rates, legal business identity, contact and privacy/returns/terms, consent/retention, and tax treatment. Test backup restore, owner access from phone, invalid login, payment failures and both message channels. Password reset, owner MFA, timed inventory reservations, automated refunds/reversals and independent security review remain follow-up work. Do not describe this as independently audited or guarantee production security.
