import { questions } from '@/questions/catalog';
import { sqlTopics } from '@/data/sqlTopics';
import { postgresqlFeatures } from '@/data/postgresqlFeatures';
import { practiceSitesHref } from '@/data/practiceSites';
import { difficulties, difficultyHref } from '@/lib/difficulty';
import { knockHref } from '@/lib/knock';

export const prerender = true;

// lastmod は内容を実際に変えた日だけを書く。ビルド日を入れると、検索エンジンに信用されなくなる。
// 2026-11-13 に全ページを新版へ入れ替えたので、これを既定にする。
// それ以降に内容を変えたページは、パスと日付を updatedPaths へ足す。リンクを足しただけのページは linkedPaths へ足す。
const DEFAULT_LASTMOD = '2026-11-13';
// 11/26 に静的な表を追加した問題の範囲を固定し、将来追加するページに過去の日付を付けない。
const practiceAtRevision: [number, string[]][] = [
  [6, ['date-filter', 'date-trunc', 'delete', 'exists', 'insert', 'intersect-except', 'like', 'order-by', 'select', 'string-functions', 'union', 'update', 'with']],
  [7, ['cast', 'cross-join', 'delete-using', 'full-outer-join', 'insert-select', 'limit-offset', 'nullif', 'update-from']],
  [8, ['any-all', 'correlated-subquery', 'create-table', 'date-arithmetic', 'distinct', 'generate-series', 'having', 'is-distinct-from', 'join', 'jsonb', 'lag-lead', 'merge', 'not-in', 'ntile', 'percentile-cont', 'regexp', 'rollup', 'self-join', 'string-agg', 'subquery', 'where', 'window-frame', 'with-recursive']],
  [9, ['array', 'case']],
  [10, ['alter-table', 'coalesce']],
  [11, ['window-functions']],
  [12, ['group-by']],
];
const revisedOnNov26 = [
  '/', '/about/', '/sql/', '/practice/', '/practice/alter-table/',
  ...practiceAtRevision.flatMap(([count, categories]) => categories.flatMap((category) =>
    Array.from({ length: count }, (_, i) => `/practice/${category}/${category}-${String(i + 1).padStart(2, '0')}/`))),
  ...[
    'alter-table', 'any-all', 'array', 'case', 'cast', 'coalesce', 'correlated-subquery', 'create-table',
    'cross-join', 'date-arithmetic', 'date-filter', 'date-trunc', 'delete', 'delete-using', 'distinct', 'exists',
    'full-outer-join', 'generate-series', 'group-by', 'having', 'inner-join', 'insert', 'insert-select', 'intersect-except',
    'is-distinct-from', 'jsonb', 'lag-lead', 'left-join', 'like', 'limit-offset', 'merge', 'not-in',
    'ntile', 'nullif', 'order-by', 'percentile-cont', 'regexp', 'rollup', 'select', 'self-join',
    'string-agg', 'string-functions', 'subquery', 'union', 'update', 'update-from', 'where', 'window-frame',
    'window-functions', 'with', 'with-recursive',
  ].map((slug) => `/sql/${slug}/`),
  ...['distinct-on', 'filter', 'lateral', 'on-conflict', 'returning'].map((slug) => `/postgresql/${slug}/`),
];
const updatedPaths: Record<string, string> = {
  '/privacy/': '2026-12-03',
  '/practice/create-table/': '2026-11-21',
  '/practice/distinct/': '2026-11-21',
  ...Object.fromEntries(revisedOnNov26.map((path) => [path, '2026-11-26'])),
  '/practice/like/': '2026-12-02',
  '/practice/like/like-06/': '2026-12-02',
  ...Object.fromEntries([
    '/', '/sql/', '/practice/',
    '/sql/exists/', '/sql/insert/', '/sql/create-index/',
    '/sql/create-table/', '/sql/alter-table/', '/postgresql/lateral/',
    '/practice/full-outer-join/', '/practice/full-outer-join/full-outer-join-07/',
    '/practice/alter-table/', '/practice/alter-table/alter-table-10/',
    '/practice/lateral/', '/practice/create-index/',
    ...Array.from({ length: 6 }, (_, index) => `/practice/lateral/lateral-${String(index + 1).padStart(2, '0')}/`),
    ...Array.from({ length: 8 }, (_, index) => `/practice/create-index/create-index-${String(index + 1).padStart(2, '0')}/`),
  ].map((path) => [path, '2026-12-03'])),  ...Object.fromEntries([
    '/', '/sql/', '/practice/',
    '/sql/explain/', '/practice/explain/',
    '/sql/create-index/', '/sql/union/', '/sql/exists/',
    ...Array.from({ length: 8 }, (_, index) => `/practice/explain/explain-${String(index + 1).padStart(2, '0')}/`),
  ].map((path) => [path, '2026-12-10'])),
  '/sql/inner-join/': '2026-12-17',
  '/sql/update/': '2026-12-24',
  '/sql/is-distinct-from/': '2026-12-31',
  ...Object.fromEntries(['/', '/practice/', knockHref, practiceSitesHref, '/playground/', '/sql/', '/sql/distinct/', '/sql/full-outer-join/', '/sql/jsonb/', '/postgresql/returning/', '/about/', '/privacy/', '/practice/update/update-03/'].map((path) => [path, '2026-12-25'])),
  ...Object.fromEntries(difficulties.map(({ slug }) => [difficultyHref(slug), '2026-12-25'])),
  ...Object.fromEntries(['null', 'create-view'].flatMap((slug) => [`/sql/${slug}/`, `/practice/${slug}/`, ...Array.from({ length: 8 }, (_, index) => `/practice/${slug}/${slug}-0${index + 1}/`)]).map((path) => [path, '2026-12-25'])),
  // 12/28 に、9カテゴリへ初級の問題を26問足した（src/questions/beginnerExtras.ts）。
  ...Object.fromEntries([
    '/', '/practice/', '/practice/beginner/',
    ...Object.entries({ select: [7, 8, 9], 'order-by': [7, 8, 9], where: [9, 10, 11, 12, 13, 14], like: [7, 8], 'group-by': [13, 14, 15], join: [9, 10, 11], insert: [7, 8], update: [7, 8], delete: [7, 8] })
      .flatMap(([category, numbers]) => [`/practice/${category}/`, ...numbers.map((number) => `/practice/${category}/${category}-${String(number).padStart(2, '0')}/`)]),
  ].map((path) => [path, '2026-12-28'])),
  ...Object.fromEntries(['/sql/', ...['count', 'between', 'round', 'execution-order', 'transaction'].map((slug) => `/sql/${slug}/`)].map((path) => [path, '2026-12-28'])),
  // 12/28 に、データベース設計のガイド3本と演習を足した。
  ...Object.fromEntries(['/', '/practice/', '/practice/intermediate/', '/practice/advanced/',
    ...['primary-key-foreign-key', 'normalization', 'er-diagram'].flatMap((slug) => [`/sql/${slug}/`, `/practice/${slug}/`, ...questions.filter((question) => question.category === slug).map((question) => `/practice/${slug}/${question.id}/`)]),
  ].map((path) => [path, '2026-12-28'])),
};

/** 内容を最後に変えた日。画面の「最終更新日」と構造化データにも使う。 */
export function lastModified(path: string) {
  return updatedPaths[path] ?? DEFAULT_LASTMOD;
}

// 本文は変えず、ほかのページへのリンクを足した日。Google の sitemap の説明では、リンクの変更も lastmod に反映する更新に入る。
// 読む人にとっての更新ではないので、画面の「最終更新日」には使わない。
const linkedPaths: Record<string, string> = Object.fromEntries([
  'alter-table', 'any-all', 'array', 'case', 'cast', 'coalesce', 'correlated-subquery', 'create-index', 'create-table', 'cross-join',
  'date-arithmetic', 'date-filter', 'date-trunc', 'delete', 'exists', 'explain', 'generate-series', 'group-by', 'having', 'inner-join', 'insert',
  'insert-select', 'intersect-except', 'is-distinct-from', 'lag-lead', 'left-join', 'like', 'limit-offset', 'merge', 'not-in', 'ntile',
  'nullif', 'order-by', 'select', 'self-join', 'string-agg', 'string-functions', 'subquery', 'union', 'update', 'update-from', 'where',
  'window-functions', 'with',
].map((slug) => `/sql/${slug}/`).concat(
  ['distinct-on', 'filter', 'lateral', 'on-conflict'].map((slug) => `/postgresql/${slug}/`),
  // 12/25 に、全問題ページの見出しを変え、難易度別ページへのリンクを足した。
  questions.map((question) => `/practice/${question.category}/${question.id}/`),
).map((path) => [path, '2026-12-25'])
  // 12/28 に、新しいガイドへのリンクを足した。
  .concat(['select', 'where', 'order-by', 'group-by', 'having', 'date-filter', 'like', 'insert', 'update', 'delete', 'create-table', 'cast', 'nullif', 'null', 'distinct', 'alter-table', 'create-index', 'inner-join', 'insert-select', 'self-join'].map((slug) => [`/sql/${slug}/`, '2026-12-28']))
  // 12/31 に、IS DISTINCT FROM の新しい節へのリンクを足した。
  .concat(['/sql/update/', '/postgresql/on-conflict/'].map((path) => [path, '2026-12-31'])));

function sitemapLastModified(path: string) {
  const [content, links] = [lastModified(path), linkedPaths[path] ?? ''];
  return links > content ? links : content;
}

export function GET({ site }: { site?: URL }) {
  const origin = site ?? new URL('https://sqlrenshu.com');
  const paths = [
    '/', '/practice/', '/playground/', '/postgresql/', '/sql/', '/about/', '/privacy/', '/contact/',
    ...sqlTopics.map((topic) => `/sql/${topic.slug}/`),
    knockHref,
    practiceSitesHref,
    ...difficulties.map(({ slug }) => difficultyHref(slug)),
    ...new Set(questions.map((question) => `/practice/${question.category}/`)),
    ...questions.map((question) => `/practice/${question.category}/${question.id}/`),
    ...postgresqlFeatures.map((feature) => `/postgresql/${feature.slug}/`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((path) => `  <url><loc>${new URL(path, origin)}</loc><lastmod>${sitemapLastModified(path)}</lastmod></url>`).join('\n')}\n</urlset>`;
  return new Response(body, { headers:{ 'Content-Type':'application/xml; charset=utf-8' } });
}
