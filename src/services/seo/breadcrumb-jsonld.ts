export interface Crumb {
  name: string;
  /** Absolute URL. */
  url: string;
}

export function buildBreadcrumbJsonLd(trail: readonly Crumb[]) {
  return {
    '@context': 'https://schema.org' as const,
    '@type': 'BreadcrumbList' as const,
    itemListElement: trail.map((c, i) => ({ '@type': 'ListItem' as const, position: i + 1, name: c.name, item: c.url })),
  };
}
