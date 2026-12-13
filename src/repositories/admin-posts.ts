import { and, desc, eq, ne, sql } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { posts, postTranslations } from '@/db/schema';
import type { Db } from '@/lib/cloudflare/db';
import { translationReportSchema, type TranslationReport } from '@/validators/admin/translation';
import type { Allergen, DietTag, Nutrition } from '@/services/recipe/diet';
import type { Ingredients, Instructions, Locale } from '@/validators/content';
import { auditInsert, type AuditEntry } from './audit';
import { isGuardViolation, isUniqueViolation } from './db-errors';
import { guardUpdatedAt } from './guards';

export type PostStatus = 'draft' | 'published' | 'archived';
export type Difficulty = 'easy' | 'medium' | 'advanced';

export interface AdminPostListItem {
  id: string;
  status: PostStatus;
  category: string;
  heroImageKey: string | null;
  updatedAt: Date;
  translations: { locale: Locale; title: string; slug: string; isPublished: boolean }[];
}

export interface AdminPostShared {
  status: PostStatus;
  category: string;
  isRecipe: boolean;
  prepMinutes: number | null;
  cookMinutes: number | null;
  restMinutes: number | null;
  baseServings: number | null;
  difficulty: Difficulty | null;
  featuredProductId: string | null;
  youtubeVideoId: string | null;
  relatedPostIds: string[];
  dietTags: DietTag[];
  allergens: Allergen[];
  nutrition: Nutrition | null;
}

export interface AdminTranslation {
  locale: Locale;
  slug: string;
  title: string;
  dek: string | null;
  bodyMd: string;
  heroImageAlt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  ingredients: Ingredients | null;
  instructions: Instructions | null;
  keywords: string[];
  cuisine: string | null;
  yieldUnit: string | null;
  equipment: string[];
  tips: string[];
  storageNote: string | null;
  servingNote: string | null;
  isPublished: boolean;
}

/** Stored with an AI-generated translation; hashes are compared to derive origin / out-of-date state. */
export interface AiTranslationMeta {
  sourceHash: string;
  contentHash: string;
  report: TranslationReport;
  translatedAt: Date;
}

export interface AdminPostRecord extends AdminPostShared {
  id: string;
  heroImageKey: string | null;
  publishedAt: Date | null;
  updatedAt: Date;
  translations: AdminTranslation[];
  /** Locales whose current row was written by auto-translation (metadata complete and valid). */
  aiMeta: Partial<Record<Locale, AiTranslationMeta>>;
}

export interface AiTranslationWrite {
  expectedUpdatedAt: Date;
  nextUpdatedAt: Date;
  postId: string;
  translation: AdminTranslation;
  meta: AiTranslationMeta;
  audit: AuditEntry;
}

export interface SavePostWrite {
  postId: string;
  expectedUpdatedAt: Date;
  nextUpdatedAt: Date;
  /** Set `published_at` when still null (first publish). */
  publishAt: Date | null;
  post: AdminPostShared;
  translations: AdminTranslation[];
  audit: AuditEntry;
}

export type SavePostOutcome = 'saved' | 'conflict' | 'slug_taken';

export interface AdminPostsRepo {
  list(): Promise<AdminPostListItem[]>;
  find(id: string): Promise<AdminPostRecord | null>;
  createDraft(input: { id: string; category: string }, audit: AuditEntry): Promise<void>;
  isSlugTaken(locale: Locale, slug: string, excludePostId: string): Promise<boolean>;
  save(write: SavePostWrite): Promise<SavePostOutcome>;
  /** Upserts one locale and advances the shared editor version atomically. */
  saveAiTranslation(write: AiTranslationWrite): Promise<SavePostOutcome>;
  /** Upload finalize: swaps the hero key without touching `updated_at` (editor concurrency token). */
  setHeroImage(postId: string, key: string, audit: AuditEntry): Promise<{ previousKey: string | null } | null>;
  exists(postId: string): Promise<boolean>;
  /** Hard delete; translations go with it (FK cascade). */
  remove(postId: string, audit: AuditEntry): Promise<void>;
}

const sharedColumns = {
  status: posts.status,
  category: posts.category,
  isRecipe: posts.isRecipe,
  prepMinutes: posts.prepMinutes,
  cookMinutes: posts.cookMinutes,
  restMinutes: posts.restMinutes,
  baseServings: posts.baseServings,
  difficulty: posts.difficulty,
  featuredProductId: posts.featuredProductId,
  youtubeVideoId: posts.youtubeVideoId,
  relatedPostIds: posts.relatedPostIdsJson,
  dietTags: posts.dietTagsJson,
  allergens: posts.allergensJson,
  nutrition: posts.nutritionJson,
};

function contentValues(t: AdminTranslation) {
  return {
    slug: t.slug,
    title: t.title,
    dek: t.dek,
    bodyMd: t.bodyMd,
    heroImageAlt: t.heroImageAlt,
    seoTitle: t.seoTitle,
    seoDescription: t.seoDescription,
    ingredientsJson: t.ingredients,
    instructionsJson: t.instructions,
    keywordsJson: t.keywords,
    cuisine: t.cuisine,
    yieldUnit: t.yieldUnit,
    equipmentJson: t.equipment,
    tipsJson: t.tips,
    storageNote: t.storageNote,
    servingNote: t.servingNote,
    isPublished: t.isPublished,
  };
}

export function createAdminPostsRepo(db: Db): AdminPostsRepo {
  return {
    async list() {
      const rows = await db
        .select({ id: posts.id, status: posts.status, category: posts.category, heroImageKey: posts.heroImageKey, updatedAt: posts.updatedAt })
        .from(posts)
        .orderBy(desc(posts.updatedAt));
      const translations = await db
        .select({
          postId: postTranslations.postId,
          locale: postTranslations.locale,
          title: postTranslations.title,
          slug: postTranslations.slug,
          isPublished: postTranslations.isPublished,
        })
        .from(postTranslations);
      return rows.map((p) => ({
        ...p,
        translations: translations.filter((t) => t.postId === p.id).map(({ postId: _p, ...t }) => t),
      }));
    },

    async find(id) {
      const [post] = await db
        .select({ id: posts.id, heroImageKey: posts.heroImageKey, publishedAt: posts.publishedAt, updatedAt: posts.updatedAt, ...sharedColumns })
        .from(posts)
        .where(eq(posts.id, id))
        .limit(1);
      if (!post) return null;
      const rows = await db.select().from(postTranslations).where(eq(postTranslations.postId, id));
      const aiMeta: Partial<Record<Locale, AiTranslationMeta>> = {};
      for (const t of rows) {
        const report = translationReportSchema.safeParse(t.aiReportJson);
        if (t.aiSourceHash && t.aiContentHash && t.aiTranslatedAt && report.success) {
          aiMeta[t.locale] = { sourceHash: t.aiSourceHash, contentHash: t.aiContentHash, report: report.data, translatedAt: t.aiTranslatedAt };
        }
      }
      return {
        ...post,
        relatedPostIds: post.relatedPostIds ?? [],
        dietTags: post.dietTags ?? [],
        allergens: post.allergens ?? [],
        aiMeta,
        translations: rows.map((t) => ({
          locale: t.locale,
          slug: t.slug,
          title: t.title,
          dek: t.dek,
          bodyMd: t.bodyMd,
          heroImageAlt: t.heroImageAlt,
          seoTitle: t.seoTitle,
          seoDescription: t.seoDescription,
          ingredients: t.ingredientsJson,
          instructions: t.instructionsJson,
          keywords: t.keywordsJson ?? [],
          cuisine: t.cuisine,
          yieldUnit: t.yieldUnit,
          equipment: t.equipmentJson ?? [],
          tips: t.tipsJson ?? [],
          storageNote: t.storageNote,
          servingNote: t.servingNote,
          isPublished: t.isPublished,
        })),
      };
    },

    async createDraft({ id, category }, audit) {
      await db.batch([db.insert(posts).values({ id, category, status: 'draft' }), auditInsert(db, audit)]);
    },

    async isSlugTaken(locale, slug, excludePostId) {
      const rows = await db
        .select({ id: postTranslations.id })
        .from(postTranslations)
        .where(and(eq(postTranslations.locale, locale), eq(postTranslations.slug, slug), ne(postTranslations.postId, excludePostId)))
        .limit(1);
      return rows.length > 0;
    },

    async save(w) {
      const { relatedPostIds, dietTags, allergens, nutrition, ...shared } = w.post;
      const stmts: [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]] = [
        guardUpdatedAt(db, 'posts', w.postId, w.expectedUpdatedAt),
        db
          .update(posts)
          .set({
            ...shared,
            relatedPostIdsJson: relatedPostIds,
            dietTagsJson: dietTags,
            allergensJson: allergens,
            nutritionJson: nutrition,
            updatedAt: w.nextUpdatedAt,
            ...(w.publishAt ? { publishedAt: sql`COALESCE(${posts.publishedAt}, ${Math.floor(w.publishAt.getTime() / 1000)})` } : {}),
          })
          .where(eq(posts.id, w.postId)),
      ];
      for (const t of w.translations) {
        const values = contentValues(t);
        stmts.push(
          db
            .insert(postTranslations)
            .values({ postId: w.postId, locale: t.locale, ...values })
            .onConflictDoUpdate({
              target: [postTranslations.postId, postTranslations.locale],
              set: { ...values, updatedAt: w.nextUpdatedAt },
            }),
        );
      }
      stmts.push(auditInsert(db, w.audit));
      try {
        await db.batch(stmts);
        return 'saved';
      } catch (err) {
        if (isGuardViolation(err)) return 'conflict';
        if (isUniqueViolation(err, 'post_translations.locale')) return 'slug_taken';
        throw err;
      }
    },

    async saveAiTranslation({ postId, expectedUpdatedAt, nextUpdatedAt, translation: t, meta, audit }) {
      const values = {
        ...contentValues(t),
        aiSourceHash: meta.sourceHash,
        aiContentHash: meta.contentHash,
        aiReportJson: meta.report,
        aiTranslatedAt: meta.translatedAt,
      };
      try {
        await db.batch([
          guardUpdatedAt(db, 'posts', postId, expectedUpdatedAt),
          db.update(posts).set({ updatedAt: nextUpdatedAt }).where(eq(posts.id, postId)),
          db
            .insert(postTranslations)
            .values({ postId, locale: t.locale, ...values })
            .onConflictDoUpdate({ target: [postTranslations.postId, postTranslations.locale], set: { ...values, updatedAt: nextUpdatedAt } }),
          auditInsert(db, audit),
        ]);
        return 'saved';
      } catch (err) {
        if (isGuardViolation(err)) return 'conflict';
        if (isUniqueViolation(err, 'post_translations.locale')) return 'slug_taken';
        throw err;
      }
    },

    async setHeroImage(postId, key, audit) {
      const [row] = await db.select({ previousKey: posts.heroImageKey }).from(posts).where(eq(posts.id, postId)).limit(1);
      if (!row) return null;
      await db.batch([
        db.update(posts).set({ heroImageKey: key, updatedAt: sql`${posts.updatedAt}` }).where(eq(posts.id, postId)),
        auditInsert(db, audit),
      ]);
      return { previousKey: row.previousKey };
    },

    async remove(postId, audit) {
      await db.batch([db.delete(posts).where(eq(posts.id, postId)), auditInsert(db, audit)]);
    },

    async exists(postId) {
      const rows = await db.select({ id: posts.id }).from(posts).where(eq(posts.id, postId)).limit(1);
      return rows.length > 0;
    },
  };
}
