import { describe, expect, it } from 'vitest';
import { postgresqlFeatures } from '../data/postgresqlFeatures';
import { sqlTopics } from '../data/sqlTopics';
import { groupByPractice, guideHrefForCategory, practiceCategories, practiceGroups } from './categories';

describe('practiceGroups', () => {
  it('covers every practice category exactly once, in the practice order', () => {
    expect(practiceGroups.flatMap((group) => group.slugs)).toEqual(practiceCategories.map((category) => category.slug));
  });

  it('keeps each group contiguous so headings never repeat', () => {
    const grouped = groupByPractice(practiceCategories, (category) => category.slug);
    expect(grouped.map((entry) => entry.group.id)).toEqual(practiceGroups.map((group) => group.id));
  });
});

describe('guideHrefForCategory', () => {
  it('points every practice category at a guide that exists', () => {
    const guidePaths = new Set([
      ...sqlTopics.map((topic) => `/sql/${topic.slug}/`),
      ...postgresqlFeatures.map((feature) => `/postgresql/${feature.slug}/`),
    ]);
    const missing = practiceCategories
      .map((category) => [category.slug, guideHrefForCategory(category.slug)])
      .filter(([, href]) => !guidePaths.has(href));
    expect(missing).toEqual([]);
  });
});
