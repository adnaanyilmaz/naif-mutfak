import { z } from 'zod';

function publicUrl(value: string) {
  if (!URL.canParse(value) || !value.startsWith('https://') || value.trim() !== value) return false;
  const url = new URL(value);
  if (url.username || url.password || url.search || url.hash) return false;
  const host = url.hostname.replace(/\.$/, '');
  return z.regexes.domain.test(host) && !/(^|\.)(localhost|local|invalid|test|example|internal)$|(^|\.)example\.(org|com|net)$/.test(host);
}

export const workerVars = z.object({
  ENVIRONMENT: z.enum(['production', 'preview']),
  SITE_URL: z.string().refine(publicUrl).refine((s) => URL.canParse(s) && new URL(s).pathname === '/'),
  MEDIA_PUBLIC_URL: z.string().refine(publicUrl),
});

const storage = z.object({
  name: z.string().min(1),
  d1_databases: z.array(z.object({ binding: z.literal('DB'), database_id: z.uuid(), database_name: z.string().min(1) })).length(1),
  r2_buckets: z.array(z.object({
    binding: z.enum(['MEDIA_PUBLIC', 'EBOOKS_PRIVATE']),
    bucket_name: z.string().regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/).refine((s) => !/replace|placeholder|change-?me|todo/.test(s)),
  })).length(2),
  vars: workerVars.extend({ R2_MEDIA_BUCKET: z.string(), R2_EBOOKS_BUCKET: z.string() }),
});

export function validateDeployment(config: unknown): string[] {
  const errors: string[] = [];
  const live = z.object({ env: z.object({ production: z.object({ vars: workerVars.extend({ ENVIRONMENT: z.literal('production') }) }) }) });
  if (!live.safeParse(config).success) {
    errors.push('env.production.vars içinde ENVIRONMENT=production, SITE_URL ve MEDIA_PUBLIC_URL için gerçek HTTPS alan adlarını ayarlayın.');
  }
  const result = z.object({ env: z.object({ production: storage, preview: storage }) }).safeParse(config);
  if (!result.success) {
    errors.push('Üretim ve önizleme ayarlarını kontrol edin. D1 kimliği ve iki R2 kova adı için yer tutucuları değiştirin.');
    return errors;
  }
  const { production, preview } = result.data.env;
  if (preview.vars.ENVIRONMENT !== 'preview' || production.name === preview.name ||
      [production.vars.SITE_URL, production.vars.MEDIA_PUBLIC_URL].some((url) =>
        [preview.vars.SITE_URL, preview.vars.MEDIA_PUBLIC_URL].some((other) => new URL(url).origin === new URL(other).origin))) {
    errors.push('Üretim ve önizleme Worker adları ve adresleri farklı olmalıdır.');
  }
  const databases = [production, preview].flatMap((env) => env.d1_databases);
  if (new Set(databases.map((db) => db.database_id.toLowerCase())).size !== 2 ||
      databases.some((db) => /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(db.database_id)) ||
      new Set(databases.map((db) => db.database_name)).size !== 2) {
    errors.push('Üretim için ayrı bir D1 veritabanı oluşturun.');
  }
  const buckets = new Set<string>();
  for (const env of [production, preview]) {
    for (const bucket of env.r2_buckets) {
      buckets.add(bucket.bucket_name);
      const expected = bucket.binding === 'MEDIA_PUBLIC' ? env.vars.R2_MEDIA_BUCKET : env.vars.R2_EBOOKS_BUCKET;
      if (expected !== bucket.bucket_name) errors.push('R2 değişkenlerini bağlı kova adlarıyla eşleştirin.');
    }
  }
  if (buckets.size !== 4) errors.push('Her ortam ve kullanım için ayrı R2 kovaları gereklidir.');
  return errors;
}
