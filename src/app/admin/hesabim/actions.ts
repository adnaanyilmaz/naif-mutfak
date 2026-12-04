'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { accountDeps } from '@/services/container';
import { addAdmin, changePassword, removeAdmin, signOut, signOutEverywhere } from '@/services/admin/account.service';
import { addAdminSchema, changePasswordSchema, removeAdminSchema } from '@/validators/admin/account';
import { clearSessionCookie, readSessionCookie } from '../../admin-giris/_server/session-cookie';
import { requireAdmin, requireOwner } from '../_server/require-admin';

export interface AccountFormState {
  status: 'idle' | 'error' | 'done';
  error?: 'invalid_current' | 'mismatch' | 'input' | 'not_allowed' | 'exists';
  /** Add admin: false when the invitation email could not be sent. */
  mailed?: boolean;
}

const text = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === 'string' ? v : '';
};

export async function signOutAction(): Promise<void> {
  await signOut(accountDeps(), await readSessionCookie());
  await clearSessionCookie();
  redirect('/admin-giris');
}

export async function signOutEverywhereAction(): Promise<void> {
  const admin = await requireAdmin();
  await signOutEverywhere(accountDeps(), admin);
  await clearSessionCookie();
  redirect('/admin-giris');
}

export async function changePasswordAction(_: AccountFormState, fd: FormData): Promise<AccountFormState> {
  const admin = await requireAdmin();
  const input = changePasswordSchema.safeParse({ current: text(fd, 'current'), password: text(fd, 'password'), confirm: text(fd, 'confirm') });
  if (!input.success) return { status: 'error', error: input.error.issues.some((i) => i.path[0] === 'confirm') ? 'mismatch' : 'input' };
  const r = await changePassword(accountDeps(), admin, input.data);
  if (!r.ok) return { status: 'error', error: r.error };
  // Every session ended, this one included.
  await clearSessionCookie();
  redirect('/admin-giris?sifre=yenilendi');
}

export async function addAdminAction(_: AccountFormState, fd: FormData): Promise<AccountFormState> {
  const owner = await requireOwner();
  const input = addAdminSchema.safeParse({ email: text(fd, 'email') });
  if (!input.success) return { status: 'error', error: 'input' };
  const r = await addAdmin(accountDeps(), owner, input.data);
  if (!r.ok) return { status: 'error', error: r.error === 'exists' ? 'exists' : 'not_allowed' };
  revalidatePath('/admin/yoneticiler');
  return { status: 'done', mailed: r.mailed };
}

export async function removeAdminAction(fd: FormData): Promise<void> {
  const owner = await requireOwner();
  const input = removeAdminSchema.safeParse({ id: text(fd, 'id') });
  if (!input.success) return;
  await removeAdmin(accountDeps(), owner, input.data);
  revalidatePath('/admin/yoneticiler');
}
