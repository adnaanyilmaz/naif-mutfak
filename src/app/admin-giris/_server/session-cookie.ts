import { cookies } from 'next/headers';
import { ADMIN_SESSION_COOKIE } from '@/services/admin/auth.service';

/** HttpOnly, Secure, SameSite=Lax: never readable by scripts, never sent on cross-site POSTs. */
export async function setSessionCookie(token: string, expires: Date): Promise<void> {
  (await cookies()).set(ADMIN_SESSION_COOKIE, token, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', expires });
}

export async function readSessionCookie(): Promise<string | undefined> {
  return (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(ADMIN_SESSION_COOKIE);
}
