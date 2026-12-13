import {
  COMPARISON_LIMIT,
  comparisonPath,
  type ComparisonSelection,
} from '../lib/comparison';
import {
  saveComparison,
  toggleSavedComparison,
  useComparison,
} from '../lib/comparison-store';

function ComparisonIcon({ selected = false }: { selected?: boolean }) {
  return (
    <svg className="comparison-icon" viewBox="0 0 24 24" aria-hidden="true">
      {selected ? (
        <path d="m5 12 4 4L19 6" />
      ) : (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M12 5v14" />
        </>
      )}
    </svg>
  );
}

export function ComparisonToggle({
  organization,
  compact = false,
}: {
  organization: ComparisonSelection;
  compact?: boolean;
}) {
  const { selected } = useComparison();
  const isSelected = selected.some(({ slug }) => slug === organization.slug);
  const isFull = !isSelected && selected.length >= COMPARISON_LIMIT;

  return (
    <button
      type="button"
      className={
        compact
          ? 'comparison-toggle comparison-card-toggle'
          : 'button secondary-button comparison-toggle comparison-profile-toggle'
      }
      aria-label={compact ? `Compare ${organization.name}` : undefined}
      aria-pressed={isSelected}
      aria-disabled={isFull || undefined}
      title={
        isFull
          ? 'Remove an organization to add another'
          : isSelected
            ? 'Remove from comparison'
            : 'Add to comparison'
      }
      data-comparison-toggle={organization.slug}
      data-comparison-entry={!compact || undefined}
      onClick={() => toggleSavedComparison(organization)}
    >
      <ComparisonIcon selected={isSelected} />
      {!compact && 'Compare organization'}
    </button>
  );
}

export function ComparisonLink() {
  const { selected } = useComparison();
  return (
    <a
      className="button secondary-button comparison-entry"
      href={comparisonPath(selected.map(({ slug }) => slug))}
      data-comparison-entry
    >
      <ComparisonIcon />
      Compare organizations
    </a>
  );
}

export function ComparisonSelectionTray({
  selected,
  onRemove,
  onClear,
  compareHref,
}: {
  selected: readonly ComparisonSelection[];
  onRemove: (organization: ComparisonSelection) => void;
  onClear: () => void;
  compareHref?: string;
}) {
  if (!selected.length) return null;

  return (
    <section className="comparison-tray" aria-label="Comparison selection">
      <div className="comparison-tray-content">
        <p className="comparison-tray-heading">
          <strong>
            {selected.length} of {COMPARISON_LIMIT} selected
          </strong>
          <span>
            {selected.length === COMPARISON_LIMIT
              ? 'Remove one to add another.'
              : 'Select 2 or 3 organizations.'}
          </span>
        </p>
        <ul className="comparison-selection-list">
          {selected.map((organization) => (
            <li key={organization.slug}>
              <span>{organization.name}</span>
              <button
                className="comparison-remove"
                type="button"
                aria-label={`Remove ${organization.name} from comparison`}
                onClick={() => onRemove(organization)}
              >
                <svg
                  className="comparison-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="comparison-tray-actions">
        <button
          className="button secondary-button"
          type="button"
          onClick={onClear}
        >
          Clear all
        </button>
        {compareHref &&
          (selected.length < 2 ? (
            <button className="button primary-button" type="button" disabled>
              Open comparison
            </button>
          ) : (
            <a className="button primary-button" href={compareHref}>
              Open comparison
            </a>
          ))}
      </div>
    </section>
  );
}

export default function ComparisonControls() {
  const { selected, announcement } = useComparison();

  function returnFocus(slug: string) {
    const toggle = document.querySelector<HTMLElement>(
      `[data-comparison-toggle="${slug}"]`,
    );
    const entry = document.querySelector<HTMLElement>(
      '[data-comparison-entry]',
    );
    (toggle ?? entry)?.focus();
  }

  return (
    <>
      <p className="sr-only" role="status">
        {announcement}
      </p>
      {selected.length > 0 && (
        <div className="comparison-floating">
          <ComparisonSelectionTray
            selected={selected}
            onRemove={({ slug, name }) => {
              saveComparison(
                selected.filter((entry) => entry.slug !== slug),
                `${name} removed from comparison.`,
              );
              returnFocus(slug);
            }}
            onClear={() => {
              saveComparison([], 'Comparison cleared.');
              returnFocus(selected[0].slug);
            }}
            compareHref={comparisonPath(selected.map(({ slug }) => slug))}
          />
        </div>
      )}
    </>
  );
}
