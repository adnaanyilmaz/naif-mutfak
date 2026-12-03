import { contentDeps, recipePageDeps } from '@/services/container';
import { listCardsByIds } from '@/services/content/posts.service';
import { getRecipePageSettings } from '@/services/settings/recipe-page.service';
import { recipeCardsQuerySchema } from '@/validators/search';

export const dynamic = 'force-dynamic';

/** Favourites page: published recipe cards for ids kept in the visitor's browser. */
export async function GET(req: Request): Promise<Response> {
  if (!(await getRecipePageSettings(recipePageDeps())).favorites) return new Response(null, { status: 404 });
  const query = recipeCardsQuerySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!query.success) return Response.json({ ok: false, error: 'invalid_input' }, { status: 400 });
  const cards = await listCardsByIds(contentDeps(), query.data.locale, query.data.ids);
  return Response.json({ ok: true, cards }, { headers: { 'Cache-Control': 'no-store' } });
}
