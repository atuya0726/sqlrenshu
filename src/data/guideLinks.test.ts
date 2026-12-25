import { describe, expect, it } from 'vitest';
import { questions } from '../questions/catalog';
import { postgresqlFeatures } from './postgresqlFeatures';
import { guideSectionId, sqlTopics, type GuideLink } from './sqlTopics';

// ガイドの節、Tips、FAQに置いたリンクが、実在するページの、実在する節を指しているか。
const fixedIds = ['sample-tables', 'syntax', 'tips', 'mistakes'];
const pages = new Map<string, string[]>([
  ...sqlTopics.map((topic): [string, string[]] => [`/sql/${topic.slug}/`, [...fixedIds, ...topic.sections.map(guideSectionId)]]),
  ...postgresqlFeatures.map((feature): [string, string[]] => [`/postgresql/${feature.slug}/`, []]),
  ...[...new Set(questions.map((question) => question.category))].map((category): [string, string[]] => [`/practice/${category}/`, []]),
]);

type Linked = { links?: GuideLink[] };
const collect = (...groups: Linked[][]) => groups.flat().flatMap((item) => item.links ?? []);
// chips は、ページの最後の「関連構文」に並ぶリンク。
const guides = [
  ...sqlTopics.map((topic) => ({
    path: `/sql/${topic.slug}/`,
    links: collect(topic.sections, topic.notes, topic.faqs),
    chips: [...topic.related.map((slug) => `/sql/${slug}/`), ...(topic.seeAlso ?? []).map(({ href }) => href)],
  })),
  ...postgresqlFeatures.map((feature) => ({
    path: `/postgresql/${feature.slug}/`,
    links: collect(feature.examples, feature.alternatives, feature.faqs),
    chips: feature.related.map((slug) => `/sql/${slug}/`),
  })),
];

describe('links inside the guides', () => {
  it('shows existing guides in the related list, each of them once', () => {
    for (const { path, chips } of guides) {
      expect(new Set(chips).size, path).toBe(chips.length);
      for (const href of chips) expect(pages.has(href) && href !== path, `${path} → ${href}`).toBe(true);
    }
  });

  // 一覧ページからしかリンクの無いガイドは、公開した週を過ぎると検索に出なくなった（docs/operations.md の 2026-12-25）。
  it('links to every guide from at least three other guides', () => {
    const inbound = new Map(guides.map(({ path }) => [path, new Set<string>()]));
    for (const { path, links, chips } of guides) for (const href of [...links.map((link) => link.href), ...chips]) inbound.get(href.split('#')[0])?.add(path);
    expect([...inbound].filter(([, from]) => from.size < 3).map(([path, from]) => `${path} ← ${[...from].join(' ')}`)).toEqual([]);
  });

  it('gives every section a place of its own', () => {
    for (const topic of sqlTopics) {
      const ids = pages.get(`/sql/${topic.slug}/`)!;
      expect(new Set(ids).size, topic.slug).toBe(ids.length);
      // 番号の名前は節を足すとずれるので、手で付ける名前には使わない。
      for (const { id } of topic.sections) if (id) expect(id, topic.slug).toMatch(/^(?!section-)[a-z]+(-[a-z]+)*$/);
    }
  });

  for (const { path, links } of guides) {
    if (links.length === 0) continue;
    it(`${path}: links to other pages and to sections that exist`, () => {
      for (const { label, href } of links) {
        const [page, anchor] = href.split('#');
        expect(page, label).not.toBe(path);
        expect(pages.has(page), href).toBe(true);
        if (anchor === undefined) continue;
        expect(pages.get(page), href).toContain(anchor);
        expect(anchor, `${href} は節を足すとずれる`).not.toMatch(/^section-/);
      }
      expect(new Set(links.map(({ label }) => label)).size).toBe(links.length);
    });
  }
});
