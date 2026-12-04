import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password';

describe('admin passwords', () => {
  it('verifies the right password and rejects others', async () => {
    const stored = await hashPassword('doğru-parola-123', 1000);
    expect(stored).toMatch(/^pbkdf2-sha256\$1000\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    expect(await verifyPassword('doğru-parola-123', stored)).toBe(true);
    expect(await verifyPassword('yanlis-parola-123', stored)).toBe(false);
  });

  it('salts every hash', async () => {
    expect(await hashPassword('aynı-parola-123', 1000)).not.toBe(await hashPassword('aynı-parola-123', 1000));
  });

  it('rejects malformed or over-costly stored values', async () => {
    expect(await verifyPassword('x', '')).toBe(false);
    expect(await verifyPassword('x', 'bcrypt$10$a$b')).toBe(false);
    expect(await verifyPassword('x', 'pbkdf2-sha256$999999999$AAAA$AAAA')).toBe(false);
  });
});
