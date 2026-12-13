import { beforeEach, describe, expect, it } from 'vitest';
import { sha256Hex } from '@/lib/cloudflare/crypto';
import type { AdminAccountsRepo, AdminUserRecord, CodeRecord } from '@/repositories/admin-accounts';
import type { AuditEntry } from '@/repositories/audit';
import {
  addAdmin,
  changePassword,
  passwordLogin,
  removeAdmin,
  requestLoginCode,
  requestPasswordReset,
  resetPassword,
  verifyLoginCode,
  type AccountDeps,
} from './account.service';
import type { OutgoingEmail } from './auth-emails';
import { AdminUnauthorizedError, authenticateAdmin } from './auth.service';
import { hashPassword } from './password';

const OWNER = '11111111-1111-4111-8111-111111111111';
const EDITOR = '22222222-2222-4222-8222-222222222222';

function memoryRepo(users: AdminUserRecord[]) {
  const sessions = new Map<string, { userId: string; expiresAt: Date }>();
  const codes: CodeRecord[] = [];
  const audit: AuditEntry[] = [];
  const repo: AdminAccountsRepo = {
    findByEmail: async (email) => users.find((u) => u.email === email) ?? null,
    findById: async (id) => users.find((u) => u.id === id) ?? null,
    list: async () => [...users],
    insert: async (u, a) => {
      if (users.some((x) => x.email === u.email)) return 'exists';
      users.push({ ...u, passwordHash: null, failedAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: new Date() });
      audit.push(a);
      return 'created';
    },
    remove: async (id, a) => {
      users.splice(users.findIndex((u) => u.id === id), 1);
      audit.push(a);
    },
    recordFailure: async (id, _now, until, limit) => {
      const u = users.find((x) => x.id === id);
      const lockedUntil = u && u.failedAttempts + 1 >= limit ? until : null;
      if (u) Object.assign(u, { failedAttempts: lockedUntil ? 0 : u.failedAttempts + 1, lockedUntil });
      return !!lockedUntil;
    },
    startSession: async (s, at, a, claim) => {
      if (claim) codes.splice(codes.indexOf(claim.code), 1);
      sessions.set(s.tokenHash, { userId: s.userId, expiresAt: s.expiresAt });
      const u = users.find((x) => x.id === s.userId);
      if (u) Object.assign(u, { failedAttempts: 0, lockedUntil: null, lastLoginAt: at });
      audit.push(a);
      return true;
    },
    findSession: async (hash, now) => {
      const s = sessions.get(hash);
      const user = s && s.expiresAt > now ? users.find((u) => u.id === s.userId) : undefined;
      return s && user ? { user, expiresAt: s.expiresAt } : null;
    },
    deleteSession: async (hash) => void sessions.delete(hash),
    setPassword: async (userId, hash, a) => {
      const u = users.find((x) => x.id === userId);
      if (u) u.passwordHash = hash;
      for (const [k, v] of sessions) if (v.userId === userId) sessions.delete(k);
      codes.splice(0, codes.length, ...codes.filter((c) => c.userId !== userId));
      audit.push(a);
      return true;
    },
    deleteSessionsOf: async (userId) => {
      for (const [k, v] of sessions) if (v.userId === userId) sessions.delete(k);
    },
    putCode: async (c) => {
      codes.splice(0, codes.length, ...codes.filter((x) => !(x.userId === c.userId && x.purpose === c.purpose)), c);
    },
    latestCode: async (userId, purpose) => codes.find((c) => c.userId === userId && c.purpose === purpose) ?? null,
    findCodeByHash: async (purpose, hash, now) => codes.find((c) => c.purpose === purpose && c.codeHash === hash && c.expiresAt > now) ?? null,
    bumpCodeAttempts: async (id) => {
      const c = codes.find((x) => x.id === id);
      if (c) c.attempts += 1;
    },
  };
  return { repo, sessions, codes, audit };
}

const user = (over: Partial<AdminUserRecord>): AdminUserRecord => ({
  id: OWNER, email: 'sahip@naif.test', role: 'owner', passwordHash: null, failedAttempts: 0, lockedUntil: null, lastLoginAt: null, createdAt: new Date(0), ...over,
});

let clock: Date;
let mails: OutgoingEmail[];
let mem: ReturnType<typeof memoryRepo>;
let n = 0;

function deps(over: Partial<AccountDeps> = {}): AccountDeps {
  return {
    accounts: mem.repo,
    sendMail: async (m) => {
      mails.push(m);
      return true;
    },
    limiter: { allow: async () => true },
    siteUrl: 'https://naif.test',
    now: () => clock,
    newId: () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`,
    randomToken: () => `token-${++n}-abcdefghijklmnopqrstuvwxyz`,
    randomCode: () => '123456',
    ...over,
  };
}

beforeEach(async () => {
  clock = new Date('2026-12-04T10:00:00Z');
  mails = [];
  mem = memoryRepo([user({ passwordHash: await hashPassword('sahibin-parolası-1', 1000) }), user({ id: EDITOR, email: 'editor@naif.test', role: 'admin' })]);
});

describe('password sign-in', () => {
  it('opens a 7-day session for the owner and authenticates it', async () => {
    const r = await passwordLogin(deps(), { email: 'sahip@naif.test', password: 'sahibin-parolası-1' }, 'k');
    if (!r.ok) throw new Error(r.error);
    expect(r.expiresAt.getTime() - clock.getTime()).toBe(7 * 24 * 3600_000);
    expect(await authenticateAdmin(r.token, { accounts: mem.repo, now: () => clock })).toEqual({ sub: OWNER, email: 'sahip@naif.test', role: 'owner' });
  });

  it('gives the same answer for a wrong password, an unknown email and a code-only admin', async () => {
    for (const email of ['sahip@naif.test', 'yok@naif.test', 'editor@naif.test']) {
      expect(await passwordLogin(deps(), { email, password: 'yanlış' }, 'k')).toEqual({ ok: false, error: 'invalid' });
    }
  });

  it('locks the account for 15 minutes after 10 failures', async () => {
    for (let i = 0; i < 9; i++) await passwordLogin(deps(), { email: 'sahip@naif.test', password: 'x' }, 'k');
    expect(await passwordLogin(deps(), { email: 'sahip@naif.test', password: 'x' }, 'k')).toEqual({ ok: false, error: 'locked' });
    expect(await passwordLogin(deps(), { email: 'sahip@naif.test', password: 'sahibin-parolası-1' }, 'k')).toEqual({ ok: false, error: 'locked' });
    clock = new Date(clock.getTime() + 16 * 60_000);
    expect((await passwordLogin(deps(), { email: 'sahip@naif.test', password: 'sahibin-parolası-1' }, 'k')).ok).toBe(true);
  });

  it('honours the rate limiter', async () => {
    expect(await passwordLogin(deps({ limiter: { allow: async () => false } }), { email: 'sahip@naif.test', password: 'x' }, 'k')).toEqual({ ok: false, error: 'rate_limited' });
  });
});

describe('emailed sign-in codes', () => {
  it('mails a code that signs the admin in once', async () => {
    await requestLoginCode(deps(), { email: 'editor@naif.test' }, 'k');
    expect(mails[0]).toMatchObject({ to: 'editor@naif.test', subject: expect.stringContaining('123456') });
    const r = await verifyLoginCode(deps(), { email: 'editor@naif.test', code: '123456' }, 'k');
    expect(r.ok).toBe(true);
    expect(await verifyLoginCode(deps(), { email: 'editor@naif.test', code: '123456' }, 'k')).toEqual({ ok: false, error: 'invalid' });
  });

  it('sends nothing for unknown emails but answers the same', async () => {
    expect(await requestLoginCode(deps(), { email: 'yok@naif.test' }, 'k')).toEqual({ ok: true });
    expect(mails).toHaveLength(0);
  });

  it('does not resend within a minute', async () => {
    await requestLoginCode(deps(), { email: 'editor@naif.test' }, 'k');
    await requestLoginCode(deps(), { email: 'editor@naif.test' }, 'k');
    expect(mails).toHaveLength(1);
  });

  it('expires after 10 minutes and burns after 5 wrong tries', async () => {
    await requestLoginCode(deps(), { email: 'editor@naif.test' }, 'k');
    for (let i = 0; i < 5; i++) await verifyLoginCode(deps(), { email: 'editor@naif.test', code: '000000' }, 'k');
    expect((await verifyLoginCode(deps(), { email: 'editor@naif.test', code: '123456' }, 'k')).ok).toBe(false);

    clock = new Date(clock.getTime() + 2 * 60_000);
    await requestLoginCode(deps(), { email: 'editor@naif.test' }, 'k');
    clock = new Date(clock.getTime() + 11 * 60_000);
    expect((await verifyLoginCode(deps(), { email: 'editor@naif.test', code: '123456' }, 'k')).ok).toBe(false);
  });

  it('logs the code in development when mail is not delivered', async () => {
    const lines: string[] = [];
    await requestLoginCode(deps({ sendMail: async () => false, devLog: (l) => lines.push(l) }), { email: 'editor@naif.test' }, 'k');
    expect(lines[0]).toContain('123456');
  });
});

describe('password reset and change', () => {
  it('mails a reset link to the owner only and sets a new password, ending sessions', async () => {
    const before = await passwordLogin(deps(), { email: 'sahip@naif.test', password: 'sahibin-parolası-1' }, 'k');
    await requestPasswordReset(deps(), { email: 'editor@naif.test' }, 'k');
    expect(mails).toHaveLength(0);
    await requestPasswordReset(deps(), { email: 'sahip@naif.test' }, 'k');
    const token = /token=([\w-]+)/.exec(mails[0]?.text ?? '')?.[1] ?? '';
    expect(await resetPassword(deps(), { token, password: 'yepyeni-parola-22' })).toEqual({ ok: true });
    expect(await resetPassword(deps(), { token, password: 'tekrar-parola-333' })).toEqual({ ok: false });
    expect(mem.sessions.size).toBe(0);
    expect(before.ok).toBe(true);
    expect((await passwordLogin(deps(), { email: 'sahip@naif.test', password: 'yepyeni-parola-22' }, 'k')).ok).toBe(true);
  });

  it('changes the password only with the current one', async () => {
    const owner = { sub: OWNER, email: 'sahip@naif.test', role: 'owner' as const };
    expect(await changePassword(deps(), owner, { current: 'yanlış', password: 'yepyeni-parola-22' })).toEqual({ ok: false, error: 'invalid_current' });
    expect(await changePassword(deps(), owner, { current: 'sahibin-parolası-1', password: 'yepyeni-parola-22' })).toEqual({ ok: true });
  });
});

describe('admin management', () => {
  const owner = { sub: OWNER, email: 'sahip@naif.test', role: 'owner' as const };
  const editor = { sub: EDITOR, email: 'editor@naif.test', role: 'admin' as const };

  it('lets only the owner add admins, who get an invitation', async () => {
    expect(await addAdmin(deps(), editor, { email: 'yeni@naif.test' })).toEqual({ ok: false, error: 'forbidden' });
    expect(await addAdmin(deps(), owner, { email: 'yeni@naif.test' })).toEqual({ ok: true, mailed: true });
    expect(mails[0]?.to).toBe('yeni@naif.test');
    expect(await addAdmin(deps(), owner, { email: 'yeni@naif.test' })).toEqual({ ok: false, error: 'exists' });
  });

  it('never removes the owner or oneself', async () => {
    expect(await removeAdmin(deps(), owner, { id: OWNER })).toEqual({ ok: false });
    expect(await removeAdmin(deps(), editor, { id: EDITOR })).toEqual({ ok: false });
    expect(await removeAdmin(deps(), owner, { id: EDITOR })).toEqual({ ok: true });
  });
});

describe('authenticateAdmin', () => {
  it('rejects missing, unknown and expired sessions', async () => {
    const d = { accounts: mem.repo, now: () => clock };
    await expect(authenticateAdmin(null, d)).rejects.toBeInstanceOf(AdminUnauthorizedError);
    await expect(authenticateAdmin('nope', d)).rejects.toBeInstanceOf(AdminUnauthorizedError);
    mem.sessions.set(await sha256Hex('old'), { userId: OWNER, expiresAt: new Date(clock.getTime() - 1) });
    await expect(authenticateAdmin('old', d)).rejects.toBeInstanceOf(AdminUnauthorizedError);
  });
});
