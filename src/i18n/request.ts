import { headers } from 'next/headers';
import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import type trMessages from '../../messages/tr.json';
import { LOCALE_META } from './config';
import { routing } from './routing';

type Messages = typeof trMessages;

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const messages = (await import(`../../messages/${locale}.json`)) as { default: Messages };
  const admin = (await headers()).get('x-nm-admin-page') === '1';
  return {
    locale,
    messages: admin ? { ...messages.default, ...(await import('../../messages/admin/tr.json')).default } : messages.default,
    // `{n, number, digits}`: digits match Intl formatting elsewhere (ar → Arabic-Indic, like `ar-SA`).
    formats: { number: { digits: { numberingSystem: LOCALE_META[locale].numberingSystem } } },
  };
});
