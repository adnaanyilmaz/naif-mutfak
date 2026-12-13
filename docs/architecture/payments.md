# Payments Architecture — MoR Checkout, Webhooks, PDF Delivery

Merchant of Record: **Lemon Squeezy** or **Paddle Billing**, selected by `PAYMENT_PROVIDER` (`lemonsqueezy` | `paddle`). Both are implemented behind one interface so the storefront never branches on provider.

```
src/services/payments/
  provider.ts            # interface PaymentProvider { createCheckout, verifyWebhook, parseEvent }
  lemonsqueezy.ts        # implements PaymentProvider
  paddle.ts              # implements PaymentProvider
  checkout.service.ts    # startCheckout(): creates pending order, returns overlay params
  webhook.service.ts     # handleWebhook(): verify → parse → idempotent apply
  delivery.service.ts    # mintDownloadToken(), redeemDownloadToken()
src/validators/webhooks/{lemonsqueezy,paddle}.ts   # Zod payload schemas (only fields we use, .passthrough() off)
src/lib/cloudflare/crypto.ts                        # hmacVerifyHex(), sha256Hex(), signToken(), verifyToken()
```

## Environment (validated in `validators/env.ts`)

| Var | Kind | Purpose |
|---|---|---|
| `PAYMENT_PROVIDER` | var | `lemonsqueezy` \| `paddle` |
| `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID` | secret / var | Create checkouts (server-side) |
| `LEMONSQUEEZY_WEBHOOK_SECRET` | secret | HMAC key for `X-Signature` |
| `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`, `PADDLE_ENV` | var | Paddle.js init (`sandbox` \| `production`) |
| `PADDLE_API_KEY` | secret | Fetch customer email on `transaction.completed` |
| `PADDLE_WEBHOOK_SECRET` | secret | HMAC key for `Paddle-Signature` |
| `DOWNLOAD_SIGNING_SECRET` | secret | HMAC key for checkout, library, download and purpose-separated unsubscribe tokens (≥ 32 random bytes) |

## End-to-End Sequence

```mermaid
sequenceDiagram
  autonumber
  actor U as Buyer (browser)
  participant W as Next.js on Workers
  participant D as D1
  participant M as MoR (LS / Paddle)
  participant R as R2 EBOOKS_PRIVATE

  U->>W: POST /api/checkout {variantId, locale}
  W->>W: Zod validate, rate limit, load active variant
  W->>D: INSERT orders(id=order_ref, status=pending, variant_id, provider, locale)
  alt Lemon Squeezy
    W->>M: POST /v1/checkouts (custom.order_ref, embed=true, variant)
    M-->>W: checkout URL
    W-->>U: {provider:'lemonsqueezy', url} + Set-Cookie nm_ord (signed order_ref)
    U->>M: LemonSqueezy.Url.Open(url)  [overlay]
  else Paddle
    W-->>U: {provider:'paddle', priceId, customData:{order_ref}} + Set-Cookie nm_ord
    U->>M: Paddle.Checkout.open({items, customData, settings:{displayMode:'overlay', locale}})
  end
  U->>M: Pays (card / wallet / local methods; MoR handles tax)
  M-->>U: Overlay success event → client routes to /{locale}/checkout/success
  M->>W: POST /api/webhooks/payment (raw body + signature header)
  W->>W: crypto.subtle.verify(HMAC-SHA256) on raw bytes → 401 if invalid
  W->>W: JSON.parse → Zod → normalized OrderEvent
  W->>D: Atomically record order and event (hold unresolved charges)
  alt Duplicate event (UNIQUE provider,event_id)
    D-->>W: constraint error → batch rolled back
    W-->>M: 200 {duplicate:true}
  else New event
    W-->>M: 200
  end
  loop until paid (max ~45s, backoff)
    U->>W: GET /api/orders/status (cookie nm_ord)
    W->>D: SELECT status FROM orders WHERE id = order_ref
    W-->>U: {status}
  end
  U->>W: POST /api/download/token (cookie nm_ord)
  W->>W: mint dl token {o, v, exp=now+15m} signed HMAC
  W-->>U: /api/download/{token}
  U->>W: GET /api/download/{token}
  W->>W: verify token sig + exp
  W->>R: EBOOKS_PRIVATE.get(pdf_r2_key)
  R-->>W: ReadableStream
  W->>D: Check order, edition, paid, no review and quota while incrementing
  W-->>U: 200 application/pdf (Content-Disposition: attachment, Cache-Control: private, no-store)
```

## 1. Checkout Initiation — `POST /api/checkout`

- Input (Zod): `{ variantId: uuid, locale: z.enum(LOCALES) }`. Never accept price, currency, or email from the client.
- Service loads the variant; rejects if `!isActive`, product not `active`, or provider ID missing.
- Creates `orders` row: `id = crypto.randomUUID()` (the **order_ref**), `status='pending'`.
- Sets cookie `nm_ord = order_ref.<hmac>`: `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400`. This binds the browser that started checkout to the success-page download flow.
- Rate limited via Workers Rate Limiting binding (`CHECKOUT_LIMITER`, key = client IP hash).
- Provider specifics:
  - **Lemon Squeezy:** server `POST https://api.lemonsqueezy.com/v1/checkouts` with `checkout_data.custom.order_ref`, `checkout_options.embed=true`, `product_options.redirect_url=/{locale}/checkout/success`. Client opens with `lemon.js` → `LemonSqueezy.Url.Open(url)`.
  - **Paddle:** no server call needed. Client calls `Paddle.Checkout.open({ items: [{ priceId, quantity: 1 }], customData: { order_ref }, settings: { displayMode: 'overlay', locale } })`. Paddle.js is loaded only on pages with a buy CTA.
- Pending orders older than 48h are purged by a Cron Trigger (`status='pending' AND provider_order_id IS NULL` and no matching `webhook_events.order_id`).

## 2. Webhook Verification (Web Crypto only)

| Provider | Header | Signed message | Algorithm |
|---|---|---|---|
| Lemon Squeezy | `X-Signature: <hex>` | raw body | HMAC-SHA256, hex |
| Paddle | `Paddle-Signature: ts=<unix>;h1=<hex>` | `` `${ts}:${rawBody}` `` | HMAC-SHA256, hex; reject if `|now - ts| > 300s` |

`crypto.subtle.verify` performs a constant-time comparison — never compare hex strings with `===`.

```ts
// src/lib/cloudflare/crypto.ts
const enc = new TextEncoder();

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export async function hmacVerifyHex(secret: string, message: string, signatureHex: string): Promise<boolean> {
  const sig = hexToBytes(signatureHex);
  if (!sig) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  return crypto.subtle.verify('HMAC', key, sig, enc.encode(message));
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
```

Route handler contract (`src/app/api/webhooks/payment/route.ts`):

```ts
export async function POST(req: Request) {
  const provider = paymentProvider(); // PAYMENT_PROVIDER
  const raw = await req.text();                            // raw body BEFORE any parsing
  const result = await handleWebhook({ provider, raw, headers: req.headers, deps: webhookDeps() });
  return Response.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
}
```

## 3. Event Normalization & Idempotent Recording

Provider payloads are Zod-parsed then mapped to one internal type:

```ts
type OrderEvent =
  | { kind: 'paid'; eventId: string; orderRef: string | null; providerOrderId: string; providerCustomerId: string;
      providerVariantId: string; email: string; money: Money; occurredAt: Date }
  | { kind: 'refunded'; eventId: string; providerOrderId: string; occurredAt: Date }
  | { kind: 'ignored'; eventId: string; eventName: string };
```

| Provider | `paid` | `refunded` | `eventId` |
|---|---|---|---|
| Lemon Squeezy | `order_created` with `data.attributes.status = 'paid'`; `meta.custom_data.order_ref` | `order_refunded` | SHA-256 hex of raw body (LS sends no event id) |
| Paddle | `transaction.completed`; `data.custom_data.order_ref`; email fetched via `GET /customers/{customer_id}` | `adjustment.created`/`adjustment.updated` with `action='refund'` and `status='approved'` | `event_id` |

Apply rules (`webhook.service.ts`):

1. Verify the signature against the raw body before parsing. Invalid signatures return 401, invalid payloads 400. Match the signed provider order ID first. Use a same-provider checkout UUID only if the charge is unbound. Retry planning once after a concurrent provider key collision.
2. Write the order and unique event in one D1 batch. A final event conflict rolls back the write and returns 200 duplicate. A second event for a settled charge cannot send another receipt. Refunds are terminal. Even without a mapped edition, a refund creates a provider-keyed row. A late payment can fill missing financial details but cannot grant access. An unrelated pending reference remains eligible for normal cleanup.
3. A real charge remains paid. A variant mismatch or unsupported Paddle currency sets `review_reason` and records the reported totals. Lemon Squeezy retains its provider-supplied USD fallback. A missing mapping or Paddle customer lookup failure also holds the charge and returns 500. Only retryable failed events for that order (or legacy unbound unknown variants) may be replaced in the atomic batch. Repair the provider ID and resend the signed event. A different edition still needs owner approval.
4. Owners use `/admin/payments` to inspect provider references, amounts in minor units and reasons. After fixing an unknown ID, refresh to load the candidate. Approval requires a mapped edition and customer email. Mark refunded only after confirming the refund at the provider. This action records the decision locally and does not move money. Both decisions use a guarded transaction with an audit entry. Provider refunds also revoke held orders.
5. Only the winning deliverable payment or approval queues a receipt. Within one `waitUntil`, try immediately and retry after 250 ms and 1 s on false or exception. Re-read payment and recipient each time. Exhaustion logs a fixed message. Retries do not survive Worker termination. Purchases do not subscribe customers.

## 4. PDF Delivery

The Worker streams PDFs from the private R2 binding. No public URL is issued.

**Token format** (`signToken` / `verifyToken`): `base64url(JSON payload) + '.' + base64url(HMAC-SHA256(DOWNLOAD_SIGNING_SECRET, payload))`.

| Token `typ` | Payload | TTL | Issued by |
|---|---|---|---|
| `ord` (cookie) | `{ typ, o, exp }` | 24 h | `POST /api/checkout` |
| `lib` | `{ typ, o, exp }` | 72 h | Paid-order receipt or recovery email |
| `dl` | `{ typ, o, v, exp }` | 15 min | `POST /api/download/token` (valid `ord` cookie or `lib`, paid order with downloads remaining) |

`GET /api/download/{token}` (`delivery.service.ts`):

1. Verify signature (`crypto.subtle.verify`) and `exp`; `typ` must be `dl`.
2. Apply `DOWNLOAD_LIMITER` by order id before incrementing the download counter.
3. Resolve the signed edition and open its private R2 object. Missing files return 404 without consuming quota. HEAD returns 405 without entering GET.
4. Immediately before streaming, atomically increment only where both IDs match, status is paid, review reason is null and quota remains. Cancel the opened stream on denial (403) or database failure. A later interrupted transfer still counts.
5. Respond with `obj.body` stream and headers:
   `Content-Type: application/pdf` · `Content-Disposition: attachment; filename*=UTF-8''<product-slug>-<content-locale>.pdf` · `Content-Length` · `Cache-Control: private, no-store` · `X-Robots-Tag: noindex` · `Referrer-Policy: no-referrer`.

Refunds revoke access immediately because every download re-checks `status = 'paid'`.

### Library and recovery

The receipt uses the committed order address, customer locale, localized product title, charged total and order reference. Its link opens `/{locale}/library/{token}`. A GET verifies the HMAC, purpose, UUID and expiry, then reads the order without using a download. Held orders cannot mint tokens, open the library, recover links or redeem existing downloads. A valid link can be used repeatedly within the order limit. The button posts JSON `{ "libToken": "…" }` to `/api/download/token`. An explicit token takes precedence over a cookie, even if invalid. An empty request still uses `nm_ord`.

Only a correctly signed, expired library token offers a recovery form. Its Server Action always acknowledges the request identically. The background job rechecks the signature and expiry, then atomically claims a five-minute window per paid order with downloads remaining. Only the stored order address receives the new link. No email address is returned to the browser.

### Newsletter and email delivery

- `POST /api/subscribers` requires explicit consent. Every eligible signup gets the same 202 response, including existing, suppressed and recently requested addresses. The independent IP limiter can return 429. A pending or unsubscribed address gets a fresh token after five minutes. A conditional upsert decides which caller sends.
- `/{locale}/newsletter/confirm?token=…` and `/{locale}/newsletter/unsubscribe?token=…` only read on GET. A Server Action consumes the confirmation within seven days or unsubscribes idempotently. The SHA-256 lookups and token derivation are documented in [database.md](database.md#query-rules).
- HTTPS newsletter messages include [Cloudflare-supported list headers](https://developers.cloudflare.com/email-service/reference/headers/). The one-click endpoint accepts an explicit RFC 8058 form POST. GET redirects to the localized button.
- Library and newsletter pages are private, noindex and no-referrer, excluded from the sitemap and disallowed in robots. Invocation logs are disabled because URLs contain bearer tokens. Never log messages, addresses or tokens. Receipt and recovery links stay out of development logs too.
- The `EMAIL` binding sends text and escaped HTML via `ctx.waitUntil`. Link flows validate `DOWNLOAD_SIGNING_SECRET` independently of provider credentials, including on preview. Set `SITE_URL` to the public HTTPS origin. [Workers Free only reaches verified recipients](https://developers.cloudflare.com/email-service/configuration/send-bindings/). Onboard the sending domain, set `EMAIL_FROM` and use Workers Paid for customers.

## 4b. Buyer Screens & Local Test Checkout

| Screen / route | Purpose |
|---|---|
| E-book page + full callout | Price, buy button and `PaymentMethods` note. Card, PayPal, Apple Pay and Google Pay are offered **inside the MoR overlay**; no card data reaches us. |
| `/{locale}/checkout/success` | Server renders the first status; the client polls `GET /api/orders/status?locale=` (cookie `nm_ord`) with 1 s → 4 s backoff for ~45 s, then offers "check again". Paid → `POST /api/download/token` → PDF. Shows the order summary, downloads left, and refunded / failed / no-order states. |
| MoR overlay success | LS `Checkout.Success` event and Paddle `checkout.completed` callback (plus Paddle `successUrl`, LS `redirect_url`) route to the success page. |
| `/{locale}/checkout/test` + `POST /api/checkout/test` | **Development only** (`ENVIRONMENT=development`, provider Lemon Squeezy, no LS API key/store id, webhook secret set). Checkout returns `{ provider: 'test' }`; completing builds a real LS `order_created` payload, signs it with `LEMONSQUEEZY_WEBHOOK_SECRET` and runs it through `handleWebhook`. Requires the matching `nm_ord` cookie and same origin; 404 everywhere else. |
| `/admin/payments` | Provider and mode, secret presence checklist (values never shown), webhook URL and events, editions missing a provider id, 7-day webhook outcomes. |

Rate limits (Workers Rate Limiting, `ratelimits` in `wrangler.jsonc`): `CHECKOUT_LIMITER` 10/min per salted SHA-256 of the client IP → 429 `rate_limited`; `DOWNLOAD_LIMITER` 20/min per order id, checked before the download counter is touched. A missing binding fails open.

## 5. Security Checklist

- [ ] No `node:crypto`; all HMAC/digests via `crypto.subtle`.
- [ ] Signature verified on raw body before `JSON.parse`; Paddle timestamp window enforced.
- [ ] Secrets only in `wrangler secret` / `.dev.vars`; rotated by adding the new secret, deploying, then removing the old.
- [ ] Prices, currency, email never taken from client input.
- [ ] Webhook routes excluded from `next-intl` middleware and from any auth middleware; they accept `POST` only.
- [ ] `EBOOKS_PRIVATE` has no public domain, no `r2.dev` access, and CORS limited to the admin origin for uploads (admin.md).
- [ ] Logs contain `order_ref`, provider ids, event ids — never emails, tokens, or raw payloads.
- [ ] Tests: valid/invalid/stale signatures, duplicate event, out-of-order refund, variant mismatch, download limit race, refunded download.
