import type { MetadataRoute } from 'next';
import { robotsDeps } from '@/services/container';
import { buildRobots } from '@/services/seo/sitemap.service';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return buildRobots(robotsDeps());
}
