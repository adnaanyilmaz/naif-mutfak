import { getTranslations } from 'next-intl/server';
import { EditorialImage } from '@/components/media/EditorialImage';
import { Link } from '@/i18n/navigation';
import type { CategoryTile } from '@/services/content/posts.service';

interface CategoryGridProps {
  tiles: ReadonlyArray<CategoryTile & { label: string }>;
}

/** Category entry cards (DESIGN.md › Category Cards). Same lift and fade-up behaviour as recipe cards. */
export async function CategoryGrid({ tiles }: CategoryGridProps) {
  const t = await getTranslations('Blog');
  return (
    <ul className="mt-8 grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
      {tiles.map((tile, i) => (
        <li key={tile.category} data-reveal className="h-full">
          <div className="group lift-shadow flex h-full flex-col rounded-[1.25rem] border border-hairline bg-paper p-2 shadow-card transition-transform duration-200 ease-editorial hover:after:opacity-100 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-3 has-[a:focus-visible]:outline-terracotta motion-safe:hover:-translate-y-1">
            {/* Decorative: the card's name is the heading link below. */}
            <div aria-hidden>
              <EditorialImage src={tile.imageUrl} alt="" aspect="aspect-[4/3]" category={tile.category} priority={i < 2} zoom radius="rounded-2xl" />
            </div>
            <div className="flex flex-1 flex-col gap-1 px-2 pt-3 pb-2">
              <h2 className="font-display text-[1.0625rem] leading-snug font-bold transition-colors duration-200 group-hover:text-terracotta-deep md:text-[1.125rem]">
                <Link href={`/blog/kategori/${tile.category}`} className="after:absolute after:inset-0 after:rounded-[1.25rem] focus-visible:outline-none">
                  {tile.label}
                </Link>
              </h2>
              <p className="text-[0.875rem] text-muted">{t('recipeCount', { count: tile.count })}</p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
