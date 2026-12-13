import { describe, expect, it } from 'vitest';
import {
  comparisonPath,
  comparisonShareUrl,
  parseComparisonSlugs,
  toggleComparison,
} from '../../src/lib/comparison';

const known = new Set([
  'numfocus',
  'python-software-foundation',
  'apache-software-foundation',
  'cern-hsf',
]);

describe('comparison links', () => {
  it('restores up to three known slugs in their original order', () => {
    expect(
      parseComparisonSlugs(
        '?orgs=unknown,numfocus,numfocus,python-software-foundation%2Capache-software-foundation,cern-hsf&utm_source=test',
        known,
      ),
    ).toEqual([
      'numfocus',
      'python-software-foundation',
      'apache-software-foundation',
    ]);
  });

  it('resolves published profile aliases without adding duplicate organizations', () => {
    expect(
      parseComparisonSlugs(
        '?orgs=the-apache-software-foundation,apache-software-foundation&orgs=numfocus',
        known,
        { 'the-apache-software-foundation': 'apache-software-foundation' },
      ),
    ).toEqual(['apache-software-foundation', 'numfocus']);
  });

  it('ignores empty, unknown, and malformed values', () => {
    expect(parseComparisonSlugs('', known)).toEqual([]);
    expect(
      parseComparisonSlugs(
        '?orgs=,unknown,../numfocus,numfocus%26x%3D1,%ZZ,constructor',
        known,
      ),
    ).toEqual([]);
  });

  it('makes a stable, clean share URL and falls back to the bare comparison path', () => {
    expect(
      comparisonShareUrl('https://gsocorganizations.xyz/?utm_source=test', [
        'numfocus',
        'python-software-foundation',
        'numfocus',
        'bad&ref=1',
      ]),
    ).toBe(
      'https://gsocorganizations.xyz/compare/?orgs=numfocus,python-software-foundation',
    );
    expect(comparisonPath([])).toBe('/compare/');
  });
});

it('adds and removes by slug and prevents selecting a fourth organization', () => {
  const [one, two, three, four] = [...known].map((slug) => ({
    slug,
    name: slug,
  }));
  const selected = [one, two, three];
  expect(toggleComparison([one, two], three)).toEqual(selected);
  expect(toggleComparison(selected, four)).toBe(selected);
  expect(
    toggleComparison(selected, { ...two, name: 'Different label' }),
  ).toEqual([one, three]);
});
