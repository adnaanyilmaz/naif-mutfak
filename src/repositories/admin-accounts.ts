import { and, asc, eq, gt, lt, sql } from 'drizzle-orm';
import { isGuardViolation } from './db-errors';
import { adminCodes, adminSessions, adminUsers } from '@/db/schema';
import type { Db } from '@/lib/cloudflare/db';
import type { AdminRole } from '@/validators/admin/account';
import { auditInsert, type AuditEntry } from './audit';

export interface AdminUserRecord {
  id: string;
  email: string;
  role: AdminRole;
  passwordHash: string | null;
  failedAttempts: number;
  lockedUntil: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export type CodePurpose = 'login' | 'reset';

export interface CodeRecord {
  id: string;
  userId: string;
  purpose: CodePurpose;
  codeHash: string;
  attempts: number;
  expiresAt: Date;
  createdAt: Date;
}

interface Claim {
  code: CodeRecord;
  now: Date;
  limit: number;
}

export interface AdminAccountsRepo {
  findByEmail(email: string): Promise<AdminUserRecord | null>;
  findById(id: string): Promise<AdminUserRecord | null>;
  list(): Promise<AdminUserRecord[]>;
  insert(user: { id: string; email: string; role: AdminRole }, audit: AuditEntry): Promise<'created' | 'exists'>;
  /** Deletes the user; sessions and codes go with it (FK cascade). */
  remove(id: string, audit: AuditEntry): Promise<void>;
  recordFailure(id: string, now: Date, until: Date, limit: number): Promise<boolean>;
  /** Successful sign-in: clears failures, stores the session, writes the audit entry, in one batch. */
  startSession(session: { tokenHash: string; userId: string; expiresAt: Date }, at: Date, audit: AuditEntry, claim?: Claim): Promise<boolean>;
  findSession(tokenHash: string, now: Date): Promise<{ user: AdminUserRecord; expiresAt: Date } | null>;
  deleteSession(tokenHash: string): Promise<void>;
  /** New password: clears failures, every session and every pending code. */
  setPassword(userId: string, hash: string, audit: AuditEntry, claim?: Claim): Promise<boolean>;
  deleteSessionsOf(userId: string, audit: AuditEntry): Promise<void>;
  /** Replaces any earlier code of this purpose for the user. */
  putCode(code: CodeRecord): Promise<void>;
  latestCode(userId: string, purpose: CodePurpose): Promise<CodeRecord | null>;
  findCodeByHash(purpose: CodePurpose, codeHash: string, now: Date): Promise<CodeRecord | null>;
  bumpCodeAttempts(id: string, limit: number): Promise<void>;
}

const userColumns = {
  id: adminUsers.id,
  email: adminUsers.email,
  role: adminUsers.role,
  passwordHash: adminUsers.passwordHash,
  failedAttempts: adminUsers.failedAttempts,
  lockedUntil: adminUsers.lockedUntil,
  lastLoginAt: adminUsers.lastLoginAt,
  createdAt: adminUsers.createdAt,
};

export function createAdminAccountsRepo(db: Db): AdminAccountsRepo {
  // The aggregate always returns a row, including after another request consumed the code.
  // As in guardUpdatedAt, malformed JSON rolls back the entire D1 batch.
  function guard(userId: string, purpose: CodePurpose, { code, now, limit }: Claim) {
    return db.select({ ok: sql<string>`json(case when count(*) = 1 then '1' else 'conflict' end)` })
      .from(adminCodes).where(and(eq(adminCodes.id, code.id), eq(adminCodes.userId, userId),
        eq(adminCodes.purpose, purpose), eq(adminCodes.codeHash, code.codeHash),
        gt(adminCodes.expiresAt, now), lt(adminCodes.attempts, limit)));
  }

  async function guardedBatch(run: () => Promise<unknown>) {
    try {
      await run();
      return true;
    } catch (err) {
      if (isGuardViolation(err)) return false;
      throw err;
    }
  }

  return {
    async findByEmail(email) {
      const [row] = await db.select(userColumns).from(adminUsers).where(eq(adminUsers.email, email)).limit(1);
      return row ?? null;
    },

    async findById(id) {
      const [row] = await db.select(userColumns).from(adminUsers).where(eq(adminUsers.id, id)).limit(1);
      return row ?? null;
    },

    async list() {
      return db.select(userColumns).from(adminUsers).orderBy(asc(adminUsers.createdAt));
    },

    async insert(user, audit) {
      const [existing] = await db.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.email, user.email)).limit(1);
      if (existing) return 'exists';
      await db.batch([db.insert(adminUsers).values(user), auditInsert(db, audit)]);
      return 'created';
    },

    async remove(id, audit) {
      await db.batch([db.delete(adminUsers).where(eq(adminUsers.id, id)), auditInsert(db, audit)]);
    },

    async recordFailure(id, now, until, limit) {
      const n = adminUsers.failedAttempts;
      const [row] = await db.update(adminUsers).set({
        failedAttempts: sql`case when ${n} + 1 >= ${limit} then 0 else ${n} + 1 end`,
        lockedUntil: sql`case when ${n} + 1 >= ${limit} then ${Math.floor(until.getTime() / 1000)} else null end`,
      }).where(and(eq(adminUsers.id, id), sql`coalesce(${adminUsers.lockedUntil}, 0) <= ${Math.floor(now.getTime() / 1000)}`))
        .returning({ lockedUntil: adminUsers.lockedUntil });
      return row?.lockedUntil !== null;
    },

    async startSession(s, at, audit, claim) {
      return guardedBatch(() => db.batch([
        ...(claim ? [guard(s.userId, 'login', claim), db.delete(adminCodes).where(eq(adminCodes.id, claim.code.id))] as const : [] as const),
        db.insert(adminSessions).values(s),
        db.update(adminUsers).set({ failedAttempts: 0, lockedUntil: null, lastLoginAt: at }).where(eq(adminUsers.id, s.userId)),
        auditInsert(db, audit),
      ]));
    },

    async findSession(tokenHash, now) {
      const [row] = await db
        .select({ ...userColumns, expiresAt: adminSessions.expiresAt })
        .from(adminSessions)
        .innerJoin(adminUsers, eq(adminUsers.id, adminSessions.userId))
        .where(and(eq(adminSessions.tokenHash, tokenHash), gt(adminSessions.expiresAt, now)))
        .limit(1);
      if (!row) return null;
      const { expiresAt, ...user } = row;
      return { user, expiresAt };
    },

    async deleteSession(tokenHash) {
      await db.delete(adminSessions).where(eq(adminSessions.tokenHash, tokenHash));
    },

    async setPassword(userId, hash, audit, claim) {
      return guardedBatch(() => db.batch([
        ...(claim ? [guard(userId, 'reset', claim)] as const : [] as const),
        db.update(adminUsers).set({ passwordHash: hash, failedAttempts: 0, lockedUntil: null }).where(eq(adminUsers.id, userId)),
        db.delete(adminSessions).where(eq(adminSessions.userId, userId)),
        db.delete(adminCodes).where(eq(adminCodes.userId, userId)),
        auditInsert(db, audit),
      ]));
    },

    async deleteSessionsOf(userId, audit) {
      await db.batch([db.delete(adminSessions).where(eq(adminSessions.userId, userId)), auditInsert(db, audit)]);
    },

    async putCode(code) {
      await db.batch([
        db.delete(adminCodes).where(and(eq(adminCodes.userId, code.userId), eq(adminCodes.purpose, code.purpose))),
        db.insert(adminCodes).values(code),
      ]);
    },

    async latestCode(userId, purpose) {
      const [row] = await db
        .select()
        .from(adminCodes)
        .where(and(eq(adminCodes.userId, userId), eq(adminCodes.purpose, purpose)))
        .limit(1);
      return row ?? null;
    },

    async findCodeByHash(purpose, codeHash, now) {
      const [row] = await db
        .select()
        .from(adminCodes)
        .where(and(eq(adminCodes.purpose, purpose), eq(adminCodes.codeHash, codeHash), gt(adminCodes.expiresAt, now)))
        .limit(1);
      return row ?? null;
    },

    async bumpCodeAttempts(id, limit) {
      await db.update(adminCodes).set({ attempts: sql`${adminCodes.attempts} + 1` })
        .where(and(eq(adminCodes.id, id), lt(adminCodes.attempts, limit)));
    },
  };
}

/** Expired sessions and codes: removed by the daily scheduled handler. */
export async function purgeExpired(db: Db, now: Date): Promise<number> {
  const [sessions, codes] = await db.batch([
    db.delete(adminSessions).where(lt(adminSessions.expiresAt, now)),
    db.delete(adminCodes).where(lt(adminCodes.expiresAt, now)),
  ]);
  return sessions.meta.changes + codes.meta.changes;
}
