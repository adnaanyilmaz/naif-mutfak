import { bytesToHex } from './crypto';
import { getBindings } from './env';

export interface StoredObject {
  body: ReadableStream;
  size: number;
}

export interface PrivateFileStore {
  get(key: string): Promise<StoredObject | null>;
}

/** Private e-book bucket. Only scheduled cleanup lists objects. Never public. */
export function getPrivateEbookStore(): PrivateFileStore {
  const bucket = getBindings().EBOOKS_PRIVATE;
  return {
    async get(key) {
      const obj = await bucket.get(key);
      return obj ? { body: obj.body, size: obj.size } : null;
    },
  };
}

export type UploadBucket = 'media' | 'ebooks';

export interface UploadObjectStore {
  inspect(key: string): Promise<{
    size: number;
    contentType: string | null;
    prefix: Uint8Array;
    version: string;
  } | null>;
  openVersion(key: string, version: string): Promise<ReadableStream | null>;
  /** Streams the object through SHA-256 (DigestStream on Workers). */
  sha256(key: string): Promise<string | null>;
  delete(key: string): Promise<void>;
  put(key: string, body: ReadableStream, contentType: string, size: number): Promise<void>;
}

function hasDigestStream(value: Crypto): value is Crypto & { DigestStream: typeof DigestStream } {
  return 'DigestStream' in value && typeof value.DigestStream === 'function';
}

async function digest(body: ReadableStream): Promise<string> {
  if (hasDigestStream(crypto)) {
    const stream = new crypto.DigestStream('SHA-256');
    await body.pipeTo(stream);
    return bytesToHex(new Uint8Array(await stream.digest));
  }
  // Node development has no Workers DigestStream. Keep its fallback incremental too.
  const { Sha256 } = await import('@aws-crypto/sha256-js');
  const hash = new Sha256();
  await body.pipeTo(new WritableStream<Uint8Array>({ write(chunk) { hash.update(chunk); } }));
  return bytesToHex(await hash.digest());
}

// Node's local binding proxy loses stream length. Send one bounded part at a time.
async function putLocal(bucket: R2Bucket, key: string, body: ReadableStream<Uint8Array>, size: number, options: R2PutOptions) {
  const partSize = 8 * 1024 * 1024;
  const upload = size > partSize ? await bucket.createMultipartUpload(key, options) : null;
  const parts: R2UploadedPart[] = [];
  let received = 0;
  let used = 0;
  const buffer = new Uint8Array(Math.min(partSize, size));
  try {
    await body.pipeTo(new WritableStream<Uint8Array>({
      async write(chunk) {
        received += chunk.length;
        if (received > size) throw Error('Upload exceeds declared length');
        for (let offset = 0; offset < chunk.length;) {
          const length = Math.min(buffer.length - used, chunk.length - offset);
          buffer.set(chunk.subarray(offset, offset + length), used);
          used += length;
          offset += length;
          if (upload && used === partSize) {
            parts.push(await upload.uploadPart(parts.length + 1, buffer));
            used = 0;
          }
        }
      },
    }));
    if (received !== size) throw Error('Incomplete upload');
    if (upload) {
      if (used) parts.push(await upload.uploadPart(parts.length + 1, buffer.slice(0, used)));
      await upload.complete(parts);
    } else {
      await bucket.put(key, buffer, options);
    }
  } catch (error) {
    await upload?.abort();
    throw error;
  }
}

function storeFor(bucket: R2Bucket): UploadObjectStore {
  return {
    async inspect(key) {
      const obj = await bucket.get(key, { range: { offset: 0, length: 16 } });
      if (!obj) return null;
      return {
        size: obj.size, contentType: obj.httpMetadata?.contentType ?? null,
        prefix: new Uint8Array(await obj.arrayBuffer()), version: obj.version,
      };
    },
    async openVersion(key, version) {
      // R2 GET returns a snapshot. Never copy a replacement after checking the prefix.
      const obj = await bucket.get(key);
      if (!obj || obj.version !== version) {
        await obj?.body.cancel();
        return null;
      }
      return obj.body;
    },
    async sha256(key) {
      const obj = await bucket.get(key);
      return obj ? digest(obj.body) : null;
    },
    async delete(key) {
      await bucket.delete(key);
    },
    async put(key, body, contentType, size) {
      const options = { httpMetadata: { contentType } };
      // Next may wrap the incoming request, losing the length required by R2.
      if (typeof FixedLengthStream !== 'function') {
        await putLocal(bucket, key, body, size, options);
      } else if (key.startsWith('staging/')) {
        const stream = new FixedLengthStream(size);
        await Promise.all([body.pipeTo(stream.writable), bucket.put(key, stream.readable, options)]);
      } else {
        await bucket.put(key, body, options);
      }
    },
  };
}

export function getUploadStores(env: Pick<CloudflareEnv, 'MEDIA_PUBLIC' | 'EBOOKS_PRIVATE'> = getBindings()): Record<UploadBucket, UploadObjectStore> {
  return { media: storeFor(env.MEDIA_PUBLIC), ebooks: storeFor(env.EBOOKS_PRIVATE) };
}

/** Public media object for the local `/media/*` dev route. */
export async function getPublicMediaObject(key: string): Promise<{ body: ReadableStream; contentType: string | null; size: number } | null> {
  const obj = await getBindings().MEDIA_PUBLIC.get(key);
  return obj ? { body: obj.body, contentType: obj.httpMetadata?.contentType ?? null, size: obj.size } : null;
}

export interface CleanupBucket {
  list(cursor: string | undefined): Promise<{ objects: { key: string; uploaded: Date }[]; cursor: string | undefined }>;
  delete(keys: string[]): Promise<void>;
}

function cleanupBucket(bucket: R2Bucket): CleanupBucket {
  return {
    async list(cursor) {
      const page = await bucket.list(cursor ? { cursor } : {});
      return { objects: page.objects, cursor: page.truncated ? page.cursor : undefined };
    },
    delete: (keys) => bucket.delete(keys),
  };
}

export function getCleanupBuckets(env: CloudflareEnv): Record<UploadBucket, CleanupBucket> {
  return { media: cleanupBucket(env.MEDIA_PUBLIC), ebooks: cleanupBucket(env.EBOOKS_PRIVATE) };
}
