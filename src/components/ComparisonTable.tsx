import type { ReactNode } from 'react';
import type { ComparisonOrganization } from '../types';
import { taxonomyPresentation } from './OrganizationTaxonomy';

function missingData(label = 'Not recorded') {
  return <span className="comparison-missing">{label}</span>;
}

function taxonomyBadges(
  values: string[],
  kind: keyof typeof taxonomyPresentation,
) {
  if (!values.length) return missingData();

  return (
    <div className="tag-row">
      {values.map((value) => (
        <span className={taxonomyPresentation[kind].badgeClass} key={value}>
          {value}
        </span>
      ))}
    </div>
  );
}

function externalLink(url: string | undefined, label: string, name: string) {
  return url ? (
    <a href={url} target="_blank" rel="noreferrer">
      {label}
      <span className="sr-only"> for {name} (opens in a new tab)</span>
    </a>
  ) : (
    missingData()
  );
}

const rows: {
  label: string;
  value: (organization: ComparisonOrganization) => ReactNode;
}[] = [
  {
    label: 'Description',
    value: ({ description }) => description || missingData(),
  },
  {
    label: 'Participation years',
    value: ({ years }) => (years.length ? years.join(', ') : missingData()),
  },
  { label: 'Most recent year', value: ({ latestYear }) => latestYear },
  {
    label: 'Categories',
    value: ({ categories, category }) =>
      taxonomyBadges(
        categories?.length ? categories : [category].filter(Boolean),
        'category',
      ),
  },
  {
    label: 'Topics',
    value: ({ topics }) => taxonomyBadges(topics, 'topic'),
  },
  {
    label: 'Technologies',
    value: ({ technologies }) => taxonomyBadges(technologies, 'technology'),
  },
  {
    label: 'Total projects',
    value: ({ totalProjects }) => totalProjects.toLocaleString(),
  },
  {
    label: 'Official website',
    value: ({ website, name }) =>
      externalLink(website, 'Official website', name),
  },
  {
    label: 'Repository',
    value: ({ repository, name }) =>
      externalLink(
        repository.repositories[0]?.url ?? repository.organizationProfile,
        'Repository',
        name,
      ),
  },
];

export default function ComparisonTable({
  organizations,
}: {
  organizations: readonly ComparisonOrganization[];
}) {
  const years = [
    ...new Set(
      organizations.flatMap(({ projectCounts }) =>
        projectCounts.map(({ year }) => year),
      ),
    ),
  ].sort((a, b) => b - a);

  return (
    <div
      className="comparison-table-scroll"
      role="region"
      aria-label="Side-by-side organization comparison"
      tabIndex={0}
    >
      <table className="comparison-table" data-columns={organizations.length}>
        <caption className="sr-only">
          Selected organization profiles and project counts
        </caption>
        <thead>
          <tr>
            <th scope="col">Organization</th>
            {organizations.map(({ slug, name }) => (
              <th scope="col" key={slug}>
                <a href={`/org/${slug}/`}>{name}</a>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, value }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {organizations.map((organization) => (
                <td key={organization.slug}>{value(organization)}</td>
              ))}
            </tr>
          ))}
          {years.map((year) => (
            <tr key={year}>
              <th scope="row">Projects in {year}</th>
              {organizations.map(({ slug, projectCounts }) => (
                <td key={slug}>
                  {projectCounts.find((entry) => entry.year === year)
                    ?.projectCount ?? missingData()}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
