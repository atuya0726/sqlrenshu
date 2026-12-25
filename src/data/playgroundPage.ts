import { TIME_LIMIT_SECONDS } from '../lib/sandboxLimits';
import type { Faq } from '../lib/jsonLd';

// SQL実行環境（/playground/）の説明文。sql を持つ項目は、sampleDatabases.test.ts がサンプルデータ「ネットショップ」で実際に実行して確かめる。

export const postgresVersion = '17.5';

export const steps: { title: string; body: string }[] = [
  { title: 'データを選ぶ', body: 'ネットショップ、社員と部署、学校の成績の3組と、SQLガイドで使っている表から選びます。自分の表を作るときは「空のデータベース」にします。' },
  { title: 'SQLを書いて「実行」を押す', body: '; で区切れば、何文でもまとめて実行できます。一部を選択すると、その部分だけを実行します。' },
  { title: '結果を確かめる', body: '結果は文ごとに並びます。よくあるエラーには、PostgreSQLの英語の文の下に、原因と直し方を日本語で添えます。' },
  { title: '続けて試す', body: '作った表と変えたデータは残るので、続きのSQLをそのまま書けます。「表を最初に戻す」を押すと、選んだデータの最初の状態に戻ります。' },
  { title: 'リンクで共有する', body: '「共有」を押すと、選んだデータとSQLの入ったリンクができます。質問するときや、手順を人に見せるときに使えます。' },
];

/** できること。sql は、それが動くことを確かめる例。 */
export const supported: { text: string; sql: string }[] = [
  { text: 'SELECT、JOIN、集計、サブクエリ、WITH、ウィンドウ関数による検索', sql: 'WITH t AS (SELECT status, COUNT(*) AS n FROM orders GROUP BY status) SELECT *, RANK() OVER (ORDER BY n DESC) FROM t;' },
  { text: 'INSERT、UPDATE、DELETE、MERGE によるデータの変更', sql: "MERGE INTO products p USING (VALUES (1, 210), (10, 500)) AS n(id, price) ON p.id = n.id WHEN MATCHED THEN UPDATE SET price = n.price WHEN NOT MATCHED THEN INSERT VALUES (n.id, '新商品', '文具', n.price);" },
  { text: 'BEGIN、COMMIT、ROLLBACK によるトランザクション', sql: 'BEGIN; DELETE FROM order_items; ROLLBACK; BEGIN; UPDATE products SET price = price + 1; COMMIT;' },
  { text: '表、ビュー、インデックスの作成と変更', sql: 'CREATE TABLE notes (id INTEGER); ALTER TABLE notes ADD COLUMN body TEXT; CREATE INDEX notes_body ON notes (body); CREATE VIEW paid AS SELECT * FROM orders WHERE status = $$paid$$;' },
  { text: 'EXPLAIN と EXPLAIN ANALYZE による実行計画の確認', sql: 'EXPLAIN SELECT * FROM orders; EXPLAIN ANALYZE SELECT * FROM orders;' },
  { text: 'JSONB、配列、正規表現などのPostgreSQLの機能', sql: "SELECT '{\"a\": 1}'::jsonb -> 'a', ARRAY[1, 2], 'abc' ~ '^a';" },
  { text: 'CREATE FUNCTION（PL/pgSQL）による関数とトリガー', sql: 'CREATE FUNCTION stop_delete() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NULL; END $$; CREATE TRIGGER keep BEFORE DELETE ON orders FOR EACH ROW EXECUTE FUNCTION stop_delete(); DELETE FROM orders;' },
];

/** できないこと。sql は、それがエラーになることを確かめる例。 */
export const unsupported: { text: string; sql?: string }[] = [
  { text: '作った表とデータを、ページを閉じた後まで残すこと（書いたSQLの文は、使っているブラウザに残ります）' },
  { text: 'ロック待ちのように、2つ以上の接続が必要な動きを確かめること' },
  { text: '\\d などの psql のコマンド（表と列は「テーブル」の欄で見られます）', sql: '\\d products' },
  { text: 'CREATE EXTENSION による拡張機能の追加', sql: 'CREATE EXTENSION pgcrypto;' },
  { text: `${TIME_LIMIT_SECONDS}秒を超える処理（自動で止まり、表は最初の状態に戻ります）` },
  { text: 'MySQL、SQL Server、Oracleだけで使える書き方', sql: 'SHOW TABLES;' },
];

/** ほかのデータベースの書き方と、PostgreSQLでの書き方。others の sql はエラーに、here の sql は成功になることを確かめる。guide は詳しく説明しているガイド。 */
export const rewrites: { purpose: string; guide?: string; others: { code: string; database: string; sql: string }[]; here: { code: string; sql: string } }[] = [
  {
    purpose: '先頭の5件を取り出す',
    guide: 'limit-offset',
    others: [{ code: 'SELECT TOP (5) ...', database: 'SQL Server', sql: 'SELECT TOP (5) * FROM products;' }],
    here: { code: 'SELECT ... LIMIT 5', sql: 'SELECT * FROM products LIMIT 5;' },
  },
  {
    purpose: '5件飛ばして、次の3件を取り出す',
    guide: 'limit-offset',
    others: [{ code: 'LIMIT 5, 3', database: 'MySQL', sql: 'SELECT * FROM products ORDER BY id LIMIT 5, 3;' }],
    here: { code: 'LIMIT 3 OFFSET 5', sql: 'SELECT * FROM products ORDER BY id LIMIT 3 OFFSET 5;' },
  },
  {
    purpose: 'NULLを別の値に置き換える',
    guide: 'coalesce',
    others: [
      { code: "IFNULL(a, '不明')", database: 'MySQL', sql: "SELECT IFNULL(prefecture, '不明') FROM customers;" },
      { code: "ISNULL(a, '不明')", database: 'SQL Server', sql: "SELECT ISNULL(prefecture, '不明') FROM customers;" },
      { code: "NVL(a, '不明')", database: 'Oracle', sql: "SELECT NVL(prefecture, '不明') FROM customers;" },
    ],
    here: { code: "COALESCE(a, '不明')", sql: "SELECT COALESCE(prefecture, '不明') FROM customers;" },
  },
  {
    purpose: '複数の行の値を、1つの文字列につなぐ',
    guide: 'string-agg',
    others: [{ code: 'GROUP_CONCAT(a)', database: 'MySQL', sql: 'SELECT GROUP_CONCAT(name) FROM products;' }],
    here: { code: "STRING_AGG(a, ',')", sql: "SELECT STRING_AGG(name, ',') FROM products;" },
  },
  {
    purpose: '番号を自動で付ける列を作る',
    guide: 'create-table',
    others: [{ code: 'id INT AUTO_INCREMENT', database: 'MySQL', sql: 'CREATE TABLE a (id INT AUTO_INCREMENT PRIMARY KEY);' }],
    here: { code: 'id INTEGER GENERATED ALWAYS AS IDENTITY', sql: 'CREATE TABLE a (id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY);' },
  },
  {
    purpose: '日付を「2026-04」の形の文字にする',
    others: [{ code: "DATE_FORMAT(d, '%Y-%m')", database: 'MySQL', sql: "SELECT DATE_FORMAT(ordered_on, '%Y-%m') FROM orders;" }],
    here: { code: "TO_CHAR(d, 'YYYY-MM')", sql: "SELECT TO_CHAR(ordered_on, 'YYYY-MM') FROM orders;" },
  },
  {
    purpose: '列や表の名前を記号で囲む',
    others: [
      { code: '`name`', database: 'MySQL', sql: 'SELECT `name` FROM products;' },
      { code: '[name]', database: 'SQL Server', sql: 'SELECT [name] FROM products;' },
    ],
    here: { code: '"name"', sql: 'SELECT "name" FROM products;' },
  },
];

/** 書き換え表の根拠。 */
export const rewriteReferences: { label: string; url: string }[] = [
  { label: 'MySQL 8.4 リファレンスマニュアル', url: 'https://dev.mysql.com/doc/refman/8.4/en/' },
  { label: 'SQL Server（Transact-SQL）リファレンス', url: 'https://learn.microsoft.com/ja-jp/sql/t-sql/language-reference' },
  { label: 'Oracle Database SQL言語リファレンス', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/' },
  { label: 'PostgreSQL 公式ドキュメント', url: 'https://www.postgresql.org/docs/current/' },
];

export const faqs: Faq[] = [
  { question: '書いたSQLやデータは、外部に送られますか？', answer: '送られません。PostgreSQLはブラウザの中で動き、SQLも表のデータも、使っている端末の外へは出ません。「共有」で作るリンクにはSQLが入りますが、URLの # より後ろに置いているため、リンクを開いたときもサーバーには送られません。リンクを受け取った人は、SQLの内容を読めます。' },
  { question: '作った表やデータは保存されますか？', answer: '保存されません。ページを閉じるか「表を最初に戻す」を押すと、作った表は消えます。エディタに書いたSQLは使っているブラウザに残るので、CREATE TABLE と INSERT を残しておけば、次に開いたときも同じ表を作れます。' },
  { question: '自分のデータで試せますか？', answer: '「空のデータベース」を選び、CREATE TABLE と INSERT を貼り付けて実行すると、自分の表で試せます。データはブラウザの中だけで扱います。' },
  { question: 'MySQLやSQL Serverの練習にも使えますか？', answer: 'SELECT、JOIN、GROUP BY、サブクエリなど、多くのデータベースに共通する構文の練習に使えます。実際に動くのはPostgreSQLなので、IFNULL や TOP のような固有の書き方はエラーになります。よく使うものの書き換え方は、このページの表にまとめています。' },
  { question: 'SQL Fiddleの代わりに使えますか？', answer: 'PostgreSQLでSQLを試し、リンクで人に見せる使い方なら、代わりに使えます。画面は日本語で、サンプルデータを選べばすぐに始められます。MySQL、SQL Server、OracleなどのSQLをそのまま動かしたいときは、それらに対応しているSQL Fiddleのほうが向いています（2026年12月時点）。' },
  { question: '処理が終わらないときは、どうすればよいですか？', answer: `時間のかかる処理では、「実行」のボタンが「停止」に変わります。押すとその場で止まり、表は最初の状態に戻ります。${TIME_LIMIT_SECONDS}秒たっても終わらない処理は、自動で止まります。` },
  { question: 'スマートフォンでも使えますか？', answer: '使えます。画面の幅に合わせて並びが変わり、実行もブラウザの中で行います。初めて開いたときは、PostgreSQL本体を読み込むため、使えるまでに少し時間がかかります。' },
];
