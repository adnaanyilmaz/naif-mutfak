// The admin security boundary: called by admin/layout.tsx, every Server Action and every /api/admin handler.
import { cookies } from 'next/headers';
import { cache } from 'react';
import { adminAuthDeps } from '@/services/container';
import { ADMIN_SESSION_COOKIE, AdminUnauthorizedError, assertOwner, authenticateAdmin, type AdminIdentity } from '@/services/admin/auth.service';

async function authenticate(): Promise<AdminIdentity> {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  return authenticateAdmin(token, adminAuthDeps());
}

/** Throws AdminUnauthorizedError. Memoized per request. */
export const requireAdmin = cache(authenticate);

/** Owner-only actions (admin management). Throws AdminForbiddenError for other admins. */
export async function requireOwner(): Promise<AdminIdentity> {
  const admin = await requireAdmin();
  assertOwner(admin);
  return admin;
}

/** For the layout: identity, or null when the visitor must sign in. */
export async function getAdminOrNull(): Promise<AdminIdentity | null> {
  try {
    return await requireAdmin();
  } catch (err) {
    if (err instanceof AdminUnauthorizedError) return null;
    throw err;
  }
}
