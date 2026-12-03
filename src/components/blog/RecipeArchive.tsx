import type { PostCardView } from '@/services/content/posts.service';
import { CategoryTabs } from './CategoryTabs';
import { StoryCard } from './StoryCard';

interface RecipeArchiveProps {
  title: string;
  dek: string | null;
  posts: PostCardView[];
  emptyLabel: string;
  categories: ReadonlyArray<{ slug: string; label: string }>;
  activeCategory: string | null;
  allLabel: string;
  navLabel: string;
}

/** Recipe listing shared by the archive and the per-category pages. */
export function RecipeArchive({ title, dek, posts, emptyLabel, categories, activeCategory, allLabel, navLabel }: RecipeArchiveProps) {
  const tabs = [
    { href: '/blog', label: allLabel, active: activeCategory === null },
    ...categories.map((c) => ({ href: `/blog/kategori/${c.slug}`, label: c.label, active: activeCategory === c.slug })),
  ];
  return (
    <div className="mx-auto max-w-page px-4 pt-10 pb-12 sm:px-6 md:pt-16 md:pb-16 lg:px-8">
      <header className="max-w-content">
        <h1 className="font-display text-h1 font-extrabold">{title}</h1>
        {dek && <p className="mt-4 text-dek text-stone">{dek}</p>}
      </header>
      {categories.length > 0 && <CategoryTabs items={tabs} navLabel={navLabel} />}
      {posts.length === 0 ? (
        <p className="mt-16 text-ui text-stone">{emptyLabel}</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
          {posts.map((p, i) => (
            <StoryCard key={p.id} post={p} priority={i < 2} />
          ))}
        </div>
      )}
    </div>
  );
}
