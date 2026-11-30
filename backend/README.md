# Self-hosted Card Compass API

This API replaces form-processing vendors. It uses Python 3.11+ standard-library HTTP, SQLite and SMTP components. Your own host stores feedback; your configured email account delivers it to masumvali03@gmail.com.

GitHub Pages cannot run this server. Deploy it on a server you control with persistent storage and HTTPS. A mail server is still required to deliver email; an existing Gmail account can act as the SMTP transport. No SMTP passwords belong in GitHub or frontend configuration.

## Run

Set private environment variables based on settings.example, then:

```sh
python3 backend/service.py
```

Use an HTTPS reverse proxy to the local service port. Keep the database outside public/. The API listens on 127.0.0.1 by default. Set ALLOWED_ORIGIN to https://masum174.github.io, without /card-compass/ because CORS uses the origin, not a path.

For Gmail, configure a Google-supported app password or another approved SMTP credential privately on the host. Do not paste it into chat. SMTP delivery has not been configured or tested against the real inbox.

After hosting, set these public URLs in public/config.js:

```js
feedbackApiUrl: 'https://YOUR-API-HOST/feedback',
rulesApiUrl: 'https://YOUR-API-HOST/resolve-rules',
```

With no feedback endpoint configured, the site opens an email draft in the visitor's own mail app. It explicitly asks the visitor to press Send; it never claims the draft was delivered.

## Delivery and storage

POST /feedback accepts name, email, topic, message and the blank honeypot field website. The recipient is fixed server-side. Input/body limits, CORS and per-peer rate limits are applied. CORS is not authentication or complete spam protection. Use host-level protections too.

Feedback is committed to SQLite before SMTP delivery. The API returns accepted_by_mail_server when SMTP accepted the message (not a guarantee of inbox placement), or queued when delivery must be retried. Retry queued messages with:

```sh
python3 backend/service.py --retry
```

Run retries using your server's task scheduler. Delivery is at least once: a process failure after SMTP acceptance but before database update can cause a duplicate. Owner review/retention and database backups belong to your server operations. There are no public endpoints to list or read feedback.

The default limiter sees the direct network peer. If using a reverse proxy, configure TRUSTED_PROXY_IPS to only its literal IPs and have it overwrite X-Real-IP with the actual client address. Never trust arbitrary incoming forwarding headers.

## Dynamic rule refresh

GET /catalog returns the current bundled catalog, or an operator-maintained HTTPS JSON feed from CATALOG_FEED_URL. POST /resolve-rules checks that feed again and records a missing-rule request with card/country/merchant IDs, without collecting bank credentials.

This is a live publication/refresh path, not a universal bank-website interpreter. It does not fabricate reward rules or automatically translate HTML/PDF terms into approved calculations. Issuer extraction, review and the remaining products' calculations are incomplete.

## Test without sending email

```sh
python3 -m unittest discover -s backend -p 'test_*.py'
```

Tests inject a fake mailer. No real SMTP connection or email delivery occurs.
