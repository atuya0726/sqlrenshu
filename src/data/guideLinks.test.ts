import { describe, expect, it } from 'vitest';
import { questions } from '../questions/catalog';
import { postgresqlFeatures } from './postgresqlFeatures';
import { guideSectionId, sqlTopics } from './sqlTopics';

// ガイドの節に置いたリンクが、実在するページの、実在する節を指しているか。
const fixedIds = ['sample-tables', 'syntax', 'tips', 'mistakes'];
const pages = new Map<string, string[]>([
  ...sqlTopics.map((topic): [string, string[]] => [`/sql/${topic.slug}/`, [...fixedIds, ...topic.sections.map(guideSectionId)]]),
  ...postgresqlFeatures.map((feature): [string, string[]] => [`/postgresql/${feature.slug}/`, []]),
  ...[...new Set(questions.map((question) => question.category))].map((category): [string, string[]] => [`/practice/${category}/`, []]),
]);

describe('links inside the guides', () => {
  it('gives every section a place of its own', () => {
    for (const topic of sqlTopics) {
      const ids = pages.get(`/sql/${topic.slug}/`)!;
      expect(new Set(ids).size, topic.slug).toBe(ids.length);
      // 番号の名前は節を足すとずれるので、手で付ける名前には使わない。
      for (const { id } of topic.sections) if (id) expect(id, topic.slug).toMatch(/^(?!section-)[a-z]+(-[a-z]+)*$/);
    }
  });

  for (const topic of sqlTopics) {
    const links = topic.sections.flatMap((section) => section.links ?? []);
    if (links.length === 0) continue;
    it(`${topic.slug}: links to other pages and to sections that exist`, () => {
      for (const { label, href } of links) {
        const [page, anchor] = href.split('#');
        expect(page, label).not.toBe(`/sql/${topic.slug}/`);
        expect(pages.has(page), href).toBe(true);
        if (anchor === undefined) continue;
        expect(pages.get(page), href).toContain(anchor);
        expect(anchor, `${href} は節を足すとずれる`).not.toMatch(/^section-/);
      }
      expect(new Set(links.map(({ label }) => label)).size).toBe(links.length);
    });
  }
});
