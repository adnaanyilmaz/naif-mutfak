// Admin sign-in without Cloudflare Access: owner password, emailed one-time codes for every admin,
// password reset by email, sessions and admin management. Pure: storage, mail and clock are injected.
import { sha256Hex } from '@/lib/cloudflare/crypto';
import type { AdminAccountsRepo, AdminUserRecord, CodeRecord } from '@/repositories/admin-accounts';
import type { AdminIdentity } from './auth.service';
import { codeEmail, inviteEmail, resetEmail, type OutgoingEmail } from './auth-emails';
import { hashPassword, verifyPassword } from './password';

export const SESSION_DAYS = 7;
export const CODE_MINUTES = 10;
export const RESET_MINUTES = 30;
export const CODE_MAX_ATTEMPTS = 5;
export const CODE_RESEND_SECONDS = 60;
export const LOCK_AFTER_FAILURES = 10;
export const LOCK_MINUTES = 15;

const MINUTE = 60_000;

export interface AccountDeps {
  accounts: AdminAccountsRepo;
  /** Resolves false when the mail could not be handed to the provider. */
  sendMail: (mail: OutgoingEmail) => Promise<boolean>;
  limiter: { allow(key: string): Promise<boolean> };
  siteUrl: string;
  now: () => Date;
  newId: () => string;
  /** URL-safe random token (sessions, reset links). */
  randomToken: () => string;
  /** Six random digits. */
  randomCode: () => string;
  /** Local development only: the simulated mail binding delivers nothing, so codes and links are logged. */
  devLog?: (line: string) => void;
}

export type SignIn = { ok: true; token: string; expiresAt: Date } | { ok: false; error: 'invalid' | 'locked' | 'rate_limited' };

/** Spends the same work as a real check, so unknown emails are not faster to reject. */
let dummyHash: Promise<string> | null = null;
const dummy = () => (dummyHash ??= hashPassword('naif-mutfak-dummy-password'));

const codeHash = (userId: string, code: string) => sha256Hex(`${userId}:${code}`);

async function startSession(deps: AccountDeps, user: AdminUserRecord, code?: CodeRecord): Promise<SignIn> {
  const token = deps.randomToken();
  const now = deps.now();
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * MINUTE);
  const started = await deps.accounts.startSession({ tokenHash: await sha256Hex(token), userId: user.id, expiresAt }, now, {
    actorEmail: user.email,
    action: `auth.login.${code ? 'code' : 'password'}`,
    entityType: 'admin_user',
    entityId: user.id,
    diff: null,
  }, code ? { code, now: deps.now(), limit: CODE_MAX_ATTEMPTS } : undefined);
  if (!started) return { ok: false, error: 'invalid' };
  return { ok: true, token, expiresAt };
}

const isLocked = (u: AdminUserRecord, now: Date) => u.lockedUntil !== null && u.lockedUntil > now;

export async function passwordLogin(deps: AccountDeps, input: { email: string; password: string }, clientKey: string): Promise<SignIn> {
  if (!(await deps.limiter.allow(clientKey))) return { ok: false, error: 'rate_limited' };
  const user = await deps.accounts.findByEmail(input.email);
  if (!user?.passwordHash) {
    await verifyPassword(input.password, await dummy());
    return { ok: false, error: 'invalid' };
  }
  const now = deps.now();
  if (isLocked(user, now)) return { ok: false, error: 'locked' };
  if (!(await verifyPassword(input.password, user.passwordHash))) {
    const lock = await deps.accounts.recordFailure(user.id, now, new Date(now.getTime() + LOCK_MINUTES * MINUTE), LOCK_AFTER_FAILURES);
    return { ok: false, error: lock ? 'locked' : 'invalid' };
  }
  return startSession(deps, user);
}

/** Always answers the same way, whether or not the email belongs to an admin. */
export async function requestLoginCode(deps: AccountDeps, input: { email: string }, clientKey: string): Promise<{ ok: true } | { ok: false; error: 'rate_limited' }> {
  if (!(await deps.limiter.allow(clientKey))) return { ok: false, error: 'rate_limited' };
  const user = await deps.accounts.findByEmail(input.email);
  if (!user) return { ok: true };
  const now = deps.now();
  const last = await deps.accounts.latestCode(user.id, 'login');
  if (last && now.getTime() - last.createdAt.getTime() < CODE_RESEND_SECONDS * 1000) return { ok: true };

  const code = deps.randomCode();
  await deps.accounts.putCode({
    id: deps.newId(),
    userId: user.id,
    purpose: 'login',
    codeHash: await codeHash(user.id, code),
    attempts: 0,
    expiresAt: new Date(now.getTime() + CODE_MINUTES * MINUTE),
    createdAt: now,
  });
  await deps.sendMail(codeEmail(user.email, code, CODE_MINUTES));
  deps.devLog?.(`[dev] admin sign-in code: ${code}`);
  return { ok: true };
}

export async function verifyLoginCode(deps: AccountDeps, input: { email: string; code: string }, clientKey: string): Promise<SignIn> {
  if (!(await deps.limiter.allow(clientKey))) return { ok: false, error: 'rate_limited' };
  const user = await deps.accounts.findByEmail(input.email);
  if (!user) return { ok: false, error: 'invalid' };
  const now = deps.now();
  const code = await deps.accounts.latestCode(user.id, 'login');
  if (!code || code.expiresAt <= now || code.attempts >= CODE_MAX_ATTEMPTS) return { ok: false, error: 'invalid' };
  if (code.codeHash !== (await codeHash(user.id, input.code))) {
    await deps.accounts.bumpCodeAttempts(code.id, CODE_MAX_ATTEMPTS);
    return { ok: false, error: 'invalid' };
  }
  return startSession(deps, user, code);
}

/** Reset links go only to accounts that sign in with a password (the owner). Same answer either way. */
export async function requestPasswordReset(deps: AccountDeps, input: { email: string }, clientKey: string): Promise<{ ok: true } | { ok: false; error: 'rate_limited' }> {
  if (!(await deps.limiter.allow(clientKey))) return { ok: false, error: 'rate_limited' };
  const user = await deps.accounts.findByEmail(input.email);
  if (!user || user.role !== 'owner') return { ok: true };
  const now = deps.now();
  const token = deps.randomToken();
  await deps.accounts.putCode({
    id: deps.newId(),
    userId: user.id,
    purpose: 'reset',
    codeHash: await sha256Hex(token),
    attempts: 0,
    expiresAt: new Date(now.getTime() + RESET_MINUTES * MINUTE),
    createdAt: now,
  });
  const link = `${deps.siteUrl.replace(/\/+$/, '')}/admin-giris/sifre?token=${token}`;
  await deps.sendMail(resetEmail(user.email, link, RESET_MINUTES));
  deps.devLog?.(`[dev] admin password reset link: ${link}`);
  return { ok: true };
}

export async function resetPassword(deps: AccountDeps, input: { token: string; password: string }): Promise<{ ok: boolean }> {
  const code = await deps.accounts.findCodeByHash('reset', await sha256Hex(input.token), deps.now());
  if (!code) return { ok: false };
  const user = await deps.accounts.findById(code.userId);
  if (!user) return { ok: false };
  const ok = await deps.accounts.setPassword(user.id, await hashPassword(input.password), {
    actorEmail: user.email,
    action: 'auth.password.reset',
    entityType: 'admin_user',
    entityId: user.id,
    diff: null,
  }, { code, now: deps.now(), limit: 1 });
  return { ok };
}

/** Signs out every session, including this one: the caller sends the admin back to sign in. */
export async function changePassword(
  deps: Pick<AccountDeps, 'accounts'>,
  admin: AdminIdentity,
  input: { current: string; password: string },
): Promise<{ ok: true } | { ok: false; error: 'invalid_current' | 'not_allowed' }> {
  const user = await deps.accounts.findById(admin.sub);
  if (!user || user.role !== 'owner') return { ok: false, error: 'not_allowed' };
  if (user.passwordHash && !(await verifyPassword(input.current, user.passwordHash))) return { ok: false, error: 'invalid_current' };
  await deps.accounts.setPassword(user.id, await hashPassword(input.password), {
    actorEmail: user.email,
    action: 'auth.password.change',
    entityType: 'admin_user',
    entityId: user.id,
    diff: null,
  });
  return { ok: true };
}

export async function signOut(deps: Pick<AccountDeps, 'accounts'>, token: string | undefined): Promise<void> {
  if (token) await deps.accounts.deleteSession(await sha256Hex(token));
}

export async function signOutEverywhere(deps: Pick<AccountDeps, 'accounts'>, admin: AdminIdentity): Promise<void> {
  await deps.accounts.deleteSessionsOf(admin.sub, { actorEmail: admin.email, action: 'auth.logout.all', entityType: 'admin_user', entityId: admin.sub, diff: null });
}

export interface AdminListItem {
  id: string;
  email: string;
  role: AdminUserRecord['role'];
  lastLoginAt: Date | null;
  createdAt: Date;
}

export async function listAdmins(deps: Pick<AccountDeps, 'accounts'>): Promise<AdminListItem[]> {
  return (await deps.accounts.list()).map(({ id, email, role, lastLoginAt, createdAt }) => ({ id, email, role, lastLoginAt, createdAt }));
}

export type AddAdminResult = { ok: true; mailed: boolean } | { ok: false; error: 'forbidden' | 'exists' };

/** Owner only. Added admins have every permission except managing admins, and sign in with codes. */
export async function addAdmin(deps: AccountDeps, actor: AdminIdentity, input: { email: string }): Promise<AddAdminResult> {
  if (actor.role !== 'owner') return { ok: false, error: 'forbidden' };
  const id = deps.newId();
  const result = await deps.accounts.insert(
    { id, email: input.email, role: 'admin' },
    { actorEmail: actor.email, action: 'admin_user.add', entityType: 'admin_user', entityId: id, diff: null },
  );
  if (result === 'exists') return { ok: false, error: 'exists' };
  const mailed = await deps.sendMail(inviteEmail(input.email, `${deps.siteUrl.replace(/\/+$/, '')}/admin-giris/kod`));
  return { ok: true, mailed };
}

export async function removeAdmin(deps: Pick<AccountDeps, 'accounts'>, actor: AdminIdentity, input: { id: string }): Promise<{ ok: boolean }> {
  if (actor.role !== 'owner' || input.id === actor.sub) return { ok: false };
  const target = await deps.accounts.findById(input.id);
  if (!target || target.role === 'owner') return { ok: false };
  await deps.accounts.remove(target.id, { actorEmail: actor.email, action: 'admin_user.remove', entityType: 'admin_user', entityId: target.id, diff: null });
  return { ok: true };
}
