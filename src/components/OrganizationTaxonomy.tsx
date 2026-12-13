import type { TaxonomyHubKind } from '../lib/hubs';
import type { OrganizationSummary } from '../types';

export const taxonomyPresentation = {
  category: {
    title: 'Categories',
    badgeClass: 'category-label',
    icon: (
      <>
        <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
        <path d="m3 12 9 4.5 9-4.5M3 16.5l9 4.5 9-4.5" />
      </>
    ),
  },
  technology: {
    title: 'Technologies',
    badgeClass: 'tag',
    icon: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 8h18m-11 3-3 3 3 3m4-6 3 3-3 3" />
      </>
    ),
  },
  topic: {
    title: 'Topics',
    badgeClass: 'tag muted',
    icon: (
      <>
        <path d="M3 5a2 2 0 0 1 2-2h6a2 2 0 0 1 1.4.6l8 8a2 2 0 0 1 0 2.8l-6 6a2 2 0 0 1-2.8 0l-8-8A2 2 0 0 1 3 11Z" />
        <circle cx="7.5" cy="7.5" r="1" />
      </>
    ),
  },
};

export function TaxonomyLabel({
  kind,
  id,
}: {
  kind: TaxonomyHubKind;
  id?: string;
}) {
  const { title, icon } = taxonomyPresentation[kind];
  return (
    <span className="taxonomy-label" id={id}>
      <svg
        className="taxonomy-icon"
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        {icon}
      </svg>
      {title}
    </span>
  );
}

export default function OrganizationTaxonomy({
  organization,
  facetHref,
  moreTopicsHref,
}: {
  organization: OrganizationSummary;
  facetHref?: (kind: TaxonomyHubKind, value: string) => string;
  moreTopicsHref?: string;
}) {
  const groups = [
    {
      kind: 'category',
      values: organization.categories?.length
        ? organization.categories
        : [organization.category],
    },
    { kind: 'technology', values: organization.technologies },
    { kind: 'topic', values: organization.topics },
  ] as const;

  return (
    <div className="organization-taxonomy">
      {groups.map(({ kind, values }) => {
        if (!values.length) return null;
        const { badgeClass } = taxonomyPresentation[kind];
        const groupId = `${organization.slug}-${kind}`;
        const visibleValues =
          kind === 'topic' && moreTopicsHref ? values.slice(0, 3) : values;
        const hiddenCount = values.length - visibleValues.length;

        return (
          <div
            className="taxonomy-group"
            id={groupId}
            role="group"
            aria-labelledby={`${groupId}-label`}
            key={kind}
          >
            <TaxonomyLabel kind={kind} id={`${groupId}-label`} />
            <div className="tag-row">
              {visibleValues.map((value) =>
                facetHref ? (
                  <a
                    className={badgeClass}
                    href={facetHref(kind, value)}
                    key={value}
                  >
                    {value}
                  </a>
                ) : (
                  <span className={badgeClass} key={value}>
                    {value}
                  </span>
                ),
              )}
              {hiddenCount > 0 && (
                <a
                  className="taxonomy-more"
                  href={moreTopicsHref}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`See all topics for ${organization.name}`}
                >
                  +{hiddenCount} more
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
