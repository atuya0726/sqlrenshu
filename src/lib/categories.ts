// 演習カテゴリの表示名と導線。title・パンくず・構造化データで同じ表記を使う。
export const categoryLabels: Record<string, string> = {
  select: 'SELECT',
  'order-by': 'ORDER BY',
  where: 'WHERE',
  between: 'BETWEEN',
  count: 'COUNT',
  'group-by': 'GROUP BY',
  having: 'HAVING',
  'execution-order': 'SQLの実行順序',
  case: 'CASE',
  'null': 'NULLの判定・比較',
  coalesce: 'NULL・COALESCE',
  join: 'JOIN',
  'intersect-except': 'INTERSECT・EXCEPT',
  like: 'LIKE（あいまい検索）',
  insert: 'INSERT',
  update: 'UPDATE',
  delete: 'DELETE',
  transaction: 'トランザクション',
  exists: 'EXISTS・NOT EXISTS',
  'string-functions': '文字列の連結・切り出し',
  round: 'ROUND・TRUNC（四捨五入・切り捨て）',
  'date-trunc': '月別集計・DATE_TRUNC',
  'date-filter': '日付で絞り込む',
  union: 'UNION・UNION ALL',
  with: 'WITH（CTE）',
  subquery: 'サブクエリ',
  'window-functions': 'ウィンドウ関数',
  'self-join': '自己結合',
  'cross-join': 'CROSS JOIN',
  'full-outer-join': 'FULL OUTER JOIN',
  'not-in': 'NOT INとNULL',
  'any-all': 'ANY・ALL',
  'correlated-subquery': '相関サブクエリ',
  'limit-offset': 'LIMIT・OFFSET',
  'cast': 'CAST・型変換',
  'nullif': 'NULLIF',
  'is-distinct-from': 'IS DISTINCT FROM',
  'with-recursive': 'WITH RECURSIVE（再帰CTE）',
  'rollup': 'ROLLUP・CUBE・GROUPING SETS',
  'string-agg': 'STRING_AGG・ARRAY_AGG',
  'percentile-cont': '中央値・PERCENTILE_CONT',
  'lag-lead': 'LAG・LEAD',
  'window-frame': 'ウィンドウフレーム（ROWS BETWEEN）',
  'ntile': 'NTILE・PERCENT_RANK',
  'date-arithmetic': '日付の計算・INTERVAL',
  'generate-series': 'generate_series',
  'regexp': '正規表現',
  'array': '配列・unnest',
  'jsonb': 'JSONB',
  'insert-select': 'INSERT … SELECT',
  'update-from': 'UPDATE … FROM',
  'delete-using': 'DELETE … USING',
  'merge': 'MERGE',
  'create-table': 'CREATE TABLE',
  'distinct': 'DISTINCT',
  'alter-table': 'ALTER TABLE',
  'create-view': 'CREATE VIEW（ビュー）',
  lateral: 'LATERAL',
  'create-index': 'CREATE INDEX',
  explain: 'EXPLAIN（実行計画）',
  'primary-key-foreign-key': '主キー・外部キー',
  normalization: '正規化',
  'er-diagram': 'ER図',
};

// 演習一覧の並び順（教える順）と一行説明。学習パス・「続きから」・次のカテゴリ導線の基準になる。
const practiceOrder: [slug: string, description: string][] = [
  ['select', '必要な列を正しく取り出す'],
  ['order-by', '結果を意図した順序に並べる'],
  ['where', '行を条件で絞り込む'],
  ['between', '範囲を指定して行を絞り込む'],
  ['like', '%と_でパターンに合う文字列を探す'],
  ['count', '行の数を、条件やグループごとに数える'],
  ['group-by', '集約単位を設計する'],
  ['having', '集約後の結果を絞る'],
  ['execution-order', 'SELECT文が処理される順番を知る'],
  ['case', '条件によって返す値を変える'],
  ['null', 'NULLを正しく判定し、比較や集計で行を落とさない'],
  ['coalesce', '未入力の判定と値の補完'],
  ['join', '複数テーブルを結ぶ'],
  ['subquery', '問い合わせを段階に分ける'],
  ['with', '検索を段階に分けて組み立てる'],
  ['union', '複数の検索結果を縦につなぐ'],
  ['date-filter', '日付・日時の期間を正しく指定する'],
  ['date-trunc', '日時を月にそろえて件数と売上を集計する'],
  ['string-functions', '名前やコードをつなぎ、切り出し、整える'],
  ['round', '数値を四捨五入・切り捨て・切り上げする'],
  ['exists', '対応する行の存在と不在を判定する'],
  ['intersect-except', '共通行と差分を重複件数も含めて比較する'],
  ['window-functions', '順位・前後差・累計を計算'],
  ['insert', '表に新しい行を追加する'],
  ['update', '条件に合う行の値を書き換える'],
  ['delete', '条件に合う行を削除する'],
  ['transaction', '複数の更新をまとめて確定・取り消しする'],
  ['self-join', '同じ表どうしを結び、上司と部下などの関係を取り出す'],
  ['cross-join', 'すべての組み合わせを作る'],
  ['full-outer-join', '両方の表の未一致行を残して結ぶ'],
  ['lateral', '左の表の行ごとにサブクエリを実行して結ぶ'],
  ['not-in', 'NULLで結果が0件になる罠を避ける'],
  ['any-all', 'サブクエリの複数の値とまとめて比較する'],
  ['correlated-subquery', '外側の行ごとに内側の問い合わせを評価する'],
  ['distinct', '重複を除き、値の種類を数える'],
  ['limit-offset', '上位N件とページングを正しく書く'],
  ['cast', '文字列・数値・日付の型を変換する'],
  ['nullif', '特定の値をNULLに変え、ゼロ除算を避ける'],
  ['is-distinct-from', 'NULLを含む値どうしを安全に比較する'],
  ['with-recursive', '階層や連番を再帰でたどる'],
  ['rollup', '小計と総計を1回の集計で出す'],
  ['string-agg', '複数行の値を1行にまとめる'],
  ['percentile-cont', '中央値やパーセンタイルを求める'],
  ['lag-lead', '前後の行と比べて前月比や差分を出す'],
  ['window-frame', '移動平均や直近N件の合計を計算する'],
  ['ntile', '行を等分に分け、相対順位を求める'],
  ['date-arithmetic', '日数の加減算、期間、年齢を計算する'],
  ['generate-series', '連番や日付の並びを作り、歯抜けを埋める'],
  ['regexp', 'パターンで検索・置換・抽出する'],
  ['array', '配列の検索と行への展開'],
  ['jsonb', 'JSONから値を取り出し、条件で絞る'],
  ['insert-select', '検索結果をそのまま別の表へ追加する'],
  ['update-from', '別の表の値を使って更新する'],
  ['delete-using', '別の表の条件で削除する'],
  ['merge', 'あれば更新、なければ追加を1文で書く'],
  ['create-table', '列・データ型・制約を決めて表を作る'],
  ['alter-table', '列の追加・削除・型変更で表の定義を変える'],
  ['create-view', 'SELECT文に名前を付けて保存し、表のように使う'],
  ['create-index', 'インデックスを作り、定義と検索方法を確認する'],
  ['explain', '実行計画を表示して、スキャンと結合の方式を読む'],
  ['primary-key-foreign-key', '行を特定する列と、表どうしをつなぐ列を決める'],
  ['normalization', '重複のない形に表を分ける'],
  ['er-diagram', '表の関係を図に表し、外部キーのある表にする'],
];

// src/data/topics/ と src/questions/topics/ に1構文1ファイルで置くガイド・演習の掲載順。
// ファイル名はslugと同じにする（例: self-join.ts）。ここに無いslugのファイルは末尾に並ぶ。
export const extraTopicSlugs: string[] = [
  'between',
  'count',
  'execution-order',
  'null',
  'round',
  'transaction',
  'self-join',
  'cross-join',
  'full-outer-join',
  'lateral',
  'not-in',
  'any-all',
  'correlated-subquery',
  'distinct',
  'limit-offset',
  'cast',
  'nullif',
  'is-distinct-from',
  'with-recursive',
  'rollup',
  'string-agg',
  'percentile-cont',
  'lag-lead',
  'window-frame',
  'ntile',
  'date-arithmetic',
  'generate-series',
  'regexp',
  'array',
  'jsonb',
  'insert-select',
  'update-from',
  'delete-using',
  'merge',
  'create-table',
  'alter-table',
  'create-view',
  'create-index',
  'explain',
  'primary-key-foreign-key',
  'normalization',
  'er-diagram',
];

// 実行後の表の状態で採点・検証する（更新系の）追加構文。
export const extraDmlSlugs: string[] = ['insert-select', 'update-from', 'delete-using', 'merge', 'create-table', 'alter-table', 'create-view', 'create-index', 'explain', 'primary-key-foreign-key', 'normalization', 'er-diagram'];

// 問題がまだ無いカテゴリも含む全候補。画面では learningPath.ts の activePracticeCategories を使う。
export const practiceCategories = practiceOrder.map(([slug, description]) => ({
  slug,
  label: categoryLabels[slug] ?? slug,
  description,
}));

// 一覧ページの見出し。practiceOrder の並びを変えずに、連続する範囲へ見出しを付けるだけ（学習パスの順序は変わらない）。
// slugs は practiceOrder と同じ順で、全カテゴリをちょうど1回ずつ含める（categories.test.ts が検査する）。
export type PracticeGroup = { id: string; stage: '入門' | '応用'; title: string; slugs: string[] };
export const practiceGroups: PracticeGroup[] = [
  { id: 'basics', stage: '入門', title: '基本の検索', slugs: ['select', 'order-by', 'where', 'between', 'like'] },
  { id: 'aggregate', stage: '入門', title: '集計と条件分岐', slugs: ['count', 'group-by', 'having', 'execution-order', 'case', 'null', 'coalesce'] },
  { id: 'multi-table', stage: '入門', title: '複数の表と段階的な検索', slugs: ['join', 'subquery', 'with', 'union'] },
  { id: 'date-string', stage: '入門', title: '日付・文字列・数値', slugs: ['date-filter', 'date-trunc', 'string-functions', 'round'] },
  { id: 'beyond', stage: '入門', title: '存在判定・集合演算・ウィンドウ関数', slugs: ['exists', 'intersect-except', 'window-functions'] },
  { id: 'dml', stage: '入門', title: 'データの更新', slugs: ['insert', 'update', 'delete', 'transaction'] },
  { id: 'join-advanced', stage: '応用', title: '結合の応用', slugs: ['self-join', 'cross-join', 'full-outer-join', 'lateral'] },
  { id: 'subquery-advanced', stage: '応用', title: 'サブクエリの応用', slugs: ['not-in', 'any-all', 'correlated-subquery'] },
  { id: 'values', stage: '応用', title: '重複・件数・型・NULLの扱い', slugs: ['distinct', 'limit-offset', 'cast', 'nullif', 'is-distinct-from'] },
  { id: 'aggregate-advanced', stage: '応用', title: '再帰と高度な集計', slugs: ['with-recursive', 'rollup', 'string-agg', 'percentile-cont'] },
  { id: 'window-advanced', stage: '応用', title: 'ウィンドウ関数の応用', slugs: ['lag-lead', 'window-frame', 'ntile'] },
  { id: 'series-regexp', stage: '応用', title: '日付計算・連番・正規表現', slugs: ['date-arithmetic', 'generate-series', 'regexp'] },
  { id: 'array-json', stage: '応用', title: '配列とJSON', slugs: ['array', 'jsonb'] },
  { id: 'dml-advanced', stage: '応用', title: '更新の応用', slugs: ['insert-select', 'update-from', 'delete-using', 'merge'] },
  { id: 'ddl', stage: '応用', title: 'テーブルの作成・変更、ビュー、インデックス、実行計画', slugs: ['create-table', 'alter-table', 'create-view', 'create-index', 'explain'] },
  { id: 'design', stage: '応用', title: 'データベース設計', slugs: ['primary-key-foreign-key', 'normalization', 'er-diagram'] },
];

const groupBySlug = new Map(practiceGroups.flatMap((group) => group.slugs.map((slug) => [slug, group] as const)));

/**
 * 並び順を保ったまま、項目を見出しごとにまとめる。getCategory は演習カテゴリのslugを返す
 * （ガイドの inner-join / left-join は 'join'）。該当する項目が無い見出しは返さない。
 */
export function groupByPractice<T>(items: T[], getCategory: (item: T) => string): { group: PracticeGroup; items: T[] }[] {
  const result: { group: PracticeGroup; items: T[] }[] = [];
  const other: PracticeGroup = { id: 'other', stage: '応用', title: 'その他', slugs: [] };
  for (const item of items) {
    const group = groupBySlug.get(getCategory(item)) ?? other;
    const last = result[result.length - 1];
    if (last?.group === group) last.items.push(item);
    else result.push({ group, items: [item] });
  }
  return result;
}

/** ガイドのslugから演習カテゴリのslugへ。 */
export function categoryForGuide(slug: string): string {
  return slug === 'inner-join' || slug === 'left-join' ? 'join' : slug;
}

export function guideHrefForCategory(category: string): string {
  if (category === 'lateral') return '/postgresql/lateral/';
  return `/sql/${category === 'join' ? 'inner-join' : category}/`;
}
