import { describe, expect, it } from 'vitest';
import { publications, publicationTopics, searchPublications } from './research.js';

describe('PRF-04 curated research library', () => {
  it('lists unique sources with secure publication links and unique topics', () => {
    expect(new Set(publications.map((p) => p.url)).size).toBe(publications.length);
    expect(publications.every((p) => p.url.startsWith('https://') && p.relevance.length > 0)).toBe(
      true
    );
    expect(new Set(publicationTopics).size).toBe(publicationTopics.length);
  });
  it('searches multiple words regardless of case, accents and surrounding whitespace', () => {
    expect(
      searchPublications('  WUST blockchain ', 'All topics', 'relevance').map((p) => p.title)
    ).toEqual(['Do You Need a Blockchain?']);
    expect(searchPublications('USENIX 2015', 'Auditability', 'relevance')).toHaveLength(1);
  });
  it('filters by topic and returns an empty result for unmatched searches', () => {
    expect(
      searchPublications('', 'Smart contracts', 'relevance').every(
        (p) => p.topic === 'Smart contracts'
      )
    ).toBe(true);
    expect(searchPublications('no-match-123', 'All topics', 'relevance')).toEqual([]);
  });
  it('orders by publication year without changing the curated order', () => {
    const original = publications.map((p) => p.title);
    const newest = searchPublications('', 'All topics', 'newest').map((p) => p.year);
    expect(newest).toEqual([...newest].sort((a, b) => b - a));
    expect(searchPublications('', 'All topics', 'oldest').map((p) => p.year)).toEqual(
      [...newest].reverse()
    );
    expect(searchPublications('', 'All topics', 'relevance').map((p) => p.title)).toEqual(original);
  });
});
