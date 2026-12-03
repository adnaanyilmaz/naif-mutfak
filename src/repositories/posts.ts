import { and, count, desc, eq, inArray } from 'drizzle-orm';
import { posts, postTranslations } from '@/db/schema';
import type { Db } from '@/lib/cloudflare/db';
import type { Allergen, DietTag, Nutrition } from '@/services/recipe/diet';
import type { Ingredients, Instructions, Locale, VideoMode } from '@/validators/content';

export interface PostSummary {
  id: string;
  locale: Locale;
  slug: string;
  title: string;
  dek: string | null;
  category: string;
  heroImageKey: string | null;
  heroImageAlt: string | null;
  isRecipe: boolean;
  publishedAt: Date | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  restMinutes: number | null;
  difficulty: 'easy' | 'medium' | 'advanced' | null;
  youtubeVideoId: string | null;
}

export interface PostDetail extends PostSummary {
  bodyMd: string;
  seoTitle: string | null;
  seoDescription: string | null;
  ingredients: Ingredients | null;
  instructions: Instructions | null;
  keywords: string[] | null;
  cuisine: string | null;
  yieldUnit: string | null;
  equipment: string[] | null;
  tips: string[] | null;
  storageNote: string | null;
  servingNote: string | null;
  relatedPostIds: string[] | null;
  dietTags: DietTag[] | null;
  allergens: Allergen[] | null;
  nutrition: Nutrition | null;
  baseServings: number | null;
  featuredProductId: string | null;
  videoMode: VideoMode;
  updatedAt: Date;
}

/** Summary plus the text and labels recipe search matches on. */
export interface SearchablePost extends PostSummary {
  keywords: string[];
  ingredientNames: string[];
  dietTags: DietTag[];
}

export interface PostAlternate {
  locale: Locale;
  slug: string;
}

export interface PostsRepo {
  listPublished(locale: Locale, opts: { limit: number; offset: number; category?: string }): Promise<PostSummary[]>;
  /** Published post count per stored category value for one locale. */
  countPublishedByCategory(locale: Locale): Promise<Array<{ category: string; count: number }>>;
  findPublishedBySlug(locale: Locale, slug: string): Promise<PostDetail | null>;
  listPublishedAlternates(postId: string): Promise<PostAlternate[]>;
  /** Published posts among `ids` in this locale (any order). */
  listPublishedByIds(locale: Locale, ids: readonly string[]): Promise<PostSummary[]>;
  /** Every published post of one locale with its search text, newest first. */
  listSearchable(locale: Locale): Promise<SearchablePost[]>;
}

const summaryColumns = {
  id: posts.id,
  locale: postTranslations.locale,
  slug: postTranslations.slug,
  title: postTranslations.title,
  dek: postTranslations.dek,
  category: posts.category,
  heroImageKey: posts.heroImageKey,
  heroImageAlt: postTranslations.heroImageAlt,
  isRecipe: posts.isRecipe,
  publishedAt: posts.publishedAt,
  prepMinutes: posts.prepMinutes,
  cookMinutes: posts.cookMinutes,
  restMinutes: posts.restMinutes,
  difficulty: posts.difficulty,
  youtubeVideoId: posts.youtubeVideoId,
};

const isPublic = and(eq(posts.status, 'published'), eq(postTranslations.isPublished, true));

export function createPostsRepo(db: Db): PostsRepo {
  return {
    async listPublished(locale, { limit, offset, category }) {
      return db
        .select(summaryColumns)
        .from(postTranslations)
        .innerJoin(posts, eq(posts.id, postTranslations.postId))
        .where(and(isPublic, eq(postTranslations.locale, locale), category === undefined ? undefined : eq(posts.category, category)))
        .orderBy(desc(posts.publishedAt))
        .limit(limit)
        .offset(offset);
    },

    async countPublishedByCategory(locale) {
      return db
        .select({ category: posts.category, count: count() })
        .from(postTranslations)
        .innerJoin(posts, eq(posts.id, postTranslations.postId))
        .where(and(isPublic, eq(postTranslations.locale, locale)))
        .groupBy(posts.category);
    },

    async findPublishedBySlug(locale, slug) {
      const rows = await db
        .select({
          ...summaryColumns,
          bodyMd: postTranslations.bodyMd,
          seoTitle: postTranslations.seoTitle,
          seoDescription: postTranslations.seoDescription,
          ingredients: postTranslations.ingredientsJson,
          instructions: postTranslations.instructionsJson,
          keywords: postTranslations.keywordsJson,
          cuisine: postTranslations.cuisine,
          yieldUnit: postTranslations.yieldUnit,
          equipment: postTranslations.equipmentJson,
          tips: postTranslations.tipsJson,
          storageNote: postTranslations.storageNote,
          servingNote: postTranslations.servingNote,
          relatedPostIds: posts.relatedPostIdsJson,
          dietTags: posts.dietTagsJson,
          allergens: posts.allergensJson,
          nutrition: posts.nutritionJson,
          baseServings: posts.baseServings,
          featuredProductId: posts.featuredProductId,
          videoMode: posts.videoMode,
          updatedAt: postTranslations.updatedAt,
        })
        .from(postTranslations)
        .innerJoin(posts, eq(posts.id, postTranslations.postId))
        .where(and(isPublic, eq(postTranslations.locale, locale), eq(postTranslations.slug, slug)))
        .limit(1);
      return rows[0] ?? null;
    },

    async listSearchable(locale) {
      const rows = await db
        .select({
          ...summaryColumns,
          keywords: postTranslations.keywordsJson,
          ingredients: postTranslations.ingredientsJson,
          dietTags: posts.dietTagsJson,
        })
        .from(postTranslations)
        .innerJoin(posts, eq(posts.id, postTranslations.postId))
        .where(and(isPublic, eq(postTranslations.locale, locale)))
        .orderBy(desc(posts.publishedAt));
      return rows.map(({ keywords, ingredients, dietTags, ...summary }) => ({
        ...summary,
        keywords: keywords ?? [],
        ingredientNames: (ingredients ?? []).flatMap((g) => g.items.map((i) => i.name)),
        dietTags: dietTags ?? [],
      }));
    },

    async listPublishedByIds(locale, ids) {
      if (ids.length === 0) return [];
      return db
        .select(summaryColumns)
        .from(postTranslations)
        .innerJoin(posts, eq(posts.id, postTranslations.postId))
        .where(and(isPublic, eq(postTranslations.locale, locale), inArray(posts.id, [...ids])));
    },

    async listPublishedAlternates(postId) {
      return db
        .select({ locale: postTranslations.locale, slug: postTranslations.slug })
        .from(postTranslations)
        .innerJoin(posts, eq(posts.id, postTranslations.postId))
        .where(and(isPublic, eq(postTranslations.postId, postId)));
    },
  };
}
