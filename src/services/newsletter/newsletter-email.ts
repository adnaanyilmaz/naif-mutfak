import type { Locale } from '@/i18n/config';
import { copy, linkEmail } from '../mail';

export function newsletterLinks(siteUrl: string, locale: Locale, token: string) {
  const href = new URL(`/${locale}/newsletter/unsubscribe?token=${token}`, siteUrl).href;
  const endpoint = new URL(`/api/newsletter/unsubscribe?locale=${locale}&token=${token}`, siteUrl);
  const headers = endpoint.protocol === 'https:' ? {
    'List-Unsubscribe': `<${endpoint.href}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  } : undefined;
  return { href, headers };
}

export function newsletterEmail(siteUrl: string, locale: Locale, to: string, confirm: string, unsubscribe: string) {
  const t = copy[locale].NewsletterLinks;
  const { href, headers } = newsletterLinks(siteUrl, locale, unsubscribe);
  const message = linkEmail(locale, to, t.subject, [t.invitation], [
    { href: new URL(`/${locale}/newsletter/confirm?token=${confirm}`, siteUrl).href, label: t.confirm },
    { href, label: t.unsubscribe },
  ]);
  if (headers) message.mail.headers = headers;
  return message;
}
