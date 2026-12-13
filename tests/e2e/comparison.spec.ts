import { expect, test } from '@playwright/test';
import { DIRECTORY_AVAILABLE } from '../../src/lib/site-status.js';

test.skip(!DIRECTORY_AVAILABLE, 'The archive directory is unavailable.');

const pair = '/compare/?orgs=numfocus,python-software-foundation';
const three = `${pair},apache-software-foundation`;

test('selects from cards and profiles and shows a removable comparison tray', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('explorer')).toHaveAttribute(
    'data-ready',
    'true',
  );
  const cardToggle = page.getByRole('button', {
    name: 'Compare NumFOCUS',
    exact: true,
  });
  await cardToggle.focus();
  await cardToggle.press('Space');
  await expect(cardToggle).toHaveAttribute('aria-pressed', 'true');
  const tray = page.getByRole('region', { name: 'Comparison selection' });
  await expect(tray).toContainText('1 of 3 selected');
  await expect(
    tray.getByRole('button', { name: 'Open comparison' }),
  ).toBeDisabled();
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'NumFOCUS added to comparison.' }),
  ).toHaveCount(1);

  await page.goto('/org/python-software-foundation/');
  await expect(tray).toContainText('NumFOCUS');
  await page
    .getByRole('button', { name: 'Compare organization', exact: true })
    .click();
  await expect(tray).toContainText('2 of 3 selected');
  await tray.getByRole('link', { name: 'Open comparison' }).click();
  await expect(page).toHaveURL(pair);
  const table = page.getByRole('table');
  await expect(table.getByRole('columnheader')).toHaveCount(3);
  await expect(
    table.getByRole('link', { name: 'NumFOCUS', exact: true }),
  ).toHaveAttribute('href', '/org/numfocus/');
  await expect(
    table.getByRole('rowheader', { name: 'Participation years' }),
  ).toBeVisible();
  await expect(
    table.getByRole('rowheader', { name: 'Projects in 2026' }),
  ).toBeVisible();
  await expect(
    table.getByRole('link', { name: /Official website for NumFOCUS/ }),
  ).toHaveAttribute('href', 'https://numfocus.org');

  await tray
    .getByRole('button', { name: 'Remove NumFOCUS from comparison' })
    .click();
  await expect(page).toHaveURL('/compare/?orgs=python-software-foundation');
  await expect(table).toHaveCount(0);
  await expect(page.getByLabel('Choose an organization')).toBeFocused();
  await tray.getByRole('button', { name: 'Clear all' }).click();
  await expect(page).toHaveURL('/compare/');
  await expect(tray).toHaveCount(0);
});

test('validates shared URLs and restores selections on back and forward navigation', async ({
  page,
}) => {
  await page.goto(
    '/compare/?orgs=missing,numfocus,numfocus,python-software-foundation&utm_source=test',
  );
  await expect(page).toHaveURL(pair);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex,follow',
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://gsocorganizations.xyz/compare/',
  );
  const picker = page.getByLabel('Choose an organization');
  await picker.selectOption('apache-software-foundation');
  await page.getByRole('button', { name: 'Add organization' }).click();
  await expect(page).toHaveURL(three);
  await expect(picker).toBeDisabled();
  await expect(page.getByText('Remove one to add another.')).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(pair);
  await expect(page.getByRole('columnheader')).toHaveCount(3);
  await expect(picker).toBeEnabled();
  await page.goForward();
  await expect(page).toHaveURL(three);
  await expect(page.getByRole('columnheader')).toHaveCount(4);
  await expect(picker).toBeDisabled();

  await page.goto('/');
  await expect(page.getByTestId('explorer')).toHaveAttribute(
    'data-ready',
    'true',
  );
  const fourth = page.getByRole('button', {
    name: 'Compare CERN-HSF',
    exact: true,
  });
  await expect(fourth).toHaveAttribute('aria-disabled', 'true');
  await fourth.focus();
  await fourth.press('Space');
  await expect(fourth).toHaveAttribute('aria-pressed', 'false');
  await expect(
    page.getByRole('region', { name: 'Comparison selection' }),
  ).toContainText('3 of 3 selected');
});

test('normalizes an invalid selection to the empty comparison', async ({
  page,
}) => {
  await page.goto('/compare/?orgs=missing,%2Fbad&ref=test');
  await expect(page).toHaveURL('/compare/');
  await expect(
    page.getByText('Choose at least two organizations', { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
});

test('copies a short share link and offers a keyboard-accessible fallback', async ({
  page,
  baseURL,
}) => {
  await page.addInitScript(() => {
    let canCopy = true;
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText(url: string) {
          if (!canCopy) throw new Error('Clipboard unavailable');
          document.documentElement.dataset.copiedLink = url;
          canCopy = false;
        },
      },
    });
  });
  await page.goto(pair);
  const copy = page.getByRole('button', { name: 'Copy share link' });
  await copy.click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Share link copied.' }),
  ).toBeVisible();
  const shareUrl = new URL(pair, baseURL).href;
  await expect(page.locator('html')).toHaveAttribute(
    'data-copied-link',
    shareUrl,
  );
  await copy.click();
  const fallback = page.getByRole('textbox', { name: 'Share link' });
  await expect(fallback).toHaveValue(shareUrl);
  await expect(fallback).toBeFocused();
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Copy the address from the share link field.' }),
  ).toBeVisible();
});

test('keeps narrow comparisons readable, with keyboard scrolling and distinct zero counts', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(
    '/compare/?orgs=numfocus,academy-software-foundation,python-software-foundation',
  );
  const scrollRegion = page.getByRole('region', {
    name: 'Side-by-side organization comparison',
  });
  await expect(scrollRegion).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await expect(
    page.getByText('Scroll horizontally to see all columns.'),
  ).toBeVisible();
  await scrollRegion.focus();
  await scrollRegion.press('ArrowRight');
  await expect
    .poll(() => scrollRegion.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
  await expect(
    page
      .getByRole('row', { name: /^Projects in 2022/ })
      .getByRole('cell')
      .nth(1),
  ).toHaveText('0');
  await expect(
    page
      .getByRole('row', { name: /^Projects in 2026/ })
      .getByRole('cell')
      .nth(1),
  ).toHaveText('Not recorded');
});
