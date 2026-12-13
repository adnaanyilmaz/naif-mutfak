import Image from 'next/image';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/config';
import { Link } from '@/i18n/navigation';
import { categoryPath } from '@/services/content/posts.service';
import { dishes, images, type Layer } from './dishes';
import { HeroStage } from './HeroStage';
import styles from './hero.module.css';

function Flare() {
  return (
    <div className={styles.flare}>
      <span data-glow="" />
      {[8, 87, 16, 80, 12, 92, 23, 72, 6, 84, 19, 77].map((x, i) => (
        <i key={x} data-ember="" style={{ insetInlineStart: x + '%', insetBlockEnd: 24 + (i * 7) % 27 + '%' }} />
      ))}
    </div>
  );
}

function Dish({ layers, first }: { layers: readonly Layer[]; first: boolean }) {
  return (
    <div className={styles.art} aria-hidden="true">
      <div className={styles.dish} dir="ltr">
        {layers.map(({ image, x, top, width, height, angle }, i) => (
          <div
            key={i}
            data-layer={image}
            className={styles.layer}
            style={{
              insetInlineStart: (x - width / 2) / 10 + '%',
              insetBlockStart: top / 9 + '%',
              inlineSize: width / 10 + '%',
              blockSize: height / 9 + '%',
            }}
          >
            <Image
              src={`/images/hero/${image}.webp`}
              width={images[image][0]}
              height={images[image][1]}
              unoptimized
              {...(first ? { preload: true } : { loading: 'lazy' as const })}
              style={{ transform: `rotate(${angle}deg)` }}
              alt=""
            />
            {first && i === 0 && <Flare />}
          </div>
        ))}
      </div>
    </div>
  );
}

function Arrow() {
  return <span aria-hidden="true" className="rtl:-scale-x-100">→</span>;
}

const icons = {
  burger: 'M3 10a9 7 0 0 1 18 0H3Zm0 3h18M3 16h18v1a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1Zm6-9h.1m5 .5h.1',
  pizza: 'M3 6Q12 0 21 6L12 22Zm2 3q7-5 14 0m-9 2h.3m3.5 3h.3',
  cake: 'M3 12v8h18V10L9 6Zm0 4h18M3 12l18-2M11 7a2.5 2.5 0 1 1 4.5.8',
};

export async function HomeHero({ locale, ebooksOpen }: { locale: Locale; ebooksOpen: boolean }) {
  const t = await getTranslations({ locale, namespace: 'Home' });
  const categories = { pizza: 'pizza-sokak-lezzetleri', cake: 'kekler' } as const;

  return (
    <HeroStage>
      <nav aria-label={t('hero.nav')} className={styles.controls}>
        {dishes.map(({ id }) => (
          <button key={id} type="button" data-dish-button="" aria-label={t(`hero.${id}`)} aria-controls={`dish-${id}`}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={icons[id]} />
            </svg>
          </button>
        ))}
        <span className={styles.hint}>{t('hero.hint')} <span aria-hidden="true">↓</span></span>
      </nav>
      {dishes.map(({ id, layers }) => (
        <section key={id} data-dish={id} id={`dish-${id}`} aria-labelledby={`title-${id}`} className={styles.scene}>
          <Dish layers={layers} first={id === 'burger'} />
          <div className={styles.copy} data-copy="">
            {id === 'burger' ? (
              <>
                <p className={styles.eyebrow}>{t('eyebrow')}</p>
                <h1 id="title-burger" className="font-display text-display font-extrabold">{t('title')}</h1>
                <p className={styles.dek}>{t('dek')}</p>
                <div className={styles.actions}>
                  <Link href="/blog">{t('cta')} <Arrow /></Link>
                  {ebooksOpen && <Link href="/ebooks">{t('ctaSecondary')}</Link>}
                </div>
              </>
            ) : (
              <>
                <h2 id={`title-${id}`} className="font-display text-display font-extrabold">{t(`hero.${id}`)}</h2>
                <p className={styles.dek}>{t(`hero.${id}Dek`)}</p>
                <div className={styles.actions}>
                  <NextLink href={categoryPath(locale, categories[id])}>{t(`hero.${id}Cta`)} <Arrow /></NextLink>
                </div>
              </>
            )}
          </div>
        </section>
      ))}
    </HeroStage>
  );
}
