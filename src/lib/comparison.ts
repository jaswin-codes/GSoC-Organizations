export const COMPARISON_LIMIT = 3;
export const COMPARISON_PATH = '/compare/';

export type ComparisonSelection = {
  slug: string;
  name: string;
};

export function isOrganizationSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

export function normalizeComparisonSlugs(
  slugs: Iterable<string>,
  known?: ReadonlySet<string>,
  aliases: Readonly<Record<string, string>> = {},
): string[] {
  const selection = new Set<string>();
  for (const value of slugs) {
    const slug = value.trim();
    if (!isOrganizationSlug(slug)) continue;
    const canonical = Object.hasOwn(aliases, slug) ? aliases[slug] : slug;
    if (known && !known.has(canonical)) continue;
    selection.add(canonical);
    if (selection.size === COMPARISON_LIMIT) break;
  }
  return [...selection];
}

export function parseComparisonSlugs(
  search: string,
  known: ReadonlySet<string>,
  aliases?: Readonly<Record<string, string>>,
): string[] {
  const slugs = new URLSearchParams(search).getAll('orgs');
  return normalizeComparisonSlugs(
    slugs.flatMap((value) => value.split(',')),
    known,
    aliases,
  );
}

export function comparisonPath(slugs: Iterable<string>): string {
  const selected = normalizeComparisonSlugs(slugs);
  return selected.length
    ? `${COMPARISON_PATH}?orgs=${selected.join(',')}`
    : COMPARISON_PATH;
}

export function comparisonShareUrl(
  origin: string,
  slugs: Iterable<string>,
): string {
  return new URL(comparisonPath(slugs), origin).href;
}

export function toggleComparison<T extends ComparisonSelection>(
  selection: readonly T[],
  organization: T,
): readonly T[] {
  if (selection.some(({ slug }) => slug === organization.slug))
    return selection.filter(({ slug }) => slug !== organization.slug);
  if (selection.length >= COMPARISON_LIMIT) return selection;
  return [...selection, organization];
}
