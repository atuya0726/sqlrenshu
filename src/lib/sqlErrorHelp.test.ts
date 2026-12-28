import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createDatabase } from './createDatabase';
import { codeOnly, explainSqlError } from './sqlErrorHelp';

// [実行するSQL, 説明に必ず入る言葉]。エラー文は手で書かず、PostgreSQLが実際に返したものを渡す。
const cases: [sql: string, expected: string][] = [
  ['SELECT * FORM items;', '「FORM」は FROM の書き間違い'],
  ['SELCT * FROM items;', '「SELCT」は SELECT の書き間違い'],
  ['UPDTE items SET n = 1;', '「UPDTE」は UPDATE の書き間違い'],
  ['SELECT id, FROM items;', '余分なカンマ'],
  ['SELECT * FROM items ORDER BY id WHERE id = 1;', 'WHERE の位置'],
  ['SELECT * FROM items WHERE;', '「;」の付近'],
  ['SELECT * FROM (SELECT 1', '途中で終わっています'],
  ["SELECT * FROM items WHERE name = 'a;", '文字列が閉じていません'],
  ['SELECT "id FROM items;', '名前が閉じていません'],
  ['SELECT "" FROM items;', "空文字は ''"],
  ['\\d', 'psql'],
  ['DESC items;', 'DESC 文はありません'],
  ['DESCRIBE items;', 'DESC 文はありません'],
  ['USE mydb;', 'USE はMySQL'],
  ['SHOW TABLES;', 'SHOW TABLES はMySQL'],
  ['SHOW DATABASES;', 'SHOW DATABASES はMySQL'],
  ['CREATE TABLE a (id INT AUTO_INCREMENT PRIMARY KEY);', 'GENERATED ALWAYS AS IDENTITY'],
  ['CREATE TABLE a (id INT) ENGINE=InnoDB;', 'ENGINE'],
  ['CREATE TABLE a (n INT(11));', '桁数を付けません'],
  ['CREATE TABLE a (d DATETIME);', 'TIMESTAMP を使います'],
  ['CREATE TABLE a (d VARCHAR2(10));', 'VARCHAR か TEXT'],
  ['CREATE TABLE a (d NVARCHAR(10));', 'VARCHAR か TEXT'],
  ['CREATE TABLE a (n TINYINT);', 'SMALLINT'],
  ['CREATE TABLE a (n NUMBER(5));', 'NUMERIC'],
  ['CREATE TABLE a (n foo);', '「foo」という型はありません'],
  ['ALTER TABLE items ADD COLUMN memo text AFTER id;', 'AFTER は、MySQLの書き方'],
  ['ALTER TABLE items ADD COLUMN memo text FIRST;', 'FIRST は、MySQLの書き方'],
  ['SELECT CAST(id int) FROM items;', '「int」の付近'],
  ['SELECT TOP 3 * FROM items;', 'TOP はSQL Server'],
  ['SELECT * FROM items LIMIT 0, 5;', 'LIMIT 5 OFFSET 0'],
  ['SELECT `name` FROM items;', '` はMySQL'],
  ['SELECT * FROM `items`;', '` はMySQL'],
  ["SELECT IFNULL(name, '') FROM items;", 'COALESCE'],
  ['SELECT TRUNCATE(1.25, 1);', 'TRUNC(数値, 桁数)'],
  ['SELECT ROUND(1.25::double precision, 1);', 'ROUND(値::numeric, 桁数)'],
  ["SELECT NVL(name, '') FROM items;", 'COALESCE'],
  ["SELECT ISNULL(name, '') FROM items;", 'COALESCE'],
  ['SELECT GROUP_CONCAT(name) FROM items;', 'STRING_AGG'],
  ["SELECT DATE_FORMAT(now(), '%Y');", 'TO_CHAR'],
  ['SELECT CURDATE();', 'CURRENT_DATE'],
  ['SELECT GETDATE();', 'NOW()'],
  ["SELECT DATEDIFF('2026-01-02', '2026-01-01');", '引き算'],
  ['SELECT LEN(name) FROM items;', 'LENGTH'],
  ['SELECT IF(id = 1, 1, 0) FROM items;', 'CASE WHEN'],
  ['SELECT sysdate FROM dual;', 'DUAL はOracle'],
  ['SELECT sum(name) FROM items;', '型（character varying）'],
  ['SELECT * FROM items WHERE id == 1;', '= を1つだけ'],
  ['SELECT name + 1 FROM items;', 'character varying + integer'],
  ['SELECT * FROM item;', '「item」という表はありません'],
  ['CREATE TABLE items (id integer);', 'すでに使われています'],
  ['SELECT nam FROM items;', '「nam」という列はありません'],
  ['SELECT * FROM items WHERE name = "あ";', "'あ' のように"],
  ['SELECT id AS number FROM items WHERE number = 1;', 'SELECT で付けた別名'],
  ['UPDATE items SET foo = 1;', '表「items」に「foo」という列はありません'],
  ["UPDATE items SET name = 'x' RETURNING old.name, new.name;", 'PostgreSQL 18 からです'],
  ['SELECT old.name FROM items;', '「old」が FROM にも JOIN にもありません'],
  ['ALTER TABLE items ADD COLUMN name text;', '「name」という列がすでにあります'],
  ['DROP TABLE nothing;', 'DROP TABLE IF EXISTS nothing'],
  ['DROP INDEX nothing;', '「nothing」というインデックスはありません'],
  ['ALTER TABLE items DROP CONSTRAINT nothing;', '「nothing」という制約はありません'],
  ['SELECT id FROM items JOIN parts ON parts.item_id = items.id;', '表名.id'],
  ['SELECT * FROM items WHERE x.id = 1;', '「x」が FROM にも JOIN にもありません'],
  ['SELECT items.id FROM items i;', '別名で書きます'],
  ['SELECT items.id FROM parts JOIN items AS i ON i.id = parts.item_id;', '別名で書きます'],
  ['SELECT * FROM items AS i JOIN (SELECT * FROM parts WHERE item_id = i.id) AS p ON true;', 'LATERAL を付けます'],
  ['SELECT * FROM items, (SELECT * FROM parts WHERE item_id = items.id) AS p;', 'LATERAL を付けます'],
  ['SELECT * FROM items JOIN items ON true;', 'それぞれに別名'],
  ['SELECT * FROM items FULL JOIN parts ON parts.item_id = items.id OR parts.id = items.n;', '左右の列を = で比べる条件'],
  ['SELECT * FROM items FULL JOIN parts ON parts.item_id > items.id;', '左右の列を = で比べる条件'],
  ['SELECT id, count(*) FROM items;', '「items.id」は集計していない列'],
  ['SELECT * FROM items WHERE count(*) > 1;', 'HAVING'],
  ['SELECT max(count(*)) FROM items;', '別の集約関数は書けません'],
  ['SELECT * FROM items WHERE rank() OVER (ORDER BY id) = 1;', 'ウィンドウ関数は WHERE に書けません'],
  ['SELECT row_number() FROM items;', 'OVER (...)'],
  ['SELECT DISTINCT name FROM items ORDER BY id;', 'SELECT にも書く'],
  ['SELECT DISTINCT ON (name) name, id FROM items ORDER BY id;', 'カッコの中と同じ列'],
  ['SELECT COUNT(DISTINCT id, name) FROM items;', 'COUNT(DISTINCT (列1, 列2))'],
  ['SELECT COUNT(DISTINCT name) OVER () FROM items;', '先に GROUP BY'],
  ['INSERT INTO items (id) VALUES (1) ON CONFLICT (name) DO NOTHING;', '主キーか UNIQUE の付いた列'],
  ["INSERT INTO items (id, name) VALUES (90, 'a'), (90, 'b') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;", '同じ行を2回更新できない'],
  ["INSERT INTO items VALUES (1, 'x', 1);", 'すでにある値'],
  ["INSERT INTO items VALUES (NULL, 'x', 1);", '「id」は NOT NULL'],
  ['INSERT INTO parts VALUES (1, 99);', '先に参照先の行を追加'],
  ['DELETE FROM items WHERE id = 1;', '参照されている行'],
  ["INSERT INTO items VALUES (9, 'x', 0);", 'CHECK'],
  ['DROP TABLE items;', 'CASCADE'],
  ['INSERT INTO numbered VALUES (1);', '自動で入る列'],
  ['ALTER TABLE items ADD COLUMN stock integer NOT NULL;', '「stock」が NULL の行がある'],
  ['ALTER TABLE same ADD UNIQUE (n);', '重複した行を直します'],
  ['ALTER TABLE items ADD CHECK (n > 1);', '条件に合わない行が、すでに表にあります'],
  ['CREATE TABLE a (x integer PRIMARY KEY, y integer PRIMARY KEY);', '1つの表に1つだけ'],
  ['CREATE TABLE a (n integer REFERENCES items (n));', '主キーか UNIQUE の付いた列だけ'],
  ['ALTER TABLE items ALTER COLUMN name TYPE integer;', 'USING name::integer'],
  ['INSERT INTO parts VALUES (1, 1, 1);', '列の数より多く'],
  ['INSERT INTO parts (id, item_id) VALUES (1);', '列の数より少なく'],
  ["SELECT 'abc'::integer;", '「abc」は integer 型'],
  ["SELECT '2026-02-30'::date;", '存在しない日付'],
  ["INSERT INTO items VALUES (9, '123456', 1);", '5 文字まで'],
  ['SELECT 2147483647 + 1;', '範囲を超えた'],
  ['SELECT 1 / 0;', 'NULLIF'],
  ['SELECT (SELECT id FROM items);', '2行以上を返しました'],
  ['SELECT * FROM items WHERE id IN (SELECT id, n FROM items);', '列を1つだけ'],
  ['SELECT id, name FROM items UNION SELECT id FROM items;', 'UNION でつなぐ SELECT は、列の数'],
  ['SELECT id FROM items UNION SELECT name FROM items;', 'integer と character varying'],
  ['CREATE VIEW book_titles AS SELECT 1 AS id;', 'CREATE OR REPLACE VIEW と書きます'],
  ['CREATE OR REPLACE VIEW book_titles AS SELECT id, title FROM books;', '今ある列を減らせません'],
  ['CREATE OR REPLACE VIEW book_titles AS SELECT title, id, upper(title) AS label FROM books;', '「id」の場所に「title」があります'],
  ['CREATE OR REPLACE VIEW book_titles AS SELECT id::text AS id, title, upper(title) AS label FROM books;', '「id」の型を変えられません'],
  ['CREATE OR REPLACE VIEW books AS SELECT 1 AS id;', 'ビューには別の名前'],
  ['CREATE OR ALTER VIEW v AS SELECT 1 AS id;', 'CREATE OR ALTER はSQL Server'],
  ['CREATE VIEW IF NOT EXISTS v AS SELECT 1 AS id;', 'IF NOT EXISTS は付けられません'],
  ['CREATE VIEW v AS SELECT * FROM books AS a JOIN books AS b ON a.id = b.id;', '「id」という列名が2回'],
  ['DROP VIEW nothing;', '「nothing」というビューはありません'],
  ['DROP MATERIALIZED VIEW nothing;', 'DROP MATERIALIZED VIEW IF EXISTS nothing'],
  ['DROP TABLE book_titles;', 'ビューは DROP VIEW'],
  ['DROP VIEW books;', '「books」はビューではありません'],
  ['DROP VIEW book_titles;', 'DROP VIEW book_titles CASCADE'],
  ['ALTER TABLE books DROP COLUMN title;', '「title」は、ビューなどから使われています'],
  ['ALTER TABLE books ALTER COLUMN title TYPE varchar(9);', 'ビューを消し、型を変えてから'],
  ['UPDATE book_count SET n = 1;', 'ビュー「book_count」は更新できません'],
  ['INSERT INTO book_count VALUES (1);', 'ビュー「book_count」は更新できません'],
  ['DELETE FROM book_count;', 'ビュー「book_count」は更新できません'],
  ["UPDATE book_titles SET label = 'x';", '「label」は、ビューの中で計算して作った列'],
  ["INSERT INTO book_titles VALUES (9, 'x', 'X');", '「label」は、ビューの中で計算して作った列'],
  ["INSERT INTO first_books VALUES (100, 'x');", 'WITH CHECK OPTION が付いています'],
  ['CREATE VIEW v AS SELECT COUNT(*) AS n FROM books WITH CHECK OPTION;', '更新できるビューだけ'],
  ['DELETE FROM book_copy;', 'REFRESH MATERIALIZED VIEW book_copy'],
  ['CREATE INDEX ON book_titles (id);', '「book_titles」はビューなので'],
  ['SELECT　* FROM items;', '全角の空白'],
  ['SELECT * FROM items；', '全角の「；」'],
  ['SELECT id、name FROM items;', '全角の「、」'],
  ['SELECT * FROM items WHERE name = ’あ’;', '全角の「’」'],
];

describe('explainSqlError', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createDatabase();
    await db.exec(`
      CREATE TABLE items (id integer PRIMARY KEY, name varchar(5), n integer CHECK (n > 0));
      CREATE TABLE parts (id integer, item_id integer REFERENCES items (id));
      CREATE TABLE numbered (id integer GENERATED ALWAYS AS IDENTITY);
      CREATE TABLE same (n integer);
      INSERT INTO same VALUES (1), (1);
      INSERT INTO items VALUES (1, 'あ', 1), (2, 'い', 2);
      INSERT INTO parts VALUES (1, 1);
      CREATE TABLE books (id integer, title text);
      CREATE VIEW book_titles AS SELECT id, title, upper(title) AS label FROM books;
      CREATE VIEW book_labels AS SELECT label FROM book_titles;
      CREATE VIEW book_count AS SELECT COUNT(*) AS n FROM books;
      CREATE VIEW first_books AS SELECT id, title FROM books WHERE id < 10 WITH CHECK OPTION;
      CREATE MATERIALIZED VIEW book_copy AS SELECT id FROM books;
    `);
  });
  afterAll(async () => { await db.close(); });

  const errorOf = async (sql: string) => {
    try { await db.exec(sql); } catch (error) { return (error as Error).message; }
    throw new Error(`エラーになりませんでした: ${sql}`);
  };

  it.each(cases)('%s', async (sql, expected) => {
    expect(explainSqlError(await errorOf(sql), sql)).toContain(expected);
  });

  it('explains how to leave an aborted transaction', async () => {
    await errorOf('BEGIN; SELECT 1 / 0;');
    const message = await errorOf('SELECT 1;');
    await db.exec('ROLLBACK;');
    expect(explainSqlError(message, 'SELECT 1;')).toContain('ROLLBACK;');
  });

  it('does not blame full-width characters or backticks inside strings, names and comments', async () => {
    const sql = "SELECT '全角　、`' AS \"値（円）\" -- 、\nFROM nothing;";
    expect(explainSqlError(await errorOf(sql), sql)).toContain('「nothing」という表はありません');
  });

  it('tells the reader to run again when the database itself has stopped', () => {
    // Chrome、Safari、Firefoxで文が違う。
    for (const message of ['unreachable', 'Unreachable code should not be executed (evaluating \'...\')', 'unreachable executed', 'memory access out of bounds', 'Maximum call stack size exceeded'])
      expect(explainSqlError(message, 'COPY items FROM STDIN;')).toContain('もう一度「実行」');
  });

  it('returns nothing for messages it does not know', () => {
    expect(explainSqlError('something unexpected', 'SELECT 1')).toBeUndefined();
  });
});

describe('codeOnly', () => {
  it('drops strings, quoted names, comments and dollar quotes, even when left open', () => {
    expect(codeOnly("a 'b''c' d").replace(/\s+/g, ' ')).toBe('a d');
    expect(codeOnly('a "b" c -- d\ne /* f\ng */ h').replace(/\s+/g, ' ')).toBe('a c e h');
    expect(codeOnly('a $x$ b $$ c $x$ d').replace(/\s+/g, ' ')).toBe('a d');
    expect(codeOnly("a 'b c").replace(/\s+/g, ' ')).toBe('a ');
  });
});
