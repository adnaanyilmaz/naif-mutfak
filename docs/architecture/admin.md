# Admin Architecture — `/admin`

Single-tenant back office for the site owner(s): multi-language content editing, catalog/e-book management, direct-to-R2 uploads, and read-only sales/audience analytics. Same Worker as the public site; no separate deployment.

```
src/app/admin/                      # NOT under [locale]; excluded from next-intl middleware
  layout.tsx                        # calls requireAdmin(); renders admin chrome
  posts/ , posts/[id]/              # list + side-by-side editor
  products/ , products/[id]/        # catalog + variants + PDF upload
  analytics/sales/ , analytics/subscribers/
  **/actions.ts                     # Server Actions: thin, same rules as Route Handlers
src/app/api/admin/uploads/{intent,finalize}/route.ts
src/services/admin/                 # auth.service, content.service, upload.service, analytics.service
src/repositories/analytics.repo.ts  # read-only aggregate queries
src/validators/admin/*.ts           # Zod for every action / upload payload
```

## 1. Authentication — owner password, emailed codes, D1 sessions

No Cloudflare Access. Tables (migration 0008): `admin_users` (email, role `owner` | `admin`, PBKDF2 password hash for the owner, failure counter, lock), `admin_sessions` (SHA-256 of the cookie token, expiry), `admin_codes` (hashed one-time sign-in codes and reset tokens).

| Flow | Rules |
|---|---|
| Owner sign-in `/admin-giris` | Email + password. PBKDF2-SHA256, 100,000 iterations (Workers maximum), per-user salt, constant-time compare. 10 failures → locked 15 min. Unknown emails run a dummy hash and get the same error. |
| Code sign-in `/admin-giris/kod` | Any admin. 6 digits from the CSPRNG, hashed with the user id, 10 min, 5 tries, one resend per minute. Same answer whether or not the email exists. |
| Password reset `/admin-giris/sifremi-unuttum` | Owner only. 32-byte token, SHA-256 stored, 30 min, single use; resetting ends every session and code. Page sends `Referrer-Policy: no-referrer`. |
| Session | Cookie `nm_admin`: HttpOnly, Secure, SameSite=Lax, 7 days. Sign out deletes the row; "sign out everywhere" deletes all rows of the user. |
| Rate limit | `LOGIN_LIMITER` (10/min per hashed IP) on every sign-in, code and reset request. |
| Roles | Owner: everything + add/remove admins (`/admin/yoneticiler`, `requireOwner()`). Admin: everything else; never the owner, never themselves. |
| Mail | `send_email` binding `EMAIL`, sender `EMAIL_FROM` (domain onboarded to Email Sending). Workers Free sends only to verified destination addresses. In development codes and links are logged to the server console. |
| Bootstrap | `npm run admin:password -- --email … [--remote]` creates the owner or sets their password (hidden prompt or `ADMIN_PASSWORD`). |

| Layer | Check |
|---|---|
| `middleware.ts` | `/admin/*`, `/api/admin/*` without the cookie → redirect to `/admin-giris?next=…` (pages) or 401 (API). Fast path only. |
| `requireAdmin()` | Looks the session up in D1 on the admin layout, **every** Server Action and **every** `/api/admin` handler. This is the boundary. |

Login and reset claims check the code id, user, purpose, hash, expiry and attempt limit inside the D1 batch that consumes the code and writes the session or password and audit. A failed check rolls back the batch. SQLite increments counters and applies the lock threshold in the same update. An active lock survives concurrent failures.

**CSRF:** Server Actions enforce same-origin (Next); `/api/admin/*` also requires `Origin` = site origin and JSON bodies except for the binary Worker PUT. The `next` parameter accepts only `/admin…` paths (no open redirect).

**Audit:** sign-ins, password changes, sign-out-everywhere and admin add/remove are written to `admin_audit_log` (never passwords or codes).

## 2. Multi-Language Content Editor

Route: `/admin/posts/[id]`. One post = shared fields (`posts`) + up to three `post_translations` rows.

```
┌──────────────────────── Post: Ekşi Mayalı Ekmek ───────────────── [Save draft] [Publish ▾] ┐
│ SHARED (posts)                                                                             │
│ Status ▾  Category ▾  Recipe ☑  Prep [20] Cook [35] Rest [60] Servings [8]  Difficulty ▾   │
│ Hero image [upload/replace]   Featured e-book ▾                                            │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ [TR ●] [EN ●] [AR ○]          View: (•) Tabs  ( ) Side-by-side [TR ▾] ↔ [AR ▾]             │
│ ┌──────────── TR (ltr) ─────────────┐ ┌──────────── AR (dir=rtl) ─────────────┐            │
│ │ Title / Slug (auto, editable)      │ │ العنوان / slug                        │            │
│ │ Dek, SEO title, SEO description    │ │ …                                    │            │
│ │ Body (Markdown + ::ebook directive)│ │ …                                    │            │
│ │ Ingredients (structured rows)      │ │ Ingredients (same ids, local names)  │            │
│ │ Instructions (sections → steps)    │ │ …                                    │            │
│ │ Published in TR ☑                  │ │ Published in AR ☐                    │            │
│ └────────────────────────────────────┘ └──────────────────────────────────────┘            │
│ Live preview ▸ (renders public components with draft data, per locale)                      │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

| Concern | Spec |
|---|---|
| Tabs | One tab per locale with completeness dot (● complete, ◐ missing required fields, ○ not started). Side-by-side mode picks any two locales — typical flow: TR source on `start`, translation on `end`. |
| Direction | Each locale pane sets `dir` and `lang`; AR pane uses Arabic fonts. Inputs use logical CSS. |
| Structured ingredients | Row editor: quantity, max, unit, unitGrams, name, note, scalable. Row `id`s are generated once and shared across locales. "Copy structure from TR" clones groups/ids/quantities and blanks names for translation. A diff validator warns when ids or quantities differ across locales (quantities must match unless intentionally overridden). |
| Instructions | Sections → steps, drag to reorder, optional step image (upload flow below), optional timer. |
| Body | Markdown editor (CodeMirror 6) with toolbar for headings, links, images, and `::ebook{product=…}` picker. Preview rendered by the same remark pipeline as the public site (no eval). |
| Slugs | Generated per locale (`tr` transliteration: ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u; `ar` → Latin transliteration or manual). Uniqueness per `(locale, slug)` checked on blur. |
| Validation | Same Zod schemas as `validators/content.ts`; the client uses them for inline errors, the Server Action re-validates (client validation is UX only). |
| Saving | Server Action `savePost({ post, translations[], expectedUpdatedAt })`. Optimistic concurrency: if `posts.updated_at ≠ expectedUpdatedAt` → 409 "edited elsewhere" with reload prompt. Unsaved changes autosaved to `localStorage` (`nm:admin:draft:{postId}`) and `beforeunload` guard. |
| Publishing | Post-level `status` + per-locale `is_published`. Publish requires the locale's required fields + valid JSON-LD (dry-run `recipe-jsonld` generation). On publish: set `published_at` if null, then `revalidatePath('/{locale}/…')` / tag revalidation for affected locales. |
| Products | `/admin/products/[id]` mirrors the pattern: shared fields + `product_translations` tabs + variants table (content locale, SKU, TRY/USD/SAR prices in major units converted to minor on save, MoR IDs, PDF upload, active toggle). Activation requires PDF present and MoR ID set for the active provider. |

### 2.1 Auto-translation (TR → EN/AR, Workers AI)

Design: `docs/superpowers/specs/2026-11-16-auto-translation-design.md`. Free tooling only (Workers AI free allocation, 10,000 Neurons/day, resets 00:00 UTC).

| Concern | Spec |
|---|---|
| Trigger | "Automatic translation" card above the content tabs. One button per target locale; disabled while the form has unsaved changes or the TR title is empty. One locale per request (`translatePostAction` → `services/admin/post-translate.service.ts`). |
| Flow | Saved TR row → (1) strings-only JSON payload to `AI_TRANSLATE_MODEL` (1 retry on unusable JSON) → (2) body Markdown in ≤ 12,000-char chunks (fences / `:::` containers never split) → merge → deterministic checks → (3) review by `AI_REVIEW_MODEL` → `saveAiTranslation`. |
| Numbers never leave the server | The model only sees and returns text keyed by ingredient/step `id`. Quantities, `unitGrams`, timers, image keys and structure are copied from TR by code (`services/translation/payload.ts`); unknown ids are ignored, missing ones keep the TR text and are reported. |
| Write | Upsert of that locale with `is_published = 0`; The editor sends its saved version even on confirmation. A stale version fails before AI runs. The translation, audit and strictly increasing `posts.updated_at` share the same guarded batch as manual saves use. Success returns the new version. Both paths report `conflict` on stale writes. Editing pauses during translation and restored drafts retain their original version. Slug: existing slug kept; else `slugify(title)`, fallback `{trSlug}-{locale}`, suffixes `-2…-9`. Audit `post.translate` with counts only. |
| Metadata | `post_translations.ai_source_hash`, `ai_content_hash`, `ai_report_json`, `ai_translated_at`. Hash = SHA-256 of a normalised text-only projection (`services/translation/content-hash.ts`), stable through the editor's form round-trip. |
| Origin / out of date | No row → `none`; row without metadata → `manual`; content hash matches → `ai`; else `ai_edited`. `outdated` = TR hash ≠ `ai_source_hash`. |
| Overwrite guard | `manual`, `ai_edited` or published rows need explicit confirmation (`overwrite: true`); confirming unpublishes the row and revalidates its old paths. |
| Checks (code) | `missing_item`, `untranslated`, `clamped` (column limits), `wrong_script`, `numbers` (Arabic-Indic digits normalised), `body_headings`, `body_lists`, `body_links`, `body_directives`. |
| Review (AI) | Up to 20 issues, Turkish one-sentence messages, rendered as plain text. Any review failure saves the translation with `reviewed: false`. |
| Errors | `quota` (3036 daily allocation), `ai_unavailable` (capacity 3040, network, no binding), `model_output`, `source_missing`, `needs_confirm`, `slug`. Nothing is written on any error before step 3. |
| Models | `vars.AI_TRANSLATE_MODEL` / `AI_REVIEW_MODEL` in `wrangler.jsonc`. `lib/cloudflare/ai.ts` accepts only ids in its typed enum (currently `@cf/google/gemma-4-26b-a4b-it`, `@cf/zai-org/glm-4.7-flash`): swapping = add the id there + change the var. Thinking is disabled (`enable_thinking: false`). |
| Local dev | `AI` is a remote-only binding. `next dev` connects remote bindings only with `CF_REMOTE_BINDINGS=true` in `.env.local` after `npx wrangler login` (real Neurons are spent); otherwise translation reports `ai_unavailable`. Integration tests use `remoteBindings: false`. |
| Cost | Not yet measured. After the first real run, record "≈ N Neurons per recipe (EN + AR)" here from the Workers AI dashboard. |

## 3. Private staging and verified uploads

Migration 0012 adds `upload_intents`. Every intent expires after 15 minutes and binds a server-generated staging key to the admin, kind, target, type and exact size. Issuing an intent removes expired records.

1. The browser requests an intent. With S3 credentials the Worker signs a five-minute PUT to `EBOOKS_PRIVATE/staging/{destination pattern}` for every kind, including images. Without credentials, development and preview use the same-origin session-checked Worker PUT. It atomically claims the matching intent once and streams the declared length into private staging. Production disables this route.
2. Finalize consumes the matching intent once. It checks the staged size, MIME type, extension and first 16 bytes, then streams the same R2 version to a fresh UUID key in the destination bucket with canonical metadata. A changed version fails. A replayed S3 URL can only replace private staging.
3. For PDFs the Worker hashes the final object with native `crypto.DigestStream` before attaching it. Node development uses an incremental fallback. The browser uses the key returned by finalize. Staging and replaced objects are deleted after copying and swapping respectively. The daily sweep covers abandoned staging keys.
4. The preview and development `/media` route only serves generated image paths with matching canonical MIME and extension and sends `nosniff`. Production disables this route. Previously cached responses and legacy objects require separate operational review.

| Kind | Bucket | Key pattern | Types | Max size |
|---|---|---|---|---|
| `post_hero`, `step_image` | `MEDIA_PUBLIC` | `posts/{postId}/{uuid}.{ext}` | jpeg, png, webp, avif | 15 MB |
| `product_cover` | `MEDIA_PUBLIC` | `products/{productId}/{uuid}.{ext}` | jpeg, png, webp | 10 MB |
| `author_photo` | `MEDIA_PUBLIC` | `site/author/{uuid}.{ext}` | jpeg, png, webp | 5 MB |
| `ebook_pdf` | `EBOOKS_PRIVATE` | `ebooks/{productId}/{variantId}/{uuid}.pdf` | application/pdf (`%PDF-` magic) | 200 MB |

- At 03:17 UTC the daily Worker job pages through both buckets. Only server-generated keys older than 24 hours and absent from the full D1 reference inventory are eligible for deletion (see database.md). The same job purges expired admin sessions and codes. Each task can fail independently. Logs contain counts only. Preview inherits the trigger and currently shares the same D1 database and R2 buckets. Deploying both Workers schedules two runs against the same data.
- R2 API token: **Object Read & Write scoped to `MEDIA_PUBLIC` and `EBOOKS_PRIVATE` only**. Secrets `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, var `R2_ACCOUNT_ID`.
- Private staging bucket CORS: `AllowedOrigins: [https://naifmutfak.com, http://localhost:3000]`, `AllowedMethods: [PUT]`, `AllowedHeaders: [content-type]`, `MaxAgeSeconds: 3600`. Public reads on `MEDIA_PUBLIC` go through its custom domain, not CORS.
- Replacing a PDF on an active variant keeps old purchasers working: the new key is written atomically, the old object deleted afterwards.
- Images are stored as originals; optimized delivery is done by Cloudflare Image Transformations (editorial-system.md §3).

## 4. Read-Only Analytics

Source: D1 only (`orders`, `webhook_events`, `subscribers`). All queries in `repositories/analytics.repo.ts`, `SELECT` only, parameterized, date range ≤ 366 days, results cached 60s via the Cache API keyed by query + range.

**Sales (`/admin/analytics/sales`)**

| View | Query basis | Notes |
|---|---|---|
| KPI tiles | `status='paid'` within range: orders count, gross per currency, refunds count/amount, refund rate | **Revenue is never summed across currencies** — one tile per TRY/USD/SAR. |
| Revenue over time | `GROUP BY currency, date(paid_at,'unixepoch')` (day/week/month) | Line per currency. |
| By product & edition | join `product_variants` → `GROUP BY product_id, content_locale` | Shows which language editions sell. |
| By buyer locale | `GROUP BY customer_locale` | Storefront locale at checkout. |
| Checkout conversion | `paid / (paid + pending older than 1h + failed)` | Approximate; pending rows are purged after 48h. |
| Orders table | paginated (cursor on `created_at,id`), filters: status, provider, currency, product | Email masked `a***@domain` by default; "reveal" is an explicit action written to `admin_audit_log`. |
| Webhook health | `webhook_events` by `outcome` last 7 days; list of `failed` with error code | Variant-mismatch review queue. |

**Subscribers (`/admin/analytics/subscribers`)**

| View | Query basis |
|---|---|
| KPI tiles | active, pending (unconfirmed), unsubscribed, bounced; net growth in range |
| Growth over time | `GROUP BY date(created_at), status` |
| By locale / by source | `GROUP BY locale` · `GROUP BY source` (footer, recipe_card, ebook_callout, popup, checkout) |
| Confirmation rate | `confirmed_at IS NOT NULL / total` per source |
| Table | paginated, masked emails, filters by status/locale/source |

Exports: CSV download (`text/csv`, streamed) of the current filtered table; masked unless the export action is explicitly "unmasked", which is audited. No write actions on analytics pages; refunds and customer changes are performed in the MoR dashboard. The payments action only records a refund locally and never sends money.

Charts: server-rendered SVG components using the design tokens (no client charting library for v1).

## 5. E-book store switch

`site_settings` key `store` (`{ ebooksEnabled }`), toggled on `/admin/products` and audited. Missing or malformed row = closed. While closed the catalog service returns no e-book (nav links, pages, home block, article callouts) and `startCheckout` refuses; webhooks and downloads for existing orders keep working.

## 6. Legal notices

Authenticated admins edit the shared `site_settings` document `legal` at `/admin/legal`. The Zod schema requires a nonblank owner or trade name (`name`), postal `address` and contact `email`. Optional fields are `taxOffice`, `taxNumber` (text preserves leading zeros) and `updated` (ISO calendar date). These details are public in all three languages.

A missing or invalid document hides the entire identity block. Both the overview and settings screen then warn that the texts are drafts requiring owner details and legal review. Completing the fields does not certify legal review. The settings write and `settings.legal.update` audit entry share a D1 batch. The diff records changed field names only.

The localized notices live at `/privacy`, `/terms` and `/refund` under each locale. Closing the store removes links and sitemap entries for the latter two. Existing buyers can still open those URLs directly.
