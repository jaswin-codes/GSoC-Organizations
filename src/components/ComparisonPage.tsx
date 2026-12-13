import { useEffect, useMemo, useRef, useState } from 'react';
import {
  COMPARISON_LIMIT,
  comparisonPath,
  comparisonShareUrl,
  parseComparisonSlugs,
  toggleComparison,
} from '../lib/comparison';
import { saveComparison } from '../lib/comparison-store';
import { loadDirectory } from '../lib/directory-data';
import type { ComparisonOrganization } from '../types';
import { ComparisonSelectionTray } from './ComparisonControls';
import ComparisonTable from './ComparisonTable';

export default function ComparisonPage({
  dataUrl,
  profileAliases,
}: {
  dataUrl: string;
  profileAliases: Readonly<Record<string, string>>;
}) {
  const [directory, setDirectory] = useState<ComparisonOrganization[]>();
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<readonly ComparisonOrganization[]>(
    [],
  );
  const [candidate, setCandidate] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [copyResult, setCopyResult] = useState<{
    path: string;
    url?: string;
  }>();
  const picker = useRef<HTMLSelectElement>(null);
  const copyButton = useRef<HTMLButtonElement>(null);
  const copyField = useRef<HTMLInputElement>(null);
  const isFull = selected.length >= COMPARISON_LIMIT;
  const canCompare = selected.length >= 2;
  const slugs = selected.map(({ slug }) => slug);
  const currentCopyResult =
    copyResult?.path === comparisonPath(slugs) ? copyResult : undefined;

  const bySlug = useMemo(
    () =>
      new Map(
        directory?.map((organization) => [organization.slug, organization]),
      ),
    [directory],
  );

  useEffect(() => {
    let active = true;
    loadDirectory(dataUrl).then(
      (organizations) => {
        if (active) setDirectory(organizations);
      },
      () => {
        if (active) setLoadError(true);
      },
    );
    return () => {
      active = false;
    };
  }, [dataUrl, retry]);

  useEffect(() => {
    if (!directory) return;
    const knownSlugs = new Set(bySlug.keys());

    function restoreFromUrl(announce = false) {
      const restored = parseComparisonSlugs(
        location.search,
        knownSlugs,
        profileAliases,
      );
      const organizations = restored.map((slug) => bySlug.get(slug)!);
      const path = comparisonPath(restored);
      if (path !== location.pathname + location.search + location.hash) {
        history.replaceState(history.state, '', path);
      }
      setSelected(organizations);
      saveComparison(organizations);
      setCandidate('');
      setCopyResult(undefined);
      setAnnouncement(
        announce
          ? `Comparison selection restored. ${organizations.length} selected.`
          : '',
      );
    }

    const onBackOrForward = () => restoreFromUrl(true);
    restoreFromUrl();
    window.addEventListener('popstate', onBackOrForward);
    window.addEventListener('pageshow', onBackOrForward);
    return () => {
      window.removeEventListener('popstate', onBackOrForward);
      window.removeEventListener('pageshow', onBackOrForward);
    };
  }, [bySlug, directory, profileAliases]);

  useEffect(() => {
    if (currentCopyResult?.url) {
      copyField.current?.focus();
      copyField.current?.select();
    }
  }, [currentCopyResult]);

  const options = useMemo(
    () =>
      (directory ?? []).slice().sort((a, b) => a.name.localeCompare(b.name)),
    [directory],
  );

  function updateSelection(
    next: readonly ComparisonOrganization[],
    message: string,
  ) {
    const path = comparisonPath(next.map(({ slug }) => slug));
    if (path === location.pathname + location.search) return;
    history.pushState(null, '', path);
    setSelected(next);
    saveComparison(next);
    setCandidate('');
    setCopyResult(undefined);
    setAnnouncement(message);
  }

  async function copyShareLink() {
    const path = comparisonPath(slugs);
    const url = comparisonShareUrl(location.origin, slugs);
    try {
      await navigator.clipboard.writeText(url);
      setCopyResult({ path });
    } catch {
      setCopyResult({ path, url });
    }
  }

  if (loadError) {
    return (
      <div className="detail-card comparison-panel">
        <p role="alert">Couldn’t load organizations.</p>
        <button
          className="button secondary-button"
          type="button"
          onClick={() => {
            setLoadError(false);
            setRetry(retry + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  if (!directory)
    return (
      <p className="comparison-loading" role="status">
        Loading organizations…
      </p>
    );

  return (
    <>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="detail-card comparison-panel">
        <div className="comparison-picker">
          <label htmlFor="comparison-organization">
            Choose an organization
          </label>
          <div className="comparison-picker-controls">
            <select
              id="comparison-organization"
              ref={picker}
              value={candidate}
              disabled={isFull}
              onChange={(event) => setCandidate(event.currentTarget.value)}
            >
              <option value="">Select an organization</option>
              {options
                .filter(({ slug }) => !slugs.includes(slug))
                .map(({ slug, name }) => (
                  <option key={slug} value={slug}>
                    {name}
                  </option>
                ))}
            </select>
            <button
              className="button secondary-button"
              type="button"
              disabled={!candidate || isFull}
              onClick={() => {
                const organization = bySlug.get(candidate);
                if (!organization || slugs.includes(candidate)) return;
                const next = toggleComparison(selected, organization);
                updateSelection(
                  next,
                  `${organization.name} added to comparison.`,
                );
                if (next.length === COMPARISON_LIMIT) {
                  requestAnimationFrame(() => {
                    copyButton.current?.focus();
                  });
                } else {
                  picker.current?.focus();
                }
              }}
            >
              Add organization
            </button>
          </div>
        </div>
        <ComparisonSelectionTray
          selected={selected}
          onRemove={({ slug, name }) => {
            updateSelection(
              selected.filter((entry) => entry.slug !== slug),
              `${name} removed from comparison.`,
            );
            requestAnimationFrame(() => picker.current?.focus());
          }}
          onClear={() => {
            updateSelection([], 'Comparison cleared.');
            requestAnimationFrame(() => picker.current?.focus());
          }}
        />
        {!canCompare && (
          <p className="comparison-hint">
            {selected.length
              ? 'Add one more organization to see the comparison.'
              : 'Choose at least two organizations or add them from the directory.'}
          </p>
        )}
      </div>
      {canCompare && (
        <section
          className="comparison-results"
          aria-labelledby="comparison-results-heading"
        >
          <div className="comparison-results-heading">
            <h2 id="comparison-results-heading">Side-by-side comparison</h2>
            <button
              className="button secondary-button"
              type="button"
              ref={copyButton}
              onClick={copyShareLink}
            >
              Copy share link
            </button>
          </div>
          <p className="comparison-copy-status" role="status">
            {currentCopyResult &&
              (currentCopyResult.url
                ? 'Copy the address from the share link field.'
                : 'Share link copied.')}
          </p>
          {currentCopyResult?.url && (
            <div className="comparison-copy-field">
              <label htmlFor="comparison-share-link">Share link</label>
              <input
                id="comparison-share-link"
                ref={copyField}
                type="url"
                readOnly
                value={currentCopyResult.url}
              />
            </div>
          )}
          <p className="comparison-scroll-hint">
            Scroll horizontally to see all columns.
          </p>
          <ComparisonTable organizations={selected} />
        </section>
      )}
    </>
  );
}
