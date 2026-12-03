import type { AuditEntry } from '@/repositories/audit';
import type { SiteSettingsRepo } from '@/repositories/site-settings';
import type { AdminIdentity } from '@/services/admin/auth.service';
import { mediaUrl } from '@/services/media/image-url';
import type { Locale } from '@/validators/content';
import { authorSettingsSchema, type AuthorInput, type AuthorSettings } from '@/validators/settings';

export interface AuthorDeps {
  settings: SiteSettingsRepo;
}

const EMPTY: AuthorSettings = { name: '', bio: { tr: '', en: '', ar: '' }, photoKey: null };

/** Never throws for bad stored data. */
export async function getAuthor(deps: AuthorDeps): Promise<AuthorSettings> {
  const parsed = authorSettingsSchema.safeParse(await deps.settings.get('author'));
  return parsed.success ? parsed.data : EMPTY;
}

export async function saveAuthor(deps: AuthorDeps, admin: Pick<AdminIdentity, 'email'>, input: AuthorInput): Promise<AuthorSettings> {
  const current = await getAuthor(deps);
  const next = authorSettingsSchema.parse({ ...input, photoKey: current.photoKey });
  await deps.settings.set('author', next, {
    actorEmail: admin.email,
    action: 'settings.author.update',
    entityType: 'settings',
    entityId: 'author',
    diff: { name: next.name !== current.name, bio: (['tr', 'en', 'ar'] as const).filter((l) => next.bio[l] !== current.bio[l]) },
  });
  return next;
}

/** Upload finalize: stores the new photo key and hands back the old one for cleanup. */
export async function setAuthorPhoto(deps: AuthorDeps, key: string, audit: AuditEntry): Promise<{ previousKey: string | null }> {
  const current = await getAuthor(deps);
  await deps.settings.set('author', { ...current, photoKey: key }, audit);
  return { previousKey: current.photoKey };
}

export interface AuthorView {
  name: string;
  bio: string;
  photoUrl: string | null;
}

/** Null until a name is set; an empty bio in this language falls back to Turkish. */
export function authorView(a: AuthorSettings, locale: Locale, mediaBaseUrl: string): AuthorView | null {
  if (!a.name) return null;
  return {
    name: a.name,
    bio: a.bio[locale] || a.bio.tr,
    photoUrl: a.photoKey ? mediaUrl(mediaBaseUrl, a.photoKey, 240) : null,
  };
}
