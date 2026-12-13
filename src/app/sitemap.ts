import type { MetadataRoute } from 'next';
import { sitemapDeps } from '@/services/container';
import { buildSitemap } from '@/services/seo/sitemap.service';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap(sitemapDeps());
}
