import { downloadRequestSchema } from '@/validators/api';
import { cookies } from 'next/headers';
import { deliveryDeps } from '@/services/container';
import { issueDownloadToken, ORDER_COOKIE_NAME } from '@/services/payments/delivery.service';

export const dynamic = 'force-dynamic';

/** Exchanges the `nm_ord` checkout cookie or a library token for a 15-minute download URL once the order is paid. */
export async function POST(req: Request): Promise<Response> {
  const raw = await req.text();
  let body: unknown = {};
  if (raw) {
    try { body = JSON.parse(raw); } catch { body = null; }
  }
  const parsed = downloadRequestSchema.safeParse(body);
  if (!parsed.success) return Response.json({ ok: false, error: 'invalid_input' }, { status: 400 });
  const cookie = (await cookies()).get(ORDER_COOKIE_NAME)?.value;
  const result = await issueDownloadToken(deliveryDeps(), cookie, parsed.data.libToken);
  const headers = { 'Cache-Control': 'no-store' };
  if (result.status !== 'ok') {
    return Response.json({ ok: false, error: result.status }, { status: result.status === 'unauthorized' ? 401 : 409, headers });
  }
  return Response.json({ ok: true, url: `/api/download/${result.token}` }, { headers });
}
