// Admin identity from the session cookie (admin.md §1). requireAdmin() calls this on every admin
// page, Server Action and /api/admin handler; the middleware only fast-rejects requests without a cookie.
import { sha256Hex } from '@/lib/cloudflare/crypto';
import type { AdminAccountsRepo } from '@/repositories/admin-accounts';
import type { AdminRole } from '@/validators/admin/account';

export const ADMIN_SESSION_COOKIE = 'nm_admin';

export interface AdminIdentity {
  /** admin_users.id */
  sub: string;
  email: string;
  role: AdminRole;
}

export class AdminUnauthorizedError extends Error {
  constructor() {
    super('Admin session missing or expired');
    this.name = 'AdminUnauthorizedError';
  }
}

export class AdminForbiddenError extends Error {
  constructor() {
    super('Not allowed for this admin');
    this.name = 'AdminForbiddenError';
  }
}

export interface AdminAuthDeps {
  accounts: Pick<AdminAccountsRepo, 'findSession'>;
  now: () => Date;
}

export async function authenticateAdmin(token: string | null | undefined, deps: AdminAuthDeps): Promise<AdminIdentity> {
  if (!token || token.length > 200) throw new AdminUnauthorizedError();
  const found = await deps.accounts.findSession(await sha256Hex(token), deps.now());
  if (!found) throw new AdminUnauthorizedError();
  return { sub: found.user.id, email: found.user.email, role: found.user.role };
}

/** Admin management (add/remove admins) is owner-only. */
export function assertOwner(admin: AdminIdentity): void {
  if (admin.role !== 'owner') throw new AdminForbiddenError();
}
