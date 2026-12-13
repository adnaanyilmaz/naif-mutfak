import { and, eq, gt, lt } from 'drizzle-orm';
import { uploadIntents as intents } from '@/db/schema';
import type { Db } from '@/lib/cloudflare/db';

type Intent = typeof intents.$inferInsert;
type Target = Pick<Intent, 'key' | 'actorId' | 'kind' | 'entityId'>;

export function createUploadIntents(db: Db) {
  return {
    async issue(intent: Intent, now: Date) {
      await db.batch([
        db.delete(intents).where(lt(intents.expiresAt, now)),
        db.insert(intents).values(intent),
      ]);
    },
    async claimPut(key: string, actorId: string, contentType: string, size: number, now: Date) {
      const [row] = await db.update(intents).set({ workerPut: false }).where(and(
        eq(intents.key, key), eq(intents.actorId, actorId), eq(intents.workerPut, true),
        eq(intents.contentType, contentType), eq(intents.size, size), gt(intents.expiresAt, now),
      )).returning({ key: intents.key });
      return !!row;
    },
    async consume(target: Target, now: Date) {
      const [row] = await db.delete(intents).where(and(
        eq(intents.key, target.key), eq(intents.actorId, target.actorId), eq(intents.kind, target.kind),
        eq(intents.entityId, target.entityId), eq(intents.workerPut, false), gt(intents.expiresAt, now),
      )).returning({ contentType: intents.contentType, size: intents.size });
      return row ?? null;
    },
  };
}

export type UploadIntents = ReturnType<typeof createUploadIntents>;
