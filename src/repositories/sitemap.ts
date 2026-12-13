import { and, eq } from 'drizzle-orm';
import { posts, postTranslations, products, productTranslations, productVariants } from '@/db/schema';
import type { Db } from '@/lib/cloudflare/db';

export function createSitemapRepo(db: Db) {
  return {
    async publishedPosts() {
      return db.select({
        id: posts.id, category: posts.category, locale: postTranslations.locale, slug: postTranslations.slug,
      }).from(posts).innerJoin(postTranslations, eq(posts.id, postTranslations.postId))
        .where(and(eq(posts.status, 'published'), eq(postTranslations.isPublished, true)));
    },

    async activeEditions() {
      return db.select({
        slug: products.slug, translation: productTranslations.locale, edition: productVariants.contentLocale,
      }).from(products)
        .innerJoin(productTranslations, eq(products.id, productTranslations.productId))
        .innerJoin(productVariants, eq(products.id, productVariants.productId))
        .where(and(eq(products.status, 'active'), eq(productVariants.isActive, true)));
    },
  };
}

export type SitemapRepo = ReturnType<typeof createSitemapRepo>;
