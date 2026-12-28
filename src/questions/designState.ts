/** 作った表の列と制約を読むSQL。データベース設計の問題で、書き方の違い（列に付けた制約と、最後にまとめた制約）によらず定義を比べる。 */
export const designStateQuery = (...tables: string[]) => `SELECT c.relname AS table_name, a.attname AS column_name, format_type(a.atttypid, a.atttypmod) AS data_type, a.attnotnull AS not_null, (SELECT string_agg(pg_get_constraintdef(con.oid), ', ' ORDER BY pg_get_constraintdef(con.oid) COLLATE "C") FROM pg_constraint con WHERE con.conrelid = a.attrelid AND a.attnum = ANY (con.conkey) AND con.contype IN ('p', 'u', 'f')) AS constraints FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid WHERE a.attrelid IN (${tables.map((table) => `to_regclass('public.${table}')`).join(', ')}) AND a.attnum > 0 AND NOT a.attisdropped ORDER BY c.relname COLLATE "C", a.attnum`;

export const designColumns = ['table_name', 'column_name', 'data_type', 'not_null', 'constraints'];

/** 設問の最後に付ける、採点のしかたの説明。 */
export const designGradingNote = '採点は、作った表の列名・データ型・NOT NULL・制約を表にして比べます。';
