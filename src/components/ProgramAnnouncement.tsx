import { defaultFilters } from '../lib/filter';
import { serializeFilterState } from '../lib/url-state';

export default function ProgramAnnouncement({
  latestYear,
  embedded = false,
  compact = false,
}: {
  latestYear: number;
  embedded?: boolean;
  compact?: boolean;
}) {
  const years = Array.from({ length: 8 }, (_, index) => latestYear - index);
  const legacyUrl = `/${serializeFilterState({ ...defaultFilters, years })}`;

  return (
    <aside
      className={`program-announcement${embedded ? ' is-embedded' : ''}${compact ? ' is-compact' : ''}`}
      aria-label="GSoC 2027 announcement"
    >
      <p>
        <strong>GSoC 2027 has been announced.</strong> Explore organizations
        that participated every year from {years.at(-1)} to {latestYear}.
      </p>
      <a href={legacyUrl}>Browse legacy organizations</a>
    </aside>
  );
}
