import { buildExampleHash } from '../lib/sandboxShare';
import { guideFixtures } from './guideFixtures';
import { postgresqlFeatures } from './postgresqlFeatures';
import type { SandboxSample } from './sampleDatabases';
import { sqlTopics } from './sqlTopics';

// ガイドのSQLを、SQL実行環境（/playground/）で開くためのデータ。
// /playground/guides.json として書き出し、実行環境はガイドの表を初めて使うときに読み込む。

/** Tips と「よくある間違い」のSQL。リンクからは開けるが、実行環境の例文の並びには出さない。 */
const extras = (items: { title: string; code?: string }[]) => items.flatMap(({ title, code }) => (code ? [{ title, sql: code, hidden: true }] : []));

export const guideSamples: SandboxSample[] = [
  ...sqlTopics.map((topic) => {
    const sections = topic.sections.map(({ heading, code }) => ({ title: heading, sql: code }));
    return {
      slug: `sql-${topic.slug}`,
      label: topic.label,
      href: `/sql/${topic.slug}/`,
      setupSql: guideFixtures[topic.slug].setup,
      examples: [
        // 基本構文と同じSQLの節があるときは、内容の分かる節の見出しだけを残す。
        ...(sections.some(({ sql }) => sql === topic.syntax) ? [] : [{ title: '基本構文', sql: topic.syntax }]),
        ...sections,
        ...extras([...topic.notes, ...topic.mistakes]),
      ],
    };
  }),
  // 基本構文は「...」を含む見本で、そのままでは動かないため入れない。
  ...postgresqlFeatures.map((feature) => ({
    slug: `postgresql-${feature.slug}`,
    label: feature.label,
    href: `/postgresql/${feature.slug}/`,
    setupSql: feature.setup,
    examples: [
      ...feature.examples.map(({ heading, code }) => ({ title: heading, sql: code })),
      ...extras([...feature.alternatives.map(({ heading, code }) => ({ title: heading, code })), ...feature.mistakes]),
    ],
  })),
];

const sampleByHref = new Map(guideSamples.map((sample) => [sample.href, sample]));

/** ガイドに載せたSQLを、実行環境で開くリンク。 */
export function guideSandboxHref(guideHref: string, sql: string): string {
  const sample = sampleByHref.get(guideHref);
  const index = sample?.examples.findIndex((example) => example.sql === sql) ?? -1;
  if (!sample || index < 0) throw new Error(`${guideHref} のSQLが実行環境のデータにありません: ${sql}`);
  return `/playground/${buildExampleHash(sample.slug, index + 1)}`;
}
