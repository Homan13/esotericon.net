# Contact form on Lambda + SES behind CloudFront, not a hosted form service

The contact form POSTs to `/api/contact`. CloudFront routes that path to a Lambda Function URL, which checks a honeypot and a Cloudflare Turnstile token, then sends the message through SES to the organiser's Gmail. This costs about $0 a month, keeps messages inside our own AWS account instead of a third party, and reuses the domain already in Route 53. Routing it through CloudFront makes the request same-origin, so no CORS is needed.

## Considered options

- **Formspree free:** only 50 submissions a month.
- **Forminit free:** 250 a month, with Turnstile. This is the documented fallback if the Lambda becomes a burden.
- **Web3Forms and Basin:** weaker free spam options.
- **FormSubmit:** the site was down when checked on 2026-12-08.

## Consequences

- **Sender addresses:** mail is sent From `contact@esotericon.net` with Reply-To set to the visitor. Putting the visitor's address in From would fail DMARC.
- **SES sandbox:** SES can stay in sandbox, because the only recipient is the verified Gmail address.
- **Direct calls:** the Function URL uses auth `NONE` and rejects any request missing a secret header that CloudFront adds. OAC signing for Function URLs would need the browser to send a SHA-256 hash of the body with every POST, which isn't worth it.
- **Spam controls:** Turnstile, the honeypot and reserved concurrency (about 2–5) replace AWS WAF, which would cost about $7–10 a month.
