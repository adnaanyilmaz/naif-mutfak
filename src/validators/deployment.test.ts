import { describe, expect, it } from 'vitest';
import { validateDeployment, workerVars } from './deployment';

function environment(name: 'preview' | 'production', id: string) {
  return {
    name,
    vars: {
      ENVIRONMENT: name,
      SITE_URL: 'https://' + name + '.site.org',
      MEDIA_PUBLIC_URL: 'https://' + name + '.site.org/media',
      R2_MEDIA_BUCKET: name + '-media',
      R2_EBOOKS_BUCKET: name + '-books',
    },
    d1_databases: [{ binding: 'DB', database_id: id, database_name: name }],
    r2_buckets: [
      { binding: 'MEDIA_PUBLIC', bucket_name: name + '-media' },
      { binding: 'EBOOKS_PRIVATE', bucket_name: name + '-books' },
    ],
  };
}

const preview = environment('preview', '7677390e-4e31-4399-b577-a2f763f7942e');
const production = environment('production', '66c4303d-f9e2-4c25-8e94-c9512b4f57db');
const check = (changes: Partial<typeof production>) =>
  validateDeployment({ env: { preview, production: { ...production, ...changes } } });

describe('production deployment', () => {
  it('allows isolated storage and rejects development at both boundaries', () => {
    expect(check({})).toEqual([]);
    const vars = { ...production.vars, ENVIRONMENT: 'development' };
    expect(workerVars.safeParse(vars).success).toBe(false);
    expect(check({ vars: preview.vars })).not.toEqual([]);
    expect(validateDeployment({ env: { preview, production: { ...production, vars } } })).not.toEqual([]);
  });

  it.each(['https://example.com', 'http://site.org', 'https://localhost', 'https://foo.localhost', 'https://127.1', 'https://[::1]', 'REPLACE_SITE_URL'])('blocks %s at runtime and deploy', (url) => {
    for (const key of ['SITE_URL', 'MEDIA_PUBLIC_URL']) {
      const vars = { ...production.vars, [key]: url };
      expect(workerVars.safeParse(vars).success).toBe(false);
      expect(check({ vars })).not.toEqual([]);
    }
  });

  it.each(['7677390E-4E31-4399-B577-A2F763F7942E', 'REPLACE_D1_ID', '00000000-0000-0000-0000-000000000000'])('rejects D1 %s', (database_id) => {
    expect(check({ d1_databases: production.d1_databases.map((db) => ({ ...db, database_id })) })).not.toEqual([]);
  });

  it.each(['replace-production-media', 'preview-books', 'preview-media', 'production-books'])('rejects bucket %s even with matching upload vars', (name) => {
    expect(check({
      r2_buckets: production.r2_buckets.map((b) => b.binding === 'MEDIA_PUBLIC' ? { ...b, bucket_name: name } : b),
      vars: { ...production.vars, R2_MEDIA_BUCKET: name },
    })).not.toEqual([]);
  });

  it('rejects mismatched presign targets and missing bindings', () => {
    expect(check({ vars: { ...production.vars, R2_EBOOKS_BUCKET: 'preview-books' } })).not.toEqual([]);
    expect(check({ r2_buckets: [] })).not.toEqual([]);
  });
});
