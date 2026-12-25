// 問題ページで使う、表とビューの列の一覧。画面の「テーブル」の欄と、ビルド時に作るサンプルデータの表で使う。
// information_schema にはマテリアライズドビューが出ないため、カタログから読む。
export const relationColumnsSql = `
  SELECT c.relname AS relation, c.relkind IN ('v', 'm') AS is_view, a.attname AS name, format_type(a.atttypid, a.atttypmod) AS type
  FROM pg_catalog.pg_class c
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
  JOIN pg_catalog.pg_attribute a ON a.attrelid = c.oid
  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm') AND a.attnum > 0 AND NOT a.attisdropped
  ORDER BY c.relname, a.attnum
`;
