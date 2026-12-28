import { describe, expect, it } from 'vitest';
import { difficultyPages } from '../data/difficultyPages';
import { questions } from '../questions/catalog';
import { categoryLabels } from './categories';
import { difficulties, difficultyOf } from './difficulty';

const byId = new Map(questions.map((question) => [question.id, question]));
const inLevel = (slug: string) => questions.filter((question) => difficultyOf(question) === slug);

describe('difficultyOf', () => {
  it('splits every published question into beginner, intermediate and advanced', () => {
    expect(difficulties.map(({ slug }) => [slug, inLevel(slug).length])).toEqual([
      ['beginner', 107],
      ['intermediate', 259],
      ['advanced', 77],
    ]);
  });

  it('never makes a category harder first: levels do not go down inside a category', () => {
    const rank = { beginner: 0, intermediate: 1, advanced: 2 };
    const easier = questions.filter((question) => questions.some((other) =>
      other.category === question.category && other.level < question.level && rank[difficultyOf(other)] > rank[difficultyOf(question)]));
    expect(easier.map((question) => question.id)).toEqual([]);
  });
});

describe('difficultyPages', () => {
  it.each(difficulties)('$slug only features questions and categories that belong to it', ({ slug }) => {
    const page = difficultyPages[slug];
    const featuredIds = [page.start.id, page.featured.id, ...page.tracks.flatMap((track) => track.questions?.map(({ id }) => id) ?? [])];
    expect(featuredIds.filter((id) => !byId.has(id) || difficultyOf(byId.get(id)!) !== slug)).toEqual([]);
    const categories = page.tracks.flatMap((track) => track.categories ?? []);
    expect(categories.filter((category) => !categoryLabels[category] || !inLevel(slug).some((question) => question.category === category))).toEqual([]);
    expect(new Set(categories).size).toBe(categories.length);
  });

  it('lists every beginner category in the beginner steps', () => {
    const categories = difficultyPages.beginner.tracks.flatMap((track) => track.categories ?? []);
    expect([...categories].sort()).toEqual([...new Set(inLevel('beginner').map((question) => question.category))].sort());
  });
});
