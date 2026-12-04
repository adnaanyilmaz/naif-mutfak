'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { accountDeps, requestClientKey } from '@/services/container';
import { passwordLogin, requestLoginCode, requestPasswordReset, resetPassword, verifyLoginCode } from '@/services/admin/account.service';
import { codeRequestSchema, codeVerifySchema, passwordLoginSchema, resetPasswordSchema, resetRequestSchema } from '@/validators/admin/account';
import { setSessionCookie } from './_server/session-cookie';

export interface FormState {
  status: 'idle' | 'error' | 'sent' | 'code';
  error?: 'invalid' | 'locked' | 'rate_limited' | 'input' | 'mismatch' | 'expired';
  /** Code step: the email the code was sent to (kept in the form, never in the URL). */
  email?: string;
  next?: string;
}

const text = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === 'string' ? v : '';
};
const clientKey = async () => `login:${await requestClientKey(await headers())}`;

export async function passwordLoginAction(_: FormState, fd: FormData): Promise<FormState> {
  const input = passwordLoginSchema.safeParse({ email: text(fd, 'email'), password: text(fd, 'password'), next: text(fd, 'next') || undefined });
  const email = text(fd, 'email');
  if (!input.success) return { status: 'error', error: 'invalid', email };
  const r = await passwordLogin(accountDeps(), input.data, await clientKey());
  if (!r.ok) return { status: 'error', error: r.error, email };
  await setSessionCookie(r.token, r.expiresAt);
  redirect(input.data.next);
}

export async function requestCodeAction(_: FormState, fd: FormData): Promise<FormState> {
  const input = codeRequestSchema.safeParse({ email: text(fd, 'email'), next: text(fd, 'next') || undefined });
  if (!input.success) return { status: 'error', error: 'input', email: text(fd, 'email') };
  const r = await requestLoginCode(accountDeps(), input.data, await clientKey());
  if (!r.ok) return { status: 'error', error: r.error, email: input.data.email };
  return { status: 'code', email: input.data.email, next: input.data.next };
}

export async function verifyCodeAction(_: FormState, fd: FormData): Promise<FormState> {
  const input = codeVerifySchema.safeParse({ email: text(fd, 'email'), code: text(fd, 'code'), next: text(fd, 'next') || undefined });
  const email = text(fd, 'email');
  if (!input.success) return { status: 'code', error: 'invalid', email };
  const r = await verifyLoginCode(accountDeps(), input.data, await clientKey());
  if (!r.ok) return { status: 'code', error: r.error, email, next: input.data.next };
  await setSessionCookie(r.token, r.expiresAt);
  redirect(input.data.next);
}

export async function requestResetAction(_: FormState, fd: FormData): Promise<FormState> {
  const input = resetRequestSchema.safeParse({ email: text(fd, 'email') });
  if (!input.success) return { status: 'error', error: 'input', email: text(fd, 'email') };
  const r = await requestPasswordReset(accountDeps(), input.data, await clientKey());
  return r.ok ? { status: 'sent' } : { status: 'error', error: r.error, email: input.data.email };
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const input = resetPasswordSchema.safeParse({ token: text(fd, 'token'), password: text(fd, 'password'), confirm: text(fd, 'confirm') });
  if (!input.success) {
    return { status: 'error', error: input.error.issues.some((i) => i.path[0] === 'confirm') ? 'mismatch' : input.error.issues.some((i) => i.path[0] === 'token') ? 'expired' : 'input' };
  }
  const r = await resetPassword(accountDeps(), input.data);
  if (!r.ok) return { status: 'error', error: 'expired' };
  redirect('/admin-giris?sifre=yenilendi');
}
