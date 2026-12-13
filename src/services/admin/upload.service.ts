// Direct-to-R2 uploads (admin.md §3): intent → browser PUT → finalize (verify size/type/magic, write, audit).
import type { SignedUpload, UploadSigner } from '@/lib/cloudflare/r2-presign';
import type { UploadBucket, UploadObjectStore } from '@/lib/cloudflare/r2';
import type { AdminPostsRepo } from '@/repositories/admin-posts';
import type { AdminProductsRepo } from '@/repositories/admin-products';
import type { UploadIntents } from '@/repositories/upload-intents';
import type { AuditRepo } from '@/repositories/audit';
import { mediaUrl } from '@/services/media/image-url';
import { AUTHOR_ENTITY_ID, type UploadFinalizeInput, type UploadIntentInput, type UploadKind } from '@/validators/admin/upload';
import type { AdminIdentity } from './auth.service';
import { allowedType, EXTENSIONS, isStagingKey, isKeyForKind, keyPrefix, sniffType, UPLOAD_POLICY } from './upload-policy';

export interface UploadDeps {
  stores: Record<UploadBucket, UploadObjectStore>;
  signer: UploadSigner;
  intents: UploadIntents;
  workerPut: boolean;
  now: () => Date;
  posts: Pick<AdminPostsRepo, 'exists' | 'setHeroImage'>;
  products: Pick<AdminProductsRepo, 'find' | 'findVariantOwner' | 'setCover' | 'setVariantPdf'>;
  audit: AuditRepo;
  /** Stores the author photo key; returns the previous key for cleanup. */
  setAuthorPhoto: (key: string, audit: Parameters<AuditRepo['record']>[0]) => Promise<{ previousKey: string | null }>;
  mediaBaseUrl: string;
  newId: () => string;
  /** ctx.waitUntil: post-response cleanup. */
  defer: (task: Promise<unknown>) => void;
}

export type UploadError = 'type' | 'size' | 'not_found' | 'bad_key' | 'missing_object';

export type IntentResult = { ok: true; key: string; upload: SignedUpload } | { ok: false; error: UploadError };
export type FinalizeResult = { ok: true; key: string; publicUrl: string | null } | { ok: false; error: UploadError };

/** Owner prefix for an entity, or null when the entity does not exist. */
async function resolvePrefix(deps: UploadDeps, kind: UploadKind, entityId: string): Promise<string | null> {
  switch (kind) {
    case 'post_hero':
    case 'step_image':
      return (await deps.posts.exists(entityId)) ? keyPrefix(kind, entityId) : null;
    case 'product_cover':
      return (await deps.products.find(entityId)) ? keyPrefix(kind, entityId) : null;
    case 'ebook_pdf': {
      const owner = await deps.products.findVariantOwner(entityId);
      return owner ? keyPrefix(kind, owner.productId, entityId) : null;
    }
    case 'author_photo':
      return entityId === AUTHOR_ENTITY_ID ? keyPrefix(kind, entityId) : null;
  }
}

export async function createUploadIntent(deps: UploadDeps, input: UploadIntentInput, actor: AdminIdentity): Promise<IntentResult> {
  const policy = UPLOAD_POLICY[input.kind];
  const type = allowedType(input.kind, input.contentType);
  if (!type) return { ok: false, error: 'type' };
  if (input.size > policy.maxBytes) return { ok: false, error: 'size' };
  const prefix = await resolvePrefix(deps, input.kind, input.entityId);
  if (!prefix) return { ok: false, error: 'not_found' };

  // Never derived from the client filename.
  const key = `staging/${prefix}${deps.newId()}.${EXTENSIONS[type]}`;
  const upload = await deps.signer.signPut('ebooks', key, type);
  const now = deps.now();
  await deps.intents.issue({
    key, actorId: actor.sub, kind: input.kind, entityId: input.entityId, size: input.size,
    contentType: type, workerPut: deps.workerPut, expiresAt: new Date(now.getTime() + 15 * 60_000),
  }, now);
  return { ok: true, key, upload };
}

export async function finalizeUpload(
  deps: UploadDeps,
  actor: AdminIdentity,
  input: UploadFinalizeInput,
): Promise<FinalizeResult> {
  const policy = UPLOAD_POLICY[input.kind];
  const store = deps.stores[policy.bucket];
  const prefix = await resolvePrefix(deps, input.kind, input.entityId);
  if (!prefix) return { ok: false, error: 'not_found' };
  if (!isKeyForKind(input.kind, input.key, `staging/${prefix}`)) return { ok: false, error: 'bad_key' };
  const intent = await deps.intents.consume({ ...input, actorId: actor.sub }, deps.now());
  if (!intent) return { ok: false, error: 'bad_key' };

  const staging = deps.stores.ebooks;
  const head = await staging.inspect(input.key);
  if (!head) return { ok: false, error: 'missing_object' };
  const discard = async (error: UploadError): Promise<FinalizeResult> => {
    await staging.delete(input.key);
    return { ok: false, error };
  };
  if (head.size !== intent.size || head.size > policy.maxBytes || head.size <= 0) return discard('size');
  const declared = allowedType(input.kind, intent.contentType);
  if (!declared || head.contentType !== declared || sniffType(head.prefix) !== declared ||
      !input.key.endsWith(`.${EXTENSIONS[declared]}`)) return discard('type');

  const body = await staging.openVersion(input.key, head.version);
  if (!body) return discard('missing_object');
  const key = `${prefix}${deps.newId()}.${EXTENSIONS[declared]}`;
  await store.put(key, body, declared, head.size);
  deps.defer(staging.delete(input.key));
  const reject = async (error: UploadError): Promise<FinalizeResult> => {
    await store.delete(key);
    return { ok: false, error };
  };

  const audit = {
    actorEmail: actor.email,
    action: `upload.${input.kind}`,
    entityType: 'upload' as const,
    entityId: input.entityId,
    diff: { key, size: head.size, type: declared },
  };

  let previous: { previousKey: string | null } | null;
  switch (input.kind) {
    case 'post_hero':
      previous = await deps.posts.setHeroImage(input.entityId, key, audit);
      break;
    case 'product_cover':
      previous = await deps.products.setCover(input.entityId, key, audit);
      break;
    case 'ebook_pdf': {
      const sha256 = await store.sha256(key);
      if (!sha256) return reject('missing_object');
      previous = await deps.products.setVariantPdf(input.entityId, { key, sizeBytes: head.size, sha256 }, {
        ...audit,
        diff: { ...audit.diff, sha256 },
      });
      break;
    }
    case 'author_photo':
      previous = await deps.setAuthorPhoto(key, { ...audit, entityType: 'settings', entityId: 'author' });
      break;
    case 'step_image':
      // The key is stored in the translation's instructions JSON when the post is saved.
      await deps.audit.record(audit);
      previous = { previousKey: null };
      break;
  }
  if (!previous) return reject('not_found');

  const old = previous.previousKey;
  if (old && old !== key) deps.defer(store.delete(old));
  return {
    ok: true,
    key,
    publicUrl: policy.bucket === 'media' ? mediaUrl(deps.mediaBaseUrl, key) : null,
  };
}

/** Worker PUT cannot write to either delivery namespace. Only finalize can publish bytes. */
export async function storeDevUpload(
  deps: UploadDeps,
  actor: AdminIdentity,
  bucket: UploadBucket,
  key: string,
  body: ReadableStream | null,
  size: number,
  contentType: string,
): Promise<boolean> {
  if (!deps.workerPut || bucket !== 'ebooks' || !isStagingKey(key) || !body || !Number.isSafeInteger(size) || size <= 0) return false;
  if (!(await deps.intents.claimPut(key, actor.sub, contentType, size, deps.now()))) return false;
  await deps.stores.ebooks.put(key, body, contentType, size);
  return true;
}
