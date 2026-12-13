import { getLocale, getTranslations } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { NewsletterForm } from '@/components/newsletter/NewsletterForm';
import { getCategoryLabeler } from '@/i18n/category-label';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { CATEGORY_KEYS } from '@/services/content/category';
import type { SocialPlatform } from '@/services/settings/social-links';
import { Logo } from './Logo';
import { LegalLinks } from './LegalLinks';
import { ThemeSwitch } from './ThemeSwitch';
import { SocialIcon } from './SocialIcons';

export async function SiteFooter({ profiles, showEbooks }: { profiles: { platform: SocialPlatform; url: string }[]; showEbooks: boolean }) {
  const requested = await getLocale();
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const [t, n, h, b, label] = await Promise.all([
    getTranslations('Footer'),
    getTranslations('Newsletter'),
    getTranslations('Header'),
    getTranslations('Blog'),
    getCategoryLabeler(locale),
  ]);
  const link = 'inline-flex min-h-11 items-center hover:text-terracotta-deep';
  // Footer "Kategoriler" column: the first six categories (DESIGN.md › Footer).
  const categories = CATEGORY_KEYS.slice(0, 6).flatMap((slug) => {
    const name = label(slug);
    return name ? [{ slug, name }] : [];
  });
  return (
    <footer className="mt-8 print:hidden">
      <section aria-labelledby="newsletter-title" className="mx-auto max-w-page px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-terracotta-tint px-6 py-12 md:px-14 md:py-16">
          <div aria-hidden className="pointer-events-none absolute -end-16 -top-16 size-64 rounded-full bg-brand opacity-25 blur-3xl" />
          <div className="relative grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <h2 id="newsletter-title" className="font-display text-h2 font-extrabold">
                {n('title')}
              </h2>
              <p className="mt-3 max-w-md text-dek text-stone">{n('dek')}</p>
            </div>
            <NewsletterForm source="footer" />
          </div>
        </div>
      </section>

      <div className="mt-12 border-t border-hairline bg-linen">
        <div className="mx-auto max-w-page px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
            <div className="max-w-sm">
              <Logo />
              <p className="mt-4 text-ui text-stone">{t('tagline')}</p>
              {profiles.length > 0 && (
                <ul aria-label={t('follow')} className="mt-5 flex gap-2">
                  {profiles.map(({ platform, url }) => (
                    <li key={platform}>
                      <a
                        href={url}
                        target="_blank"
                        rel="me noopener noreferrer"
                        aria-label={t('followOn', { platform: t(`platforms.${platform}`) })}
                        className="flex size-11 items-center justify-center rounded-pill border border-edge bg-paper text-charcoal transition-colors duration-200 ease-editorial hover:border-terracotta hover:bg-terracotta hover:text-on-accent"
                      >
                        <SocialIcon platform={platform} />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <nav aria-label={t('explore')}>
              <p className="text-eyebrow font-semibold text-muted uppercase arabic:normal-case">{t('explore')}</p>
              <ul className="mt-2 text-ui font-medium">
                <li>
                  <Link href="/blog" className={link}>
                    {h('recipes')}
                  </Link>
                </li>
                {showEbooks && (
                  <li>
                    <Link href="/ebooks" className={link}>
                      {h('ebooks')}
                    </Link>
                  </li>
                )}
                <li>
                  <Link href="/about" className={link}>
                    {h('about')}
                  </Link>
                </li>
              </ul>
            </nav>
            <nav aria-label={t('categories')}>
              <p className="text-eyebrow font-semibold text-muted uppercase arabic:normal-case">{t('categories')}</p>
              <ul className="mt-2 text-ui font-medium">
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/blog/kategori/${c.slug}`} className={link}>
                      {c.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/blog" className={link}>
                    {b('allCategories')}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6">
            <LegalLinks showEbooks={showEbooks} />
            <ThemeSwitch />
          </div>
          <p className="mt-4 text-[0.8125rem] text-muted">
            © {new Date().getFullYear()} Naif Mutfak. {t('rights')}
          </p>
        </div>
      </div>
    </footer>
  );
}
