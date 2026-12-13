import { createPaymentReviews } from '@/repositories/payment-reviews';
// Composition root: binds request-scoped Cloudflare bindings to repositories and services.
// `app/` imports deps from here; business services stay pure and receive deps as arguments.
import { getDb } from '@/lib/cloudflare/db';
import { getTextModel } from '@/lib/cloudflare/ai';
import { getAiEnv, getBindings, getEnv, getPaymentEnv, getSigningSecret, getTurnstileEnv, getUploadEnv, isConfigured, waitUntil } from '@/lib/cloudflare/env';
import { verifyTurnstile } from '@/lib/cloudflare/turnstile';
import { createCommentsRepo } from '@/repositories/comments';
import { randomToken } from '@/lib/cloudflare/crypto';
import { sendEmail } from '@/lib/cloudflare/email';
import { clientKey, getCheckoutLimiter, getCommentLimiter, getDownloadLimiter, getLoginLimiter, getSubscribeLimiter } from '@/lib/cloudflare/rate-limit';
import { createAdminAccountsRepo } from '@/repositories/admin-accounts';
import type { AccountDeps } from './admin/account.service';
import { getPrivateEbookStore, getPublicMediaObject, getUploadStores } from '@/lib/cloudflare/r2';
import { createDevSigner, createR2Signer } from '@/lib/cloudflare/r2-presign';
import { createAdminPostsRepo } from '@/repositories/admin-posts';
import { createAdminProductsRepo } from '@/repositories/admin-products';
import { createAnalyticsRepo } from '@/repositories/analytics.repo';
import { createAuditRepo } from '@/repositories/audit';
import { createOrderMailRepo } from '@/repositories/order-mail';
import { queueReceipt, type LibraryMailDeps } from './payments/library.service';
import type { MailDeps } from './mail';
import { createOrderSummaryRepo } from '@/repositories/order-summary';
import { createOrdersRepo } from '@/repositories/orders';
import { createPostsRepo } from '@/repositories/posts';
import { createProductsRepo } from '@/repositories/products';
import { createSiteSettingsRepo } from '@/repositories/site-settings';
import { createSitemapRepo } from '@/repositories/sitemap';
import { createSubscribersRepo } from '@/repositories/subscribers';
import type { AdminAuthDeps } from './admin/auth.service';
import type { OverviewDeps } from './admin/overview.service';
import type { PaymentSettingsDeps } from './admin/payment-settings.service';
import type { AnalyticsDeps } from './admin/analytics.service';
import type { AdminPostsDeps, DeletePostDeps } from './admin/posts-admin.service';
import type { PostTranslateDeps } from './admin/post-translate.service';
import type { AdminProductsDeps, DeleteProductDeps } from './admin/products-admin.service';
import { createUploadIntents } from '@/repositories/upload-intents';
import type { UploadDeps } from './admin/upload.service';
import type { DevMediaDeps } from './media/dev-media.service';
import type { ContentDeps } from './content/posts.service';
import type { SubscribeDeps } from './newsletter/subscribe.service';
import type { SubmitDeps } from './community/comments.service';
import { setAuthorPhoto, type AuthorDeps } from './settings/author.service';
import type { RecipePageDeps } from './settings/recipe-page.service';
import type { SocialDeps } from './settings/social.service';
import { isEbookStoreOpen, type StoreSettingsDeps } from './settings/store.service';
import type { CheckoutDeps } from './payments/checkout.service';
import type { RedeemDeps } from './payments/delivery.service';
import { createLemonSqueezyProvider } from './payments/lemonsqueezy';
import { createPaddleProvider } from './payments/paddle';
import type { OrderStatusDeps } from './payments/order-status.service';
import type { PaymentProvider } from './payments/provider';
import { withTestCheckout, type TestCheckoutDeps } from './payments/test-checkout.service';
import type { WebhookDeps } from './payments/webhook.service';

import type { LegalDeps } from './settings/legal.service';
const now = () => new Date();
const newId = () => crypto.randomUUID();

export function storeSettingsDeps(): StoreSettingsDeps {
  return { settings: createSiteSettingsRepo(getDb()) };
}

const ebooksEnabled = () => isEbookStoreOpen(storeSettingsDeps());

export function authorDeps(): AuthorDeps {
  return { settings: createSiteSettingsRepo(getDb()) };
}

export function legalDeps(): LegalDeps {
  return { settings: createSiteSettingsRepo(getDb()) };
}

export function commentsDeps() {
  return { comments: createCommentsRepo(getDb()), now };
}

/** Public site key for the Turnstile widget, or null when comment captcha is off. */
export function turnstileSiteKey(): string | null {
  return getTurnstileEnv().TURNSTILE_SITE_KEY ?? null;
}

export function submitCommentDeps(ratingsEnabled: boolean): SubmitDeps {
  const db = getDb();
  const secret = getTurnstileEnv().TURNSTILE_SECRET_KEY;
  const posts = createPostsRepo(db);
  return {
    comments: createCommentsRepo(db),
    postExists: async (postId, locale) => (await posts.listPublishedByIds(locale, [postId])).length > 0,
    captcha: secret ? (token) => verifyTurnstile(secret, token) : null,
    limiter: getCommentLimiter(),
    ratingsEnabled,
    now,
    newId,
  };
}

export function recipePageDeps(): RecipePageDeps {
  return { settings: createSiteSettingsRepo(getDb()) };
}

export function sitemapDeps() {
  return { siteUrl: getEnv().SITE_URL, repo: createSitemapRepo(getDb()), ebooksEnabled };
}

export function robotsDeps() {
  return getEnv();
}

export function contentDeps(): ContentDeps {
  const db = getDb();
  const env = getEnv();
  return {
    posts: createPostsRepo(db),
    products: createProductsRepo(db),
    siteUrl: env.SITE_URL,
    mediaBaseUrl: env.MEDIA_PUBLIC_URL,
    ebooksEnabled,
  };
}

export function socialDeps(): SocialDeps {
  return { settings: createSiteSettingsRepo(getDb()) };
}

function mailDeps(): MailDeps {
  const env = getEnv();
  return {
    siteUrl: env.SITE_URL, sendMail: sendEmail, defer: waitUntil,
  };
}

export function newsletterLinkDeps() {
  return { subscribers: createSubscribersRepo(getDb()), now };
}

export function subscribeDeps(): SubscribeDeps {
  return { ...newsletterLinkDeps(), ...mailDeps(), secret: getSigningSecret(), limiter: getSubscribeLimiter(), newId };
}

export function libraryMailDeps(): LibraryMailDeps {
  return { ...orderStatusDeps(), ...mailDeps(), recipients: createOrderMailRepo(getDb()) };
}

/** Local development without Lemon Squeezy API keys: checkout opens /{locale}/checkout/test instead of the overlay. */
export function testCheckoutEnabled(): boolean {
  if (process.env.NODE_ENV === 'production' || getEnv().ENVIRONMENT !== 'development') return false;
  const env = getPaymentEnv();
  return (
    env.ENVIRONMENT === 'development' &&
    env.PAYMENT_PROVIDER === 'lemonsqueezy' &&
    !(env.LEMONSQUEEZY_API_KEY && env.LEMONSQUEEZY_STORE_ID) &&
    Boolean(env.LEMONSQUEEZY_WEBHOOK_SECRET)
  );
}

export function paymentProvider(): PaymentProvider {
  const env = getPaymentEnv();
  if (env.PAYMENT_PROVIDER === 'lemonsqueezy') {
    const ls = createLemonSqueezyProvider({
      webhookSecret: env.LEMONSQUEEZY_WEBHOOK_SECRET ?? '',
      apiKey: env.LEMONSQUEEZY_API_KEY,
      storeId: env.LEMONSQUEEZY_STORE_ID,
    });
    return testCheckoutEnabled() ? withTestCheckout(ls) : ls;
  }
  return createPaddleProvider({
    webhookSecret: env.PADDLE_WEBHOOK_SECRET ?? '',
    apiKey: env.PADDLE_API_KEY,
    clientToken: env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN,
    environment: env.PADDLE_ENV,
  });
}

export function webhookDeps(): WebhookDeps {
  const db = getDb();
  return {
    orders: createOrdersRepo(db), products: createProductsRepo(db), now, newId,
    queueReceipt: (id) => queueReceipt(libraryMailDeps(), id),
  };
}

export function checkoutDeps(): CheckoutDeps {
  const db = getDb();
  const env = getPaymentEnv();
  return {
    orders: createOrdersRepo(db),
    products: createProductsRepo(db),
    provider: paymentProvider(),
    secret: env.DOWNLOAD_SIGNING_SECRET,
    siteUrl: env.SITE_URL,
    now,
    newId,
    ebooksEnabled,
    limiter: getCheckoutLimiter(),
  };
}

/** Hashed client key for rate limiting (never the raw IP). */
export function requestClientKey(headers: Headers): Promise<string> {
  return clientKey(headers);
}

export function orderStatusDeps(): OrderStatusDeps {
  return { summaries: createOrderSummaryRepo(getDb()), secret: getSigningSecret(), now };
}

/** null outside local development (the test checkout routes then 404). */
export function testCheckoutDeps(): TestCheckoutDeps | null {
  if (!testCheckoutEnabled()) return null;
  const env = getPaymentEnv();
  return {
    summaries: createOrderSummaryRepo(getDb()),
    secret: env.DOWNLOAD_SIGNING_SECRET,
    webhookSecret: env.LEMONSQUEEZY_WEBHOOK_SECRET ?? '',
    provider: paymentProvider(),
    webhook: webhookDeps(),
    now,
  };
}

export function deliveryDeps(): RedeemDeps {
  const db = getDb();
  return {
    orders: createOrdersRepo(db),
    products: createProductsRepo(db),
    store: getPrivateEbookStore(),
    secret: getSigningSecret(),
    limiter: getDownloadLimiter(),
    now,
  };
}

/* ───────────── Admin ───────────── */

export function adminAuthDeps(): AdminAuthDeps {
  return { accounts: createAdminAccountsRepo(getDb()), now };
}

/** Six digits from the CSPRNG (rejection sampling keeps them uniform). */
function randomCode(): string {
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while ((buf[0] ?? 0) >= 4_294_000_000);
  return String((buf[0] ?? 0) % 1_000_000).padStart(6, '0');
}

export function accountDeps(): AccountDeps {
  const env = getEnv();
  return {
    accounts: createAdminAccountsRepo(getDb()),
    sendMail: sendEmail,
    limiter: getLoginLimiter(),
    siteUrl: env.SITE_URL,
    now,
    newId,
    randomToken: () => randomToken(32),
    randomCode,
    ...(process.env.NODE_ENV !== 'production' && env.ENVIRONMENT === 'development' ? { devLog: (line: string) => console.info(line) } : {}),
  };
}

export function adminPostsDeps(): AdminPostsDeps {
  const env = getEnv();
  return { posts: createAdminPostsRepo(getDb()), siteUrl: env.SITE_URL, mediaBaseUrl: env.MEDIA_PUBLIC_URL, now, newId };
}

export function postTranslateDeps(): PostTranslateDeps {
  const env = getAiEnv();
  return {
    posts: createAdminPostsRepo(getDb()),
    model: getTextModel(),
    translateModel: env.AI_TRANSLATE_MODEL,
    reviewModel: env.AI_REVIEW_MODEL,
    now,
  };
}

export function adminProductsDeps(): AdminProductsDeps {
  const env = getEnv();
  return {
    products: createAdminProductsRepo(getDb()),
    provider: env.PAYMENT_PROVIDER,
    mediaBaseUrl: env.MEDIA_PUBLIC_URL,
    now,
    newId,
  };
}

/** Deletes an R2 object after the response; a failure only leaves an orphan for the cleanup cron. */
const removeFrom = (bucket: 'media' | 'ebooks') => (key: string) =>
  waitUntil(getUploadStores()[bucket].delete(key).catch(() => undefined));

export function deletePostDeps(): DeletePostDeps {
  return { posts: createAdminPostsRepo(getDb()), removeMedia: removeFrom('media') };
}

export function deleteProductDeps(): DeleteProductDeps {
  return { products: createAdminProductsRepo(getDb()), removeMedia: removeFrom('media'), removeEbook: removeFrom('ebooks') };
}

export function uploadDeps(): UploadDeps {
  const db = getDb();
  const env = getUploadEnv();
  // Without S3 credentials the dev signer points at /api/admin/uploads/dev, which 404s in production.
  const signer =
    env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY
      ? createR2Signer({
          accountId: env.R2_ACCOUNT_ID,
          accessKeyId: env.R2_ACCESS_KEY_ID,
          secretAccessKey: env.R2_SECRET_ACCESS_KEY,
          bucketNames: { media: env.R2_MEDIA_BUCKET, ebooks: env.R2_EBOOKS_BUCKET },
          ttlSeconds: 300,
        })
      : createDevSigner(env.SITE_URL);
  return {
    intents: createUploadIntents(db),
    workerPut: devUploadsEnabled(),
    now,
    stores: getUploadStores(),
    signer,
    posts: createAdminPostsRepo(db),
    products: createAdminProductsRepo(db),
    audit: createAuditRepo(db),
    mediaBaseUrl: env.MEDIA_PUBLIC_URL,
    newId,
    defer: waitUntil,
    setAuthorPhoto: (key, audit) => setAuthorPhoto(authorDeps(), key, audit),
  };
}

/** Worker-proxied PUT fallback (admin-guarded) for development and the workers.dev preview without S3 credentials. */
export function devUploadsEnabled(): boolean {
  const env = getUploadEnv();
  return env.ENVIRONMENT !== 'production' && !(env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY);
}

export function analyticsDeps(): AnalyticsDeps {
  const db = getDb();
  return { analytics: createAnalyticsRepo(db), audit: createAuditRepo(db), now };
}

export function devMediaDeps(): DevMediaDeps {
  return { environment: getEnv().ENVIRONMENT, getObject: getPublicMediaObject };
}


export function overviewDeps(): OverviewDeps {
  return { posts: adminPostsDeps(), products: adminProductsDeps(), analytics: analyticsDeps() };
}

export function paymentSettingsDeps(): PaymentSettingsDeps {
  const env = getEnv();
  const db = getDb();
  const raw: Record<string, unknown> = { ...getBindings() };
  const paddleEnv = raw.PADDLE_ENV === 'production' ? 'production' : 'sandbox';
  return {
    provider: env.PAYMENT_PROVIDER,
    environment: env.ENVIRONMENT,
    paddleEnv,
    siteUrl: env.SITE_URL,
    testCheckout: process.env.NODE_ENV !== 'production' && env.ENVIRONMENT === 'development' && env.PAYMENT_PROVIDER === 'lemonsqueezy' && !(isConfigured('LEMONSQUEEZY_API_KEY') && isConfigured('LEMONSQUEEZY_STORE_ID')) && isConfigured('LEMONSQUEEZY_WEBHOOK_SECRET'),
    isConfigured,
    listProducts: () => createAdminProductsRepo(db).list(),
    webhookOutcomes: (since) => createAnalyticsRepo(db).webhookOutcomes(since),
    now,
  };
}

export function paymentReviewDeps() {
  return { ...webhookDeps(), reviews: createPaymentReviews(getDb()) };
}
