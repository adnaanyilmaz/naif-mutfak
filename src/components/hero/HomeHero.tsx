import Image from 'next/image';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/config';
import { Link } from '@/i18n/navigation';
import { categoryPath } from '@/services/content/posts.service';
import { baked, contact, raw, type Layer } from './borek';
import { HeroStage } from './HeroStage';
import styles from './hero.module.css';

function Piece({ layer }: { layer: Layer }) {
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
        <Image src={`/images/hero/${image}.webp`} fill unoptimized preload alt="" />
      )}
    </div>
  );
}

function Dish() {
  return (
    <div className={styles.art} aria-hidden="true">
      <div className={styles.dish} dir="ltr">
        <Piece layer={contact} />
        <div className={styles.mix}>
          <div className={styles.rawTray} data-tray="">
            {raw.map((layer, i) => <Piece key={i} layer={layer} />)}
          </div>
          <Piece layer={baked} />
        </div>
        <div className={styles.glow} data-glow="" />
      </div>
    </div>
  );
}

function Arrow() {
  return <span aria-hidden="true" className="rtl:-scale-x-100">→</span>;
}

export async function HomeHero({ locale, ebooksOpen }: { locale: Locale; ebooksOpen: boolean }) {
  const t = await getTranslations({ locale, namespace: 'Home' });

  return (
    <HeroStage>
      <section id="dish-borek" aria-labelledby="title-borek" className={styles.scene}>
        <Dish />
        <div className={styles.copy} data-copy="">
          <p className={styles.eyebrow}>{t('eyebrow')}</p>
          <h1 id="title-borek" className="font-display text-display font-extrabold">{t('title')}</h1>
          <p className={styles.dek}>{t('dek')}</p>
          <div className={styles.actions}>
            <Link href="/blog">{t('cta')} <Arrow /></Link>
            {ebooksOpen && <Link href="/ebooks">{t('ctaSecondary')}</Link>}
          </div>
          <p className={styles.caption}>
            {t('hero.borek')} · <NextLink href={categoryPath(locale, 'borek-katmer')}>{t('hero.borekCta')}</NextLink>
          </p>
        </div>
      </section>
    </HeroStage>
  );
}
