import Image from 'next/image';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/config';
import { Link } from '@/i18n/navigation';
import { categoryPath } from '@/services/content/posts.service';
import { dishes, contact, type Layer } from './dishes';
import { HeroStage } from './HeroStage';
import styles from './hero.module.css';

function Piece({ layer, preload = false }: { layer: Layer; preload?: boolean }) {
  const { image, x, y, width, height, finished } = layer;
  return (
    <div
      data-layer={image}
      data-raw={finished ? undefined : ''}
      className={styles.layer}
      style={{
        insetInlineStart: x / 10 + '%', insetBlockStart: y / 9 + '%',
        inlineSize: width / 10 + '%', blockSize: height / 9 + '%',
      }}
    >
      {finished && (
        <Image src={`/images/hero/${image}.webp`} fill unoptimized preload={preload} alt="" />
      )}
    </div>
  );
}

function Dish({ dish }: { dish: typeof dishes[number] }) {
  const first = dish.id === 'borek';
  return (
    <div className={styles.art} aria-hidden="true">
      <div className={styles.dish} dir="ltr">
        <Piece layer={contact} preload={first} />
        {dish.id === 'acma' ? (
          <>
            <Piece layer={dish.pan} />
            {dish.rings.map((ring, i) => (
              <div key={i} className={styles.mix}>
                {ring.map(layer => <Piece key={layer.image} layer={layer} />)}
              </div>
            ))}
          </>
        ) : (
          <>
            <div className={styles.mix}>
              <div className={styles.rawTray} data-tray="">
                {dish.raw.map((layer, i) => <Piece key={i} layer={layer} />)}
              </div>
              <Piece layer={dish.baked} preload={first} />
            </div>
            {first ? <div className={styles.glow} data-glow="" /> : <Piece layer={dish.pour} />}
          </>
        )}
      </div>
    </div>
  );
}

function Arrow() {
  return <span aria-hidden="true" className="rtl:-scale-x-100">→</span>;
}

const icons = {
  borek: 'M2 11a10 6 0 1 0 20 0 10 6 0 1 0-20 0Zm0 0v3a10 6 0 0 0 20 0v-3M8 6l8 10M16 6 8 16M3 11h18',
  acma: 'M2 12a10 8 0 1 0 20 0 10 8 0 1 0-20 0Zm6 0a4 3 0 1 0 8 0 4 3 0 1 0-8 0ZM5 7l4 3m5-5-1 4m6 8-4-3m-5 5 1-4',
  baklava: 'M2 10 12 3l10 7-10 7Zm0 0v4l10 7 10-7v-4M12 17v4M9 10l3-2 3 2-3 2Z',
};

export async function HomeHero({ locale, ebooksOpen }: { locale: Locale; ebooksOpen: boolean }) {
  const t = await getTranslations({ locale, namespace: 'Home' });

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
      {dishes.map(dish => {
        const { id, category } = dish;
        return (
          <section key={id} data-dish={id} id={`dish-${id}`} aria-labelledby={`title-${id}`} className={styles.scene}>
            <Dish dish={dish} />
            <div className={styles.copy} data-copy="">
              {id === 'borek' ? (
                <>
                  <p className={styles.eyebrow}>{t('eyebrow')}</p>
                  <h1 id="title-borek" className="font-display text-display font-extrabold">{t('title')}</h1>
                  <p className={styles.dek}>{t('dek')}</p>
                  <div className={styles.actions}>
                    <Link href="/blog">{t('cta')} <Arrow /></Link>
                    {ebooksOpen && <Link href="/ebooks">{t('ctaSecondary')}</Link>}
                  </div>
                  <p className={styles.caption}>
                    {t('hero.borek')} · <NextLink href={categoryPath(locale, category)}>{t('hero.borekCta')}</NextLink>
                  </p>
                </>
              ) : (
                <>
                  <h2 id={`title-${id}`} className="font-display text-display font-extrabold">{t(`hero.${id}`)}</h2>
                  <p className={styles.dek}>{t(`hero.${id}Dek`)}</p>
                  <div className={styles.actions}>
                    <NextLink href={categoryPath(locale, category)}>{t(`hero.${id}Cta`)} <Arrow /></NextLink>
                  </div>
                </>
              )}
            </div>
          </section>
        );
      })}
    </HeroStage>
  );
}
