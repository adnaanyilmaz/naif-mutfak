import { recipePageDeps, requestClientKey, submitCommentDeps } from '@/services/container';
import { submitComment } from '@/services/community/comments.service';
import { getRecipePageSettings } from '@/services/settings/recipe-page.service';
import { commentInputSchema } from '@/validators/comments';

export const dynamic = 'force-dynamic';

const STATUS = { rate_limited: 429, captcha: 400, not_found: 404 } as const;

/** New comments are stored as pending and appear only after approval in /admin/comments. */
export async function POST(req: Request): Promise<Response> {
  const settings = await getRecipePageSettings(recipePageDeps());
  if (!settings.comments) return new Response(null, { status: 404 });
  const parsed = commentInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ ok: false, error: 'invalid_input', fields: parsed.error.issues.map((i) => i.path.join('.')) }, { status: 400 });
  }
  const result = await submitComment(submitCommentDeps(settings.ratings), parsed.data, await requestClientKey(req.headers));
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: STATUS[result.error] });
  return Response.json({ ok: true }, { status: 202, headers: { 'Cache-Control': 'no-store' } });
}
