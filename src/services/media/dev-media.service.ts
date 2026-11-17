// Serves MEDIA_PUBLIC originals through the Worker at MEDIA_PUBLIC_URL (`{SITE_URL}/media`) where there is no media
// custom domain: local development and the workers.dev preview. Production uses the bucket's custom domain.
export interface DevMediaDeps {
  environment: 'development' | 'preview' | 'production';
  getObject: (key: string) => Promise<{ body: ReadableStream; contentType: string | null; size: number } | null>;
}

const MEDIA_KEY = /^(posts|products)\/[\w-]+\/[\w-]+\.(jpg|png|webp|avif)$/;

/** Image Transformations prefix (`cdn-cgi/image/width=1080,format=auto/`) has no local equivalent: serve the original. */
const TRANSFORM_PREFIX = /^cdn-cgi\/image\/[^/]+\//;

export async function readDevMedia(deps: DevMediaDeps, path: string) {
  const key = path.replace(TRANSFORM_PREFIX, '');
  if (deps.environment === 'production' || !MEDIA_KEY.test(key)) return null;
  const obj = await deps.getObject(key);
  if (!obj) return null;
  // Keys are server-generated UUIDs, so a stored object never changes: cache it in the preview, never locally.
  const cacheControl = deps.environment === 'preview' ? 'public, max-age=31536000, immutable' : 'no-store';
  return { ...obj, cacheControl };
}
