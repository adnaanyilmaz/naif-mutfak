import { z } from 'zod';
import { newsletterLinkDeps } from '@/services/container';
import { applyNewsletterLink } from '@/services/newsletter/links.service';
import { localeSchema } from '@/validators/content';

const query = z.object({ locale: localeSchema, token: z.string().regex(/^[a-f0-9]{64}$/) });
const headers = { 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

export function GET(req: Request) {
  const parsed = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return new Response(null, { status: 400, headers });
  const { locale, token } = parsed.data;
  return new Response(null, { status: 303, headers: { ...headers, Location: `/${locale}/newsletter/unsubscribe?token=${token}` } });
}

/** RFC 8058 one-click requests from mail clients. */
export async function POST(req: Request) {
  const parsed = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  const form = await req.formData().catch(() => null);
  if (!parsed.success || form?.get('List-Unsubscribe') !== 'One-Click') return new Response(null, { status: 400, headers });
  await applyNewsletterLink(newsletterLinkDeps(), { action: 'unsubscribe', token: parsed.data.token });
  return new Response(null, { status: 204, headers });
}
