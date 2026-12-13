import { describe, expect, it } from 'vitest';
import { EnvValidationError, parseAiEnv, parseEnv, parseSigningSecret, parseUploadEnv } from './env';

const valid = {
  ENVIRONMENT: 'development',
  SITE_URL: 'http://localhost:3000',
  MEDIA_PUBLIC_URL: 'http://localhost:3000/media',
  PAYMENT_PROVIDER: 'lemonsqueezy',
};

it('validates the preview signing secret independently of provider credentials', () => {
  const secret = 's'.repeat(32);
  expect(parseSigningSecret({ ENVIRONMENT: 'preview', DOWNLOAD_SIGNING_SECRET: secret })).toBe(secret);
  expect(() => parseSigningSecret({ DOWNLOAD_SIGNING_SECRET: 'short' })).toThrow(EnvValidationError);
});

describe('parseEnv', () => {
  it('accepts a valid env', () => {
    expect(parseEnv(valid)).toEqual(valid);
  });

  it('ignores unknown keys such as bindings', () => {
    expect(parseEnv({ ...valid, DB: {} })).toEqual(valid);
  });

  it('rejects an invalid provider and a bad URL with all issues listed', () => {
    const run = () => parseEnv({ ...valid, PAYMENT_PROVIDER: 'stripe', SITE_URL: 'nope' });
    expect(run).toThrow(EnvValidationError);
    try {
      run();
    } catch (e) {
      expect(e instanceof EnvValidationError && e.issues.length).toBe(2);
    }
  });
});

describe('parseUploadEnv', () => {
  const buckets = { ...valid, R2_MEDIA_BUCKET: 'media', R2_EBOOKS_BUCKET: 'ebooks' };
  const credentials = { R2_ACCOUNT_ID: 'a'.repeat(32), R2_ACCESS_KEY_ID: 'b'.repeat(16), R2_SECRET_ACCESS_KEY: 'c'.repeat(32) };

  it.each(['development', 'preview'])('allows Worker uploads without credentials in %s', (ENVIRONMENT) => {
    expect(parseUploadEnv({ ...buckets, ENVIRONMENT, R2_ACCOUNT_ID: '' }).R2_ACCOUNT_ID).toBeUndefined();
    expect(parseUploadEnv({ ...buckets, ENVIRONMENT, ...credentials })).toMatchObject(credentials);
  });

  it('requires all three credentials in production', () => {
    const env = { ...buckets, ENVIRONMENT: 'production', ...credentials };
    expect(parseUploadEnv(env)).toMatchObject(credentials);
    for (const key of Object.keys(credentials)) {
      expect(() => parseUploadEnv({ ...env, [key]: '' })).toThrow(EnvValidationError);
    }
  });
});

describe('parseAiEnv', () => {
  it('parses AI model ids and rejects non-Workers-AI ids', () => {
    expect(
      parseAiEnv({ AI_TRANSLATE_MODEL: '@cf/google/gemma-4-26b-a4b-it', AI_REVIEW_MODEL: '@cf/zai-org/glm-4.7-flash' }).AI_REVIEW_MODEL,
    ).toBe('@cf/zai-org/glm-4.7-flash');
    expect(() => parseAiEnv({ AI_TRANSLATE_MODEL: 'gpt-4', AI_REVIEW_MODEL: '' })).toThrow(EnvValidationError);
  });
});
