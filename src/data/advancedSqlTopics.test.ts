import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { textParsers } from '../lib/textParsers';
import type { PGlite } from '@electric-sql/pglite';
import { createDatabase } from '../lib/createDatabase';
import { sqlTopics } from './sqlTopics';
import { questions } from '../questions/catalog';
import { guideFixtures } from './guideFixtures';
import { extraDmlSlugs, extraTopicSlugs } from '../lib/categories';
import { extraSqlTopics } from './advancedSqlTopics';

// INSERT・UPDATE・DELETEは表を書き換えるため、各テストの前に元の状態へ戻す。
const dmlSlugs = ['insert', 'update', 'delete', ...extraDmlSlugs];
const isolatedSlugs = [...dmlSlugs, 'exists', 'distinct', 'null', 'transaction', 'is-distinct-from'];
// 小数点以下の桁数そのものを説明するガイド。終わりの0も、表示どおりに照合する。
const exactNumericSlugs = ['round', 'count'];
const extraSlugs = new Set([...extraTopicSlugs, ...extraSqlTopics.map((topic) => topic.slug)]);
const unordered = (rows: string[][]) => rows.map((row) => JSON.stringify(row)).sort();
const displayValue = (value: unknown, type: number, keepZeros = false) => {
  if (value === null) return 'NULL';
  // 配列はPostgreSQLの表記（{a,b}）、json・jsonbはJSON文字列で表示する。
  if (Array.isArray(value)) return `{${value.map((item) => (item === null ? 'NULL' : String(item))).join(',')}}`;
  if (typeof value === 'object' && !(value instanceof Date)) return JSON.stringify(value);
  // Numeric aggregates may include insignificant fractional zeros in PostgreSQL.
  if (type === 1700 && !keepZeros) return String(value).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return String(value);
};

for (const topic of sqlTopics.filter((topic) => topic.slug !== 'select')) {
  describe(`${topic.label} guide examples`, () => {
    let db: PGlite;
    beforeAll(async () => {
      db = await createDatabase({ parsers: textParsers });
      await db.exec(guideFixtures[topic.slug].setup);
    });
    afterAll(async () => { await db.close(); });
    beforeEach(async () => {
      if (!isolatedSlugs.includes(topic.slug)) return;
      await db.exec('ROLLBACK;'); // エラーで止まったトランザクションが残っていると、次の文が実行できない
      await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
      await db.exec(guideFixtures[topic.slug].setup);
    });

    it('shows the complete source tables used by its examples', async () => {
      const sources = guideFixtures[topic.slug].sources;
      expect(topic.sampleTables).toHaveLength(sources.length);
      for (const [index, source] of sources.entries()) {
        const result = await db.query<Record<string, unknown>>(source);
        const rows = result.rows.map((row) => result.fields.map((field) => displayValue(row[field.name], field.dataTypeID, exactNumericSlugs.includes(topic.slug))));
        expect(rows).toEqual(topic.sampleTables![index].rows);
        expect(result.fields).toHaveLength(topic.sampleTables![index].headers.length);
      }
    });

    it('executes the basic syntax on the displayed tables', async () => {
      const result = await db.exec(topic.syntax);
      if (topic.slug !== 'transaction') expect(result).toHaveLength(1);
      if (![...dmlSlugs, 'transaction'].includes(topic.slug)) expect(result[0].rows.length).toBeGreaterThan(0);
    });

    for (const section of topic.sections) {
      it(`${section.heading}: matches the displayed columns and rows`, async () => {
        expect(section.resultTable).toBeDefined();
        // 更新や分析をする節では、最後のSELECTやEXPLAINの結果を表示と比べる。
        const result = isolatedSlugs.includes(topic.slug) ? (await db.exec(section.code)).at(-1)! : await db.query<Record<string, unknown>>(section.code);
        expect(result.fields.map((field) => field.name)).toEqual(section.resultTable!.headers);
        const rows = (result.rows as Record<string, unknown>[]).map((row) => result.fields.map((field) => displayValue(row[field.name], field.dataTypeID, exactNumericSlugs.includes(topic.slug))));
        if (section.resultTable!.headers[0] === 'QUERY PLAN') {
          expect(rows).toEqual(section.resultTable!.rows);
        } else if (['where', 'like', 'group-by', 'having', 'subquery', 'case', 'coalesce', 'with', 'date-filter', 'string-functions', 'exists', 'intersect-except'].includes(topic.slug) || ((['union', 'date-trunc'].includes(topic.slug) || extraSlugs.has(topic.slug)) && !section.code.includes('ORDER BY'))) {
          expect(unordered(rows)).toEqual(unordered(section.resultTable!.rows));
        } else {
          expect(rows).toEqual(section.resultTable!.rows);
        }
        // 「続けて実行するとエラーになる」例は、同じ状態で実行して、掲載したエラー文と照合する。
        if (section.failing) await expect(db.exec(section.failing.code)).rejects.toThrow(section.failing.error);
      });
    }

    for (const extra of [...topic.notes, ...topic.mistakes]) {
      if (!extra.code) continue;
      it(`${extra.title}: executes its example`, async () => {
        if ('error' in extra && typeof extra.error === 'string') {
          await expect(db.exec(extra.code!)).rejects.toThrow(extra.error);
          return;
        }
        const result = await db.exec(extra.code!);
        expect(result.length).toBeGreaterThan(0);
      });
    }

    it('links to existing guides and exercises', () => {
      for (const slug of topic.related) expect(sqlTopics.some((related) => related.slug === slug)).toBe(true);
      if (topic.practiceCategory) expect(questions.some((question) => question.category === topic.practiceCategory)).toBe(true);
      if (topic.practiceQuestionId) expect(questions.some((question) => question.id === topic.practiceQuestionId && question.category === topic.practiceCategory)).toBe(true);
    });

    if (topic.slug === 'is-distinct-from') {
      const section = (id: string) => topic.sections.find((item) => item.id === id)!;
      const ids = async (sql: string) => ((await db.exec(sql)).at(-1)!.rows as { id: number }[]).map((row) => row.id).sort();
      it('shows the plans that = gives for the same search and join', async () => {
        for (const [id, before, after] of [
          ['index', 'new_price IS NOT DISTINCT FROM 150', 'new_price = 150'],
          ['hash-join', 'members.area_code IS NOT DISTINCT FROM areas.code', 'members.area_code = areas.code'],
        ]) {
          expect(section(id).code).toContain(before);
          const plan = (await db.exec(section(id).code.replace(before, after))).at(-1)!.rows as { 'QUERY PLAN': string }[];
          expect(plan.map((row) => [row['QUERY PLAN']])).toEqual(section(id).table!.rows);
        }
        expect((await db.query<{ n: number }>('SELECT (SELECT COUNT(*)::int FROM members) * (SELECT COUNT(*)::int FROM areas) AS n')).rows[0].n).toBe(40_060_000);
      });
      it('uses the index when NULL rows are added with OR ... IS NULL', async () => {
        const plan = (await db.exec(section('index').code.replace('new_price IS NOT DISTINCT FROM 150', 'new_price = 150 OR new_price IS NULL'))).at(-1)!.rows;
        expect(JSON.stringify(plan)).toContain('BitmapOr');
        expect(JSON.stringify((await db.query('EXPLAIN SELECT * FROM product_prices WHERE old_price <> new_price')).rows)).toContain('Seq Scan');
      });
      it('still scans the whole table for a NOT NULL column in this version', async () => {
        await db.exec('DELETE FROM product_prices WHERE new_price IS NULL; ALTER TABLE product_prices ALTER COLUMN new_price SET NOT NULL;');
        const plan = (await db.exec(section('index').code)).at(-1)!.rows as { 'QUERY PLAN': string }[];
        expect(plan[0]['QUERY PLAN']).toBe('Seq Scan on product_prices');
      });
      it('updates every row without WHERE, and misses NULL changes with <>', async () => {
        const { code } = section('update');
        expect(await ids(`BEGIN; ${code.replace('WHERE old_price IS DISTINCT FROM new_price\n', '')}`)).toEqual([1, 2, 3, 4, 5, 6]);
        await db.exec('ROLLBACK;');
        expect(await ids(code.replace('IS DISTINCT FROM', '<>'))).toEqual([2]);
      });
      it('leaves the row changed to NULL when ON CONFLICT compares with <>', async () => {
        expect(await ids(section('on-conflict').code.replace('IS DISTINCT FROM', '<>'))).toEqual([2, 7]);
        expect((await db.query('SELECT new_price FROM product_prices WHERE id = 4')).rows).toEqual([{ new_price: 150 }]);
      });
      it('keeps the row with two NULLs only when NOT is applied to IS DISTINCT FROM', async () => {
        const either = 'old_price <> new_price OR (old_price IS NULL) <> (new_price IS NULL)';
        expect(await ids(`SELECT id FROM product_prices WHERE ${either}`)).toEqual([2, 4, 5, 6]);
        expect(await ids(`SELECT id FROM product_prices WHERE NOT (${either})`)).toEqual([1]);
        expect(await ids('SELECT id FROM product_prices WHERE NOT (old_price IS DISTINCT FROM new_price)')).toEqual([1, 3]);
      });
      it('treats IS DISTINCT FROM true like IS NOT TRUE', async () => {
        expect(await ids('SELECT id FROM product_prices WHERE (new_price > 100) IS DISTINCT FROM true')).toEqual(await ids('SELECT id FROM product_prices WHERE (new_price > 100) IS NOT TRUE'));
      });
    }

    if (topic.slug === 'intersect-except') {
      it('subtracts duplicate counts in the reverse direction, including NULL', async () => {
        expect((await db.query('SELECT * FROM online_purchases EXCEPT ALL SELECT * FROM store_purchases ORDER BY customer_id NULLS LAST')).rows)
          .toEqual([{ customer_id: 4 }, { customer_id: null }]);
      });
      it('compares complete rows instead of matching only one column', async () => {
        const result = await db.query("SELECT 1 AS customer_id, '店舗' AS channel INTERSECT SELECT 1, '通販'");
        expect(result.rows).toEqual([]);
      });
      it('evaluates INTERSECT before UNION unless parentheses change the grouping', async () => {
        const ungrouped = await db.query('SELECT * FROM store_purchases UNION SELECT * FROM online_purchases INTERSECT SELECT * FROM online_purchases WHERE customer_id = 4');
        const grouped = await db.query('(SELECT * FROM store_purchases UNION SELECT * FROM online_purchases) INTERSECT SELECT * FROM online_purchases WHERE customer_id = 4');
        expect(ungrouped.rows).toHaveLength(5);
        expect(grouped.rows).toEqual([{ customer_id: 4 }]);
      });
    }

    if (topic.slug === 'exists') {
      it('returns false for an empty subquery, but true for an aggregate row', async () => {
        const result = await db.query('SELECT EXISTS (SELECT NULL FROM orders WHERE customer_id = 3) AS empty, EXISTS (SELECT COUNT(*) FROM orders WHERE customer_id = 3) AS aggregate');
        expect(result.rows).toEqual([{ empty: false, aggregate: true }]);
      });
      it('ignores the selected value when a matching row exists', async () => {
        expect((await db.query('SELECT EXISTS (SELECT NULL FROM orders WHERE customer_id = 1)')).rows)
          .toEqual([{ exists: true }]);
      });
      it('returns each customer once despite multiple matching orders', async () => {
        const joined = await db.query('SELECT customers.id FROM customers JOIN orders ON orders.customer_id = customers.id');
        const exists = await db.query('SELECT customers.id FROM customers WHERE EXISTS (SELECT 1 FROM orders WHERE orders.customer_id = customers.id)');
        expect(joined.rows).toHaveLength(5);
        expect(exists.rows).toHaveLength(3);
        expect(new Set(exists.rows.map((row) => (row as { id: number }).id)).size).toBe(3);
      });
      it('distinguishes no paid orders from no orders at all', async () => {
        expect((await db.query("SELECT id FROM customers WHERE NOT EXISTS (SELECT 1 FROM orders WHERE orders.customer_id = customers.id AND status = 'paid') ORDER BY id")).rows)
          .toEqual([{ id: 2 }, { id: 3 }]);
      });
      it('demonstrates NOT IN rejecting the unmatched customer when candidates contain NULL', async () => {
        expect((await db.query('SELECT id FROM customers WHERE id NOT IN (SELECT customer_id FROM orders)')).rows).toEqual([]);
        expect((await db.query('SELECT id FROM customers WHERE NOT EXISTS (SELECT 1 FROM orders WHERE orders.customer_id = customers.id)')).rows)
          .toEqual([{ id: 3 }]);
      });
    }

    if (topic.slug === 'string-functions') {
      it('keeps CONCAT empty output distinct from a NULL operator result', async () => {
        const result = await db.query('SELECT last_name || first_name, CONCAT(last_name, first_name) FROM registrations WHERE id = 5');
        expect(result.rows).toEqual([{ '?column?': null, concat: '' }]);
      });
      it('keeps internal spaces and does not trim tabs or full-width spaces by default', async () => {
        const result = await db.query("SELECT TRIM(' A B ') AS internal, TRIM(CHR(9) || 'A' || CHR(9)) AS tabs, TRIM('　A　') AS full_width");
        expect(result.rows).toEqual([{ internal: 'A B', tabs: '\tA\t', full_width: '　A　' }]);
      });
      it('counts substring positions as characters for Japanese text', async () => {
        expect((await db.query("SELECT SUBSTRING(product_code FROM 2 FOR 2) FROM registrations WHERE id = 4")).rows)
          .toEqual([{ substring: '用品' }]);
      });
      it('skips NULL but keeps empty strings when adding name separators', async () => {
        expect((await db.query("SELECT CONCAT_WS(' ', last_name, first_name) FROM registrations WHERE id IN (2, 3, 5) ORDER BY id")).rows)
          .toEqual([{ concat_ws: '北野' }, { concat_ws: '中央 ' }, { concat_ws: '' }]);
      });
    }

    if (topic.slug === 'date-trunc') {
      it('converts DATE explicitly and keeps different years separate', async () => {
        const result = await db.query("SELECT DATE_TRUNC('month', DATE '2025-09-10'::timestamp) AS previous_year, DATE_TRUNC('month', DATE '2026-09-30'::timestamp) AS current_year");
        expect(result.rows).toEqual([{ previous_year: '2025-09-01 00:00:00', current_year: '2026-09-01 00:00:00' }]);
      });
      it('does not invent a zero-valued month without input orders', async () => {
        const result = await db.query("SELECT DATE_TRUNC('month', ordered_at) FROM orders GROUP BY DATE_TRUNC('month', ordered_at) HAVING DATE_TRUNC('month', ordered_at) = TIMESTAMP '2026-10-01 00:00:00'");
        expect(result.rows).toEqual([]);
      });
    }

    if (topic.slug === 'coalesce') {
      it('returns NULL when all fallback candidates are NULL', async () => {
        expect((await db.query('SELECT COALESCE(nickname, name) FROM employees WHERE id = 4')).rows)
          .toEqual([{ coalesce: null }]);
      });
      it('replaces an all-NULL aggregate with zero', async () => {
        expect((await db.query('SELECT COALESCE(AVG(bonus), 0) FROM employees WHERE bonus IS NULL')).rows)
          .toEqual([{ coalesce: '0' }]);
      });
      it('distinguishes inner and outer defaults on empty input', async () => {
        expect((await db.query('SELECT AVG(COALESCE(bonus, 0)) AS inner_average, COALESCE(AVG(bonus), 0) AS outer_average FROM employees WHERE false')).rows)
          .toEqual([{ inner_average: null, outer_average: '0' }]);
      });
    }

    if (topic.slug === 'like') {
      it('distinguishes case, underscore escaping and missing wildcards', async () => {
        expect((await db.query("SELECT id FROM products WHERE code LIKE 'pen-%'")).rows).toEqual([{ id: 5 }]);
        expect((await db.query("SELECT id FROM products WHERE code LIKE 'SALE_10' ORDER BY id")).rows).toEqual([{ id: 6 }, { id: 7 }]);
        expect((await db.query("SELECT id FROM products WHERE name LIKE 'ボールペン'")).rows).toEqual([]);
        expect((await db.query("SELECT id FROM products WHERE name LIKE 'ペン'")).rows).toEqual([]);
        expect((await db.query("SELECT id FROM products WHERE name LIKE 'ペン%'")).rows).toEqual([]);
        expect((await db.query("SELECT id FROM products WHERE code LIKE 'NOTE-_'")).rows).toEqual([]);
      });
      it('counts one Japanese character per underscore and supports a custom ESCAPE character', async () => {
        expect((await db.query("SELECT id FROM products WHERE name LIKE 'ノート__' ORDER BY id")).rows).toEqual([{ id: 3 }, { id: 4 }]);
        expect((await db.query("SELECT id FROM products WHERE code LIKE 'SALE!_10' ESCAPE '!'")).rows).toEqual([{ id: 6 }]);
      });
      it('returns NULL, not true or false, when LIKE or NOT LIKE is applied to NULL', async () => {
        expect((await db.query("SELECT (NULL LIKE 'a%') IS NULL AS l, (NULL NOT LIKE 'a%') IS NULL AS n")).rows).toEqual([{ l: true, n: true }]);
      });
    }

    if (topic.slug === 'insert') {
      it('rejects a duplicate primary key and a mismatched value count', async () => {
        await expect(db.exec("INSERT INTO products (id, name, price) VALUES (3, '消しゴム', 80)")).rejects.toThrow();
        await expect(db.exec("INSERT INTO products (id, name, price) VALUES (4, '定規')")).rejects.toThrow();
        await expect(db.exec("INSERT INTO products (id, price) VALUES (4, 150)")).rejects.toThrow();
        expect((await db.query('SELECT COUNT(*) FROM products')).rows).toEqual([{ count: 3 }]);
      });
      it('accepts an INSERT without a column list in table order', async () => {
        await db.exec("INSERT INTO products VALUES (4, '定規', 150, 30)");
        expect((await db.query('SELECT stock FROM products WHERE id = 4')).rows).toEqual([{ stock: 30 }]);
      });
      it('skips the conflicting row with ON CONFLICT DO NOTHING', async () => {
        const result = await db.exec("INSERT INTO products (id, name, price, stock) VALUES (3, '消しゴム', 80, 0) ON CONFLICT (id) DO NOTHING");
        expect(result.at(-1)!.affectedRows).toBe(0);
      });
    }

    if (topic.slug === 'update') {
      it('reports the number of updated rows and does nothing when no row matches', async () => {
        expect((await db.exec('UPDATE products SET price = price + 10 WHERE stock > 0')).at(-1)!.affectedRows).toBe(3);
        expect((await db.exec('UPDATE products SET price = 1 WHERE id = 999')).at(-1)!.affectedRows).toBe(0);
      });
      it('sets every row when WHERE is omitted', async () => {
        await db.exec('UPDATE products SET stock = 0');
        expect((await db.query('SELECT COUNT(*) FROM products WHERE stock = 0')).rows).toEqual([{ count: 5 }]);
      });
      it('matches the grouped assignment with the separate one', async () => {
        await db.exec('UPDATE products SET (price, stock) = (250, 40) WHERE id = 1');
        expect((await db.query('SELECT price, stock FROM products WHERE id = 1')).rows).toEqual([{ price: 250, stock: 40 }]);
      });
      it('counts rows kept by ELSE but not rows excluded by WHERE', async () => {
        expect((await db.exec('UPDATE products SET price = CASE WHEN price >= 150 THEN price - 20 ELSE price END')).at(-1)!.affectedRows).toBe(5);
        expect((await db.exec('UPDATE products SET price = price - 20 WHERE price >= 130')).at(-1)!.affectedRows).toBe(2);
      });
      it('matches no row with = NULL and one row with IS NULL', async () => {
        await db.exec('UPDATE products SET price = NULL WHERE id = 4');
        expect((await db.exec('UPDATE products SET price = 160 WHERE price = NULL')).at(-1)!.affectedRows).toBe(0);
        expect((await db.query('SELECT price FROM products WHERE id = 4')).rows).toEqual([{ price: null }]);
        expect((await db.exec('UPDATE products SET price = 160 WHERE price IS NULL')).at(-1)!.affectedRows).toBe(1);
      });
      it('rejects a multi-row subquery and assigns NULL when the subquery returns no row', async () => {
        await expect(db.exec('UPDATE products SET price = (SELECT price FROM products) WHERE id = 5')).rejects.toThrow('more than one row returned by a subquery used as an expression');
        await db.exec('UPDATE products SET price = (SELECT price FROM products WHERE id = 999) WHERE id = 5');
        expect((await db.query('SELECT price FROM products WHERE id = 5')).rows).toEqual([{ price: null }]);
      });
      it('selects the same rows with EXISTS as with IN, and rejects UPDATE ... JOIN and LIMIT', async () => {
        expect((await db.query('SELECT id FROM products WHERE EXISTS (SELECT 1 FROM arrivals WHERE arrivals.product_id = products.id) ORDER BY id')).rows)
          .toEqual((await db.query('SELECT id FROM products WHERE id IN (SELECT product_id FROM arrivals) ORDER BY id')).rows);
        await expect(db.exec('UPDATE products JOIN arrivals ON products.id = arrivals.product_id SET stock = 1')).rejects.toThrow('syntax error');
        await expect(db.exec('UPDATE products SET stock = 20 WHERE stock = 0 LIMIT 1')).rejects.toThrow('syntax error');
      });
      it('updates the two rows previewed by SELECT, including rows whose value does not change', async () => {
        expect((await db.exec('UPDATE products SET stock = 20 WHERE stock = 0')).at(-1)!.affectedRows).toBe(2);
        expect((await db.exec('UPDATE products SET stock = 20 WHERE stock = 20')).at(-1)!.affectedRows).toBe(2);
      });
      it('shows the change inside the transaction, keeps it after COMMIT, and cannot undo an UPDATE without BEGIN', async () => {
        const zeros = async () => (await db.query('SELECT id FROM products WHERE stock = 0')).rows.length;
        await db.exec('BEGIN; UPDATE products SET stock = 0;');
        expect(await zeros()).toBe(5);
        await db.exec('ROLLBACK;');
        expect(await zeros()).toBe(2);
        await db.exec('BEGIN; UPDATE products SET stock = 20 WHERE stock = 0; COMMIT;');
        expect(await zeros()).toBe(0);
        await db.exec('UPDATE products SET stock = 0');
        await db.exec('ROLLBACK;');
        expect(await zeros()).toBe(5);
      });
      it('runs the SQL quoted in the FAQs', async () => {
        const quoted = topic.faqs.flatMap((faq) => faq.answer.match(/UPDATE products SET [^;]+;/g) ?? []);
        expect(quoted).toHaveLength(3);
        const affected = [];
        for (const sql of quoted) affected.push((await db.exec(sql)).at(-1)!.affectedRows);
        expect(affected).toEqual([2, 2, 1]);
        expect((await db.query('SELECT price, stock FROM products ORDER BY id')).rows)
          .toEqual([{ price: 210, stock: 50 }, { price: 130, stock: 100 }, { price: 80, stock: 20 }, { price: 150, stock: 30 }, { price: 100, stock: 0 }]);
      });
    }

    if (topic.slug === 'delete') {
      it('deletes nothing when no row matches and everything when WHERE is omitted', async () => {
        expect((await db.exec('DELETE FROM products WHERE id = 999')).at(-1)!.affectedRows).toBe(0);
        await db.exec('DELETE FROM products');
        expect((await db.query('SELECT COUNT(*) FROM products')).rows).toEqual([{ count: 0 }]);
      });
      it('leaves the table definition in place after DELETE and TRUNCATE', async () => {
        await db.exec('TRUNCATE products');
        expect((await db.query('SELECT COUNT(*) FROM products')).rows).toEqual([{ count: 0 }]);
      });
      it('restores deleted rows after ROLLBACK', async () => {
        await db.exec('BEGIN; DELETE FROM products; ROLLBACK;');
        expect((await db.query('SELECT COUNT(*) FROM products')).rows).toEqual([{ count: 5 }]);
      });
    }

    if (topic.slug === 'create-table') {
      it('reports the errors quoted in the mistakes', async () => {
        await expect(db.exec('CREATE TABLE products (\n  id integer,\n  name text,\n);')).rejects.toThrow('syntax error at or near ")"');
        await expect(db.exec('CREATE TABLE user (id integer);')).rejects.toThrow('syntax error at or near "user"');
        await expect(db.exec('CREATE TABLE order (id integer);')).rejects.toThrow('syntax error at or near "order"');
        await expect(db.exec('CREATE TABLE orders (id integer PRIMARY KEY, shop_id integer REFERENCES shops (id));')).rejects.toThrow('relation "shops" does not exist');
      });
      it('refuses to delete or drop a referenced parent, and cascades when asked', async () => {
        await db.exec('CREATE TABLE orders (id integer PRIMARY KEY, customer_id integer NOT NULL REFERENCES customers (id)); INSERT INTO orders VALUES (1, 1);');
        await expect(db.exec('DELETE FROM customers WHERE id = 1;')).rejects.toThrow('violates foreign key constraint');
        await expect(db.exec('DROP TABLE customers;')).rejects.toThrow('cannot drop table customers');
        await db.exec('DROP TABLE orders; CREATE TABLE orders (id integer PRIMARY KEY, customer_id integer NOT NULL REFERENCES customers (id) ON DELETE CASCADE); INSERT INTO orders VALUES (1, 1); DELETE FROM customers WHERE id = 1;');
        expect((await db.query('SELECT COUNT(*) FROM orders')).rows).toEqual([{ count: 0 }]);
      });
      it('does not carry constraints over with CREATE TABLE AS', async () => {
        await db.exec('CREATE TABLE customers_backup AS SELECT id, name FROM customers WHERE id >= 2;');
        expect((await db.query("SELECT is_nullable FROM information_schema.columns WHERE table_name = 'customers_backup'")).rows).toEqual([{ is_nullable: 'YES' }, { is_nullable: 'YES' }]);
        expect((await db.query("SELECT COUNT(*) FROM pg_constraint WHERE conrelid = 'customers_backup'::regclass AND contype IN ('p', 'u', 'f', 'c')")).rows).toEqual([{ count: 0 }]);
      });
      it('lets NULL pass a CHECK constraint and allows repeated NULLs under UNIQUE', async () => {
        await db.exec('CREATE TABLE t (price integer CHECK (price >= 0), code text UNIQUE); INSERT INTO t VALUES (NULL, NULL), (NULL, NULL);');
        expect((await db.query('SELECT COUNT(*) FROM t')).rows).toEqual([{ count: 2 }]);
      });
      it('rejects a direct value for a GENERATED ALWAYS identity column and names a custom constraint in the error', async () => {
        await db.exec('CREATE TABLE tickets (id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, title text NOT NULL);');
        await expect(db.exec("INSERT INTO tickets (id, title) VALUES (5, 'x');")).rejects.toThrow('cannot insert a non-DEFAULT value into column "id"');
        await db.exec('CREATE TABLE products (id integer PRIMARY KEY, price integer NOT NULL CONSTRAINT price_not_negative CHECK (price >= 0));');
        await expect(db.exec('INSERT INTO products VALUES (1, -1);')).rejects.toThrow('"price_not_negative"');
        await expect(db.exec('DROP TABLE IF EXISTS no_such_table;')).resolves.toBeDefined();
      });
    }

    if (topic.slug === 'count') {
      it('matches the counts quoted in the text and the FAQs', async () => {
        const one = async (sql: string) => Object.values((await db.query<Record<string, unknown>>(sql)).rows[0] ?? {})[0];
        expect(await one("SELECT COUNT(*) FROM orders WHERE status = '発送済み' OR amount >= 2000")).toBe(5);
        expect(await one("SELECT COUNT(CASE WHEN status = '発送済み' THEN 1 ELSE 0 END) FROM orders")).toBe(6);
        expect(await one("SELECT COUNT(status = '準備中') FROM orders")).toBe(6);
        expect(await one('SELECT SUM(amount) FROM orders')).toBe(16500);
        expect(await one('SELECT COUNT(coupon) FROM orders WHERE coupon IS NULL')).toBe(0);
        expect((await db.query('SELECT customer, COUNT(*) FROM orders WHERE amount >= 10000 GROUP BY customer')).rows).toEqual([]);
        await expect(db.query('SELECT MAX(COUNT(*)) FROM orders GROUP BY customer')).rejects.toThrow('aggregate function calls cannot be nested');
      });
    }

    if (topic.slug === 'between') {
      it('matches the behavior described in the text', async () => {
        const ids = async (sql: string) => (await db.query<{ id: number }>(sql)).rows.map(({ id }) => id);
        expect(await ids('SELECT id FROM products WHERE price BETWEEN 200 AND 100')).toEqual([]);
        expect(await ids('SELECT id FROM products WHERE price BETWEEN SYMMETRIC 200 AND 100 ORDER BY id')).toEqual([2, 3, 4]);
        expect(await ids('SELECT id FROM products WHERE price IN (100, 200) ORDER BY id')).toEqual([2, 4]);
        expect(await ids('SELECT id FROM products WHERE price NOT BETWEEN 100 AND 200 OR price IS NULL ORDER BY id')).toEqual([1, 5, 6]);
        expect(await ids("SELECT id FROM orders WHERE ordered_at BETWEEN '2026-09-01' AND '2026-10-01' ORDER BY id")).toEqual([1, 2, 3, 4]);
        const plan = await db.query<{ 'QUERY PLAN': string }>('EXPLAIN (COSTS OFF) SELECT * FROM products WHERE price BETWEEN 100 AND 200');
        expect(plan.rows.map((row) => row['QUERY PLAN']).join('\n')).toContain('((price >= 100) AND (price <= 200))');
      });
      it('shows the tables of single sections as they are', async () => {
        for (const [id, table] of [['timestamp', 'orders'], ['between-columns', 'campaigns'], ['join', 'price_bands']]) {
          const result = await db.query<Record<string, unknown>>(`SELECT * FROM ${table}`);
          expect(result.rows.map((row) => Object.values(row).map(String))).toEqual(topic.sections.find((section) => section.id === id)!.table!.rows);
        }
      });
    }

    if (topic.slug === 'round') {
      it('matches the values quoted in the text, the Tips and the FAQs', async () => {
        const result = await db.query('SELECT 64.995::integer AS cast_up, TRUNC(64.995)::integer AS cast_down, ROUND(2.5::numeric)::text AS n, ROUND(2.5::double precision)::text AS d, ROUND(NULL::numeric, 1) AS missing, CEILING(15.04)::text AS ceiling, 198 % 100 AS rest');
        expect(result.rows).toEqual([{ cast_up: 65, cast_down: 64, n: '3', d: '2', missing: null, ceiling: '16', rest: 98 }]);
      });
    }

    if (topic.slug === 'execution-order') {
      it('uses an ON condition before the outer join and a WHERE condition after it', async () => {
        const joined = 'SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer = c.name';
        expect((await db.query(`${joined} AND o.amount >= 9000`)).rows).toHaveLength(4);
        expect((await db.query(`${joined} WHERE o.amount >= 9000`)).rows).toHaveLength(1);
      });
      it('filters while scanning, as the Tips say', async () => {
        const plan = await db.query<{ 'QUERY PLAN': string }>(topic.notes[0].code!);
        expect(plan.rows.map((row) => row['QUERY PLAN']).join('\n')).toMatch(/Seq Scan on orders\s+Filter: \(status = /);
      });
    }

    if (topic.slug === 'transaction') {
      const balances = async () => (await db.query<{ balance: number }>('SELECT balance FROM accounts ORDER BY id')).rows.map(({ balance }) => balance);
      it('refuses every statement after an error, and discards the block even with COMMIT', async () => {
        const { failing } = topic.sections.find((section) => section.id === 'error')!;
        await expect(db.exec(failing!.code)).rejects.toThrow(failing!.error);
        await expect(db.exec('SELECT 1')).rejects.toThrow('current transaction is aborted');
        await db.exec('COMMIT;');
        expect(await balances()).toEqual([10000, 5000, 0]);
      });
      it('shows uncommitted changes inside the block', async () => {
        await db.exec('BEGIN; UPDATE accounts SET balance = 0;');
        expect(await balances()).toEqual([0, 0, 0]);
        await db.exec('ROLLBACK;');
        expect(await balances()).toEqual([10000, 5000, 0]);
      });
      it('commits each statement without BEGIN, but treats statements sent together as one transaction', async () => {
        await db.exec('UPDATE accounts SET balance = 0; ROLLBACK;');
        expect(await balances()).toEqual([10000, 5000, 0]);
        await db.exec('UPDATE accounts SET balance = 0');
        await db.exec('ROLLBACK');
        expect(await balances()).toEqual([0, 0, 0]);
      });
      it('does not reuse a number taken by a cancelled INSERT', async () => {
        expect((await db.exec(topic.notes[0].code!)).at(-1)!.rows).toEqual([{ id: 2, memo: '確定する送金' }]);
      });
    }

    if (topic.slug === 'union') {
      it('plans UNION ALL as a plain append and merges NULL rows under UNION', async () => {
        const plan = await db.query<{ 'QUERY PLAN': string }>('EXPLAIN (COSTS OFF) SELECT * FROM morning_results UNION ALL SELECT * FROM evening_results');
        expect(plan.rows.map((row) => row['QUERY PLAN'].trim())).toEqual(['Append', '->  Seq Scan on morning_results', '->  Seq Scan on evening_results']);
        expect((await db.query('SELECT NULL::integer AS score UNION SELECT NULL')).rows).toEqual([{ score: null }]);
        expect((await db.query('SELECT NULL::integer AS score UNION ALL SELECT NULL')).rows).toHaveLength(2);
      });
    }

    if (topic.slug === 'case') {
      it('agrees between the nested CASE and the flat AND form, and nulls unmatched rows when UPDATE omits ELSE', async () => {
        const nested = await db.query("SELECT id, CASE WHEN department = '営業' THEN CASE WHEN salary >= 350000 THEN '営業・対象' ELSE '営業・対象外' END ELSE '営業以外' END AS label FROM employees ORDER BY id");
        const flat = await db.query("SELECT id, CASE WHEN department = '営業' AND salary >= 350000 THEN '営業・対象' WHEN department = '営業' THEN '営業・対象外' ELSE '営業以外' END AS label FROM employees ORDER BY id");
        expect(nested.rows).toEqual(flat.rows);
        expect((await db.query("SELECT CASE name WHEN '北%' THEN 1 ELSE 0 END AS matched FROM employees WHERE name = '北野'")).rows).toEqual([{ matched: 0 }]);
        await db.exec("BEGIN; UPDATE employees SET salary = CASE WHEN department = '営業' THEN salary + 10000 END;");
        expect((await db.query("SELECT COUNT(*) FROM employees WHERE department = '開発' AND salary IS NULL")).rows).toEqual([{ count: 2 }]);
        await db.exec('ROLLBACK;');
      });
    }

    if (topic.slug === 'create-view') {
      const rowsOf = async (sql: string) => (await db.query<Record<string, unknown>>(sql)).rows;
      const tokyo = (columns: string) => `VIEW tokyo_staff AS SELECT ${columns} FROM staff WHERE branch = '東京'`;
      const updatable = async (name: string) => (await rowsOf(`SELECT is_updatable FROM information_schema.views WHERE table_name = '${name}'`))[0].is_updatable;

      it('runs WHERE and HAVING on the same total, and creates the view when it does not exist yet', async () => {
        await db.exec(topic.sections.find(({ id }) => id === 'join-aggregate')!.code);
        expect(await rowsOf('SELECT id FROM staff_sales WHERE total_amount >= 20000 ORDER BY id'))
          .toEqual(await rowsOf('SELECT st.id FROM staff AS st JOIN sales AS s ON s.staff_id = st.id GROUP BY st.id HAVING SUM(s.amount) >= 20000 ORDER BY st.id'));
        await db.exec(`CREATE OR REPLACE ${tokyo('id')}`);
        expect(await rowsOf('SELECT * FROM tokyo_staff ORDER BY id')).toEqual([{ id: 1 }, { id: 3 }]);
      });
      it('changes only what the OR REPLACE table says it can', async () => {
        await db.exec(`CREATE ${tokyo('id, name, branch')}`);
        await expect(db.exec(`CREATE ${tokyo('id, name, branch')}`)).rejects.toThrow('relation "tokyo_staff" already exists');
        await db.exec("CREATE OR REPLACE VIEW tokyo_staff AS SELECT id, upper(name) AS name, branch FROM staff WHERE branch IN ('東京', '大阪')");
        expect(await rowsOf('SELECT id FROM tokyo_staff ORDER BY id')).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
        await expect(db.exec(`CREATE OR REPLACE ${tokyo('id, name, joined_on, branch')}`)).rejects.toThrow('cannot change name of view column "branch" to "joined_on"');
        await expect(db.exec(`CREATE OR REPLACE ${tokyo('name, id, branch')}`)).rejects.toThrow('cannot change name of view column "id" to "name"');
        await expect(db.exec(`CREATE OR REPLACE ${tokyo('id::text AS id, name, branch')}`)).rejects.toThrow('cannot change data type of view column "id"');
        await expect(db.exec(`CREATE OR REPLACE ${tokyo('id, name AS staff_name, branch')}`)).rejects.toThrow('cannot change name of view column "name" to "staff_name"');
        await db.exec('ALTER VIEW tokyo_staff RENAME COLUMN name TO staff_name');
        expect(Object.keys((await rowsOf('SELECT * FROM tokyo_staff'))[0])).toEqual(['id', 'staff_name', 'branch']);
      });
      it('keeps the previous view when the replacement fails inside a transaction, and the view goes away without its rows', async () => {
        await db.exec(`CREATE ${tokyo('id, name, branch')}`);
        await expect(db.exec('BEGIN; DROP VIEW tokyo_staff; CREATE VIEW tokyo_staff AS SELECT no_such_column FROM staff; COMMIT;')).rejects.toThrow('does not exist');
        await db.exec('ROLLBACK;');
        expect(await rowsOf('SELECT id FROM tokyo_staff ORDER BY id')).toEqual([{ id: 1 }, { id: 3 }]);
        const acl = async () => (await rowsOf("SELECT relacl IS NOT NULL AS granted FROM pg_class WHERE relname = 'tokyo_staff'"))[0].granted;
        await db.exec('GRANT SELECT ON tokyo_staff TO PUBLIC;');
        expect(await acl()).toBe(true);
        await db.exec(`DROP VIEW tokyo_staff; CREATE ${tokyo('id')};`);
        expect(await acl()).toBe(false);
        await db.exec('DROP VIEW tokyo_staff; DROP VIEW IF EXISTS tokyo_staff;');
        await expect(db.exec('DROP VIEW tokyo_staff;')).rejects.toThrow('view "tokyo_staff" does not exist');
      });
      it('blocks a type change of a column that a view uses, until the view is dropped', async () => {
        await db.exec(`CREATE ${tokyo('id, name, branch')}`);
        await expect(db.exec('ALTER TABLE staff ALTER COLUMN branch TYPE varchar(20)')).rejects.toThrow('cannot alter type of a column used by a view or rule');
        await db.exec(`BEGIN; DROP VIEW tokyo_staff; ALTER TABLE staff ALTER COLUMN branch TYPE varchar(20); CREATE ${tokyo('id, name, branch')}; COMMIT;`);
        expect(await rowsOf('SELECT id FROM tokyo_staff ORDER BY id')).toEqual([{ id: 1 }, { id: 3 }]);
      });
      it('writes through the view: missing columns become NULL or the default, and rows outside the view stay', async () => {
        await db.exec(`CREATE ${tokyo('id, name, branch, joined_on')}`);
        await db.exec("INSERT INTO tokyo_staff VALUES (5, '恵比寿', '東京', '2027-01-04'); ALTER TABLE staff ALTER COLUMN salary SET DEFAULT 250000; INSERT INTO tokyo_staff VALUES (6, '林', '東京', '2027-01-04');");
        expect(await rowsOf('SELECT salary FROM staff WHERE id >= 5 ORDER BY id')).toEqual([{ salary: null }, { salary: 250000 }]);
        expect((await db.query("UPDATE tokyo_staff SET name = 'x' WHERE id = 2")).affectedRows).toBe(0);
        expect((await db.query('DELETE FROM tokyo_staff WHERE id = 4')).affectedRows).toBe(0);
        expect((await db.query('DELETE FROM tokyo_staff WHERE id = 5')).affectedRows).toBe(1);
      });
      it('is updatable only under the listed conditions', async () => {
        const views: [sql: string, answer: string][] = [
          ['SELECT id, name FROM staff WHERE id > 1', 'YES'],
          ['SELECT id FROM (SELECT id FROM staff) AS s', 'NO'],
          ['SELECT s.id FROM sales AS s JOIN staff AS st ON st.id = s.staff_id', 'NO'],
          ['WITH s AS (SELECT id FROM staff) SELECT id FROM s', 'NO'],
          ['SELECT DISTINCT branch FROM staff', 'NO'],
          ['SELECT branch FROM staff GROUP BY branch', 'NO'],
          ['SELECT 1 AS n FROM staff HAVING COUNT(*) > 1', 'NO'],
          ['SELECT id FROM staff LIMIT 10', 'NO'],
          ['SELECT id FROM staff OFFSET 1', 'NO'],
          ['SELECT id FROM staff UNION ALL SELECT id FROM sales', 'NO'],
          ['SELECT id FROM staff INTERSECT SELECT id FROM sales', 'NO'],
          ['SELECT id FROM staff EXCEPT SELECT id FROM sales', 'NO'],
          ['SELECT SUM(salary) AS total FROM staff', 'NO'],
          ['SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS n FROM staff', 'NO'],
          ['SELECT id, generate_series(1, 2) AS n FROM staff', 'NO'],
        ];
        for (const [sql, answer] of views) {
          await db.exec(`DROP VIEW IF EXISTS v; CREATE VIEW v AS ${sql};`);
          expect(await updatable('v'), sql).toBe(answer);
        }
        await db.exec('CREATE VIEW base AS SELECT id, name, salary * 12 AS yearly FROM staff; CREATE VIEW upper_view AS SELECT id, name FROM base;');
        expect(await updatable('upper_view')).toBe('YES');
        await expect(db.exec('UPDATE base SET yearly = 1 WHERE id = 1')).rejects.toThrow('cannot update column "yearly" of view "base"');
        expect((await db.query("UPDATE base SET name = '青木 花' WHERE id = 1")).affectedRows).toBe(1);
      });
      it('lets a row leave the view without CHECK OPTION, and stops INSERT and UPDATE with it', async () => {
        await db.exec(`CREATE ${tokyo('id, name, branch, joined_on')}`);
        await db.exec("UPDATE tokyo_staff SET branch = '大阪' WHERE id = 1");
        expect(await rowsOf('SELECT id FROM tokyo_staff')).toEqual([{ id: 3 }]);
        expect(await rowsOf("SELECT id FROM staff WHERE branch = '大阪' ORDER BY id")).toEqual([{ id: 1 }, { id: 2 }]);
        await db.exec(`DROP VIEW tokyo_staff; CREATE ${tokyo('id, name, branch, joined_on')} WITH CHECK OPTION`);
        await expect(db.exec("INSERT INTO tokyo_staff VALUES (5, '恵比寿', '大阪', '2027-01-04')")).rejects.toThrow('violates check option');
        await expect(db.exec("UPDATE tokyo_staff SET branch = '大阪' WHERE id = 3")).rejects.toThrow('violates check option');
      });
      it('stores the rows of a materialized view until REFRESH, with its own index, list and DROP', async () => {
        await db.exec(topic.sections.find(({ id }) => id === 'materialized-view')!.code);
        await expect(db.exec('DELETE FROM staff_totals')).rejects.toThrow('cannot change materialized view "staff_totals"');
        expect(await rowsOf('SELECT matviewname FROM pg_matviews')).toEqual([{ matviewname: 'staff_totals' }]);
        expect(await rowsOf("SELECT viewname FROM pg_views WHERE schemaname = 'public'")).toEqual([]);
        await expect(db.exec('REFRESH MATERIALIZED VIEW CONCURRENTLY staff_totals')).rejects.toThrow('concurrently');
        await db.exec('CREATE UNIQUE INDEX ON staff_totals (id); REFRESH MATERIALIZED VIEW CONCURRENTLY staff_totals;');
        expect(await rowsOf('SELECT total_amount FROM staff_totals WHERE id = 4')).toEqual([{ total_amount: 7000 }]);
        await expect(db.exec('DROP VIEW staff_totals')).rejects.toThrow('"staff_totals" is not a view');
        await db.exec('DROP MATERIALIZED VIEW staff_totals');
      });
      it('plans the view exactly like the query written without it', async () => {
        const { code, resultTable } = topic.sections.find(({ id }) => id === 'performance')!;
        await db.exec(code);
        const direct = await rowsOf("EXPLAIN (COSTS OFF) SELECT id, name, branch, joined_on FROM staff WHERE branch = '東京' AND id = 420");
        expect(direct.map((row) => [row['QUERY PLAN']])).toEqual(resultTable!.rows);
      });
      it('fixes the column list of SELECT * at creation, and adds the new column after OR REPLACE', async () => {
        const { code } = topic.mistakes.find(({ title }) => title.startsWith('SELECT *'))!;
        const columns = async () => Object.keys((await rowsOf('SELECT * FROM staff_all'))[0]);
        await db.exec(code!);
        expect(await columns()).toEqual(['id', 'name', 'branch', 'joined_on', 'salary']);
        await db.exec('CREATE OR REPLACE VIEW staff_all AS SELECT * FROM staff');
        expect((await columns()).at(-1)).toBe('email');
      });
      it('answers the FAQ: a view on a view needs CASCADE, ORDER BY is allowed inside, and CREATE TABLE AS stops following', async () => {
        await db.exec('CREATE VIEW base AS SELECT id, name FROM staff ORDER BY id DESC; CREATE VIEW names AS SELECT name FROM base;');
        await expect(db.exec('DROP VIEW base')).rejects.toThrow('cannot drop view base because other objects depend on it');
        await db.exec('DROP VIEW base CASCADE');
        expect(await rowsOf("SELECT viewname FROM pg_views WHERE schemaname = 'public'")).toEqual([]);
        await db.exec("CREATE TABLE copied AS SELECT id FROM staff; CREATE VIEW followed AS SELECT id FROM staff; INSERT INTO staff VALUES (5, '恵比寿', '東京', '2027-01-04', NULL);");
        expect(await rowsOf('SELECT (SELECT COUNT(*) FROM copied) AS copied, (SELECT COUNT(*) FROM followed) AS followed')).toEqual([{ copied: 4, followed: 5 }]);
      });
    }

    if (topic.slug === 'full-outer-join') {
      const rowsOf = async (sql: string) => (await db.query<Record<string, unknown>>(sql)).rows;
      const section = (id: string) => topic.sections.find((item) => item.id === id)!;

      it('gives the first result again with two LEFT JOINs and UNION ALL, with RIGHT JOIN and UNION, and with the tables swapped', async () => {
        const first = await rowsOf(topic.sections[0].code);
        expect(section('left-join-union').resultTable).toEqual(topic.sections[0].resultTable);
        expect(await rowsOf('SELECT a.id AS april_id, a.name AS april_name, m.id AS may_id, m.name AS may_name FROM april_members AS a LEFT JOIN may_members AS m ON a.id = m.id UNION SELECT a.id, a.name, m.id, m.name FROM april_members AS a RIGHT JOIN may_members AS m ON a.id = m.id ORDER BY april_id, may_id')).toEqual(first);
        expect(await rowsOf('SELECT a.id AS april_id, a.name AS april_name, m.id AS may_id, m.name AS may_name FROM may_members AS m FULL JOIN april_members AS a ON a.id = m.id ORDER BY COALESCE(a.id, m.id)')).toEqual(first);
      });
      it('keeps six rows when the filtered halves are joined with UNION ALL, where UNION keeps three', async () => {
        const both = (sql: string) => sql.replace(/a\.id AS april_id[\s\S]*? AS may_name/, 'a.id IS NOT NULL AS in_april, m.id IS NOT NULL AS in_may')
          .replace('SELECT a.id, a.name, m.id, m.name', 'SELECT a.id IS NOT NULL, m.id IS NOT NULL').replace('ORDER BY april_id, may_id', 'ORDER BY in_april, in_may');
        expect(await rowsOf(both(section('left-join-union').code))).toHaveLength(6);
        expect(await rowsOf(section('union-removes-rows').code)).toHaveLength(3);
      });
      it('lists the six members with UNION once the month is left out', async () => {
        expect(await rowsOf('SELECT id, name FROM april_members UNION SELECT id, name FROM may_members ORDER BY id')).toEqual(await rowsOf(topic.sections[1].code));
      });
      it('shows the row count of every join type in the comparison table', async () => {
        for (const [join, , count] of section('cross-join').table!.rows) {
          const on = join === 'CROSS JOIN' ? '' : ' ON a.id = m.id';
          expect(await rowsOf(`SELECT COUNT(*) FROM april_members AS a ${join} may_members AS m${on}`)).toEqual([{ count: Number(count) }]);
        }
      });
      it('drops the unplanned item with LEFT JOIN, and returns NULL without COALESCE', async () => {
        const code = section('use-cases').code;
        expect((await rowsOf(code.replace('FULL OUTER JOIN', 'LEFT JOIN'))).map((row) => row.item)).not.toContain('牛乳');
        expect((await rowsOf(code.replace('COALESCE(r.arrived, 0) - COALESCE(p.planned, 0)', 'r.arrived - p.planned'))).filter((row) => row.diff === null)).toHaveLength(2);
      });
      it('keeps both sides readable after USING, and merges the key for a third table', async () => {
        expect(await rowsOf('SELECT id, a.id AS a_id, m.id AS m_id FROM april_members AS a FULL OUTER JOIN may_members AS m USING (id) WHERE a.id IS NULL OR m.id IS NULL ORDER BY id'))
          .toEqual([{ id: 1, a_id: 1, m_id: null }, { id: 4, a_id: 4, m_id: null }, { id: 5, a_id: null, m_id: 5 }, { id: 6, a_id: null, m_id: 6 }]);
        expect(await rowsOf(topic.notes.find(({ title }) => title.startsWith('USING'))!.code!)).toEqual(await rowsOf(section('three-tables').code));
      });
      it('shows the third table as it is, and splits one member whichever single key is used', async () => {
        expect((await rowsOf('SELECT * FROM june_members ORDER BY id')).map((row) => Object.values(row).map(String))).toEqual(section('three-tables').table!.rows);
        const splitBy = async (key: string) => {
          const ids = (await rowsOf(section('three-tables').code.replace('COALESCE(a.id, m.id) = j.id', `${key} = j.id`))).map((row) => row.id);
          return ids.filter((id, index) => ids.indexOf(id) !== index);
        };
        expect([await splitBy('a.id'), await splitBy('m.id'), await splitBy('COALESCE(a.id, m.id)')]).toEqual([[5], [1], []]);
      });
      it('needs an equality in ON, and accepts more conditions after AND', async () => {
        const full = (on: string) => rowsOf(`SELECT a.id AS april_id, m.id AS may_id FROM april_members AS a FULL OUTER JOIN may_members AS m ON ${on}`);
        for (const on of ['a.id = m.id OR a.name = m.name', 'a.id < m.id', 'a.id IS NOT DISTINCT FROM m.id']) await expect(full(on)).rejects.toThrow('FULL JOIN is only supported with merge-joinable or hash-joinable join conditions');
        expect(await full('a.id = m.id AND a.id >= 3')).toHaveLength(7);
        expect(await rowsOf('SELECT a.id AS april_id, m.id AS may_id FROM april_members AS a LEFT JOIN may_members AS m ON a.id = m.id OR a.name = m.name UNION ALL SELECT a.id, m.id FROM may_members AS m LEFT JOIN april_members AS a ON a.id = m.id OR a.name = m.name WHERE a.id IS NULL')).toHaveLength(6);
      });
    }

    if (topic.slug === 'null') {
      const ids = async (where: string) => (await db.query<{ id: number }>(`SELECT id FROM answers WHERE ${where} ORDER BY id`)).rows.map(({ id }) => id);

      it('gives the same rows for the alternatives named in the text', async () => {
        expect(await ids('NOT (score = 5)')).toEqual(await ids('score <> 5'));
        expect(await ids('score IS DISTINCT FROM 5')).toEqual(await ids('score <> 5 OR score IS NULL'));
        expect(await ids("feedback IS NULL OR feedback = ''")).toEqual(await ids("NULLIF(feedback, '') IS NULL"));
        expect(await ids('score <> 0')).toEqual([1, 4]);
        expect(await ids('score <> 0 AND score <> NULL')).toEqual(await ids('score NOT IN (0, NULL)'));
        expect(await ids('score IS NOT NULL AND feedback IS NOT NULL')).toEqual([1, 2]);
        expect([await ids('score ISNULL'), await ids('score NOTNULL')]).toEqual([[3, 5], [1, 2, 4]]);
      });
      it('drops NULL from every range comparison', async () => {
        expect([await ids('score >= 3'), await ids('score < 3'), await ids('score BETWEEN 0 AND 5')]).toEqual([[1, 4], [2], [1, 2, 4]]);
      });
      it('keeps false and NULL with IS NOT TRUE, but only false with NOT', async () => {
        expect([await ids('NOT wants_reply'), await ids('wants_reply IS NOT TRUE')]).toEqual([[2, 4], [2, 3, 4]]);
        expect((await db.query('SELECT NULL::boolean IS TRUE AS a, NULL::boolean IS NOT TRUE AS b, NULL::boolean IS FALSE AS c, NULL::boolean IS NOT FALSE AS d')).rows).toEqual([{ a: false, b: true, c: false, d: true }]);
      });
      it('returns NULL from arithmetic, and from every aggregate except COUNT when all inputs are NULL', async () => {
        expect((await db.query('SELECT 1 - NULL AS a, NULL * 0 AS b, 10 / NULL AS c')).rows).toEqual([{ a: null, b: null, c: null }]);
        expect((await db.query('SELECT AVG(score), MAX(score), MIN(score), COUNT(score) FROM answers WHERE score IS NULL')).rows).toEqual([{ avg: null, max: null, min: null, count: 0 }]);
        expect((await db.query('SELECT COUNT(*) FROM answers WHERE score IS NULL')).rows).toEqual([{ count: 2 }]);
      });
      it('sorts NULL as the largest value by default', async () => {
        const order = async (by: string) => (await db.query<{ id: number }>(`SELECT id FROM answers ORDER BY ${by}, id`)).rows.map(({ id }) => id);
        expect([await order('score'), await order('score DESC'), await order('score NULLS FIRST')]).toEqual([[2, 4, 1, 3, 5], [3, 5, 1, 4, 2], [3, 5, 2, 4, 1]]);
      });
      it('treats NULLs as equal in DISTINCT and IS NOT DISTINCT FROM', async () => {
        expect((await db.query('SELECT DISTINCT score FROM answers')).rows).toHaveLength(4);
        expect((await db.query('SELECT NULL IS NOT DISTINCT FROM NULL AS both, 1 IS NOT DISTINCT FROM NULL AS one')).rows).toEqual([{ both: true, one: false }]);
      });
      it('shows the results described in the tips and the mistake', async () => {
        const [counted, checked] = topic.notes.slice(1).map(({ code }) => code!);
        expect((await db.query(counted)).rows).toEqual([{ id: 3, name: '中央', unanswered: 3 }, { id: 4, name: '千葉', unanswered: 1 }, { id: 5, name: '恵比寿', unanswered: 1 }]);
        expect((await db.exec(checked)).at(-1)!.rows).toEqual([{ score: 5 }, { score: null }]);
        expect((await db.exec(topic.mistakes[0].code!)).at(-1)!.rows).toEqual([{ id: 3, feedback: 'NULL', is_null: false }]);
      });
      it('accepts several NULLs in a UNIQUE column unless NULLS NOT DISTINCT is given', async () => {
        await db.exec('CREATE TABLE coupons (code text UNIQUE); INSERT INTO coupons VALUES (NULL), (NULL);');
        await db.exec('CREATE TABLE single_null (code text UNIQUE NULLS NOT DISTINCT); INSERT INTO single_null VALUES (NULL);');
        await expect(db.exec('INSERT INTO single_null VALUES (NULL)')).rejects.toThrow('duplicate key value');
      });
      it('has no NVL, IFNULL or ISNULL function', async () => {
        for (const name of ['NVL', 'IFNULL', 'ISNULL']) await expect(db.query(`SELECT ${name}(score, 0) FROM answers`)).rejects.toThrow('does not exist');
      });
    }

    if (topic.slug === 'distinct') {
      it('treats the parenthesized form like a plain column list and rejects DISTINCT in the middle of the list', async () => {
        expect((await db.query('SELECT DISTINCT (customer), item FROM orders')).rows).toHaveLength(5);
        await expect(db.exec('SELECT customer, DISTINCT item FROM orders')).rejects.toThrow('syntax error');
        expect((await db.query('SELECT customer FROM orders GROUP BY customer')).rows).toHaveLength(3);
      });
      it('counts pairs the same way with a row value and a subquery, while joined text loses the NULL rows', async () => {
        const pairs = async (sql: string) => (await db.query<{ pairs: number }>(sql)).rows[0].pairs;
        expect(await pairs('SELECT COUNT(DISTINCT (customer, item)) AS pairs FROM orders')).toBe(5);
        expect(await pairs('SELECT COUNT(*) AS pairs FROM (SELECT DISTINCT customer, item FROM orders) AS distinct_pairs')).toBe(5);
        expect(await pairs('SELECT COUNT(DISTINCT customer || item) AS pairs FROM orders')).toBe(3);
      });
      it('plans DISTINCT and GROUP BY alike, and rejects DISTINCT with OVER, as the FAQ says', async () => {
        const plan = async (sql: string) => (await db.query<{ 'QUERY PLAN': string }>(`EXPLAIN ${sql}`)).rows.map((row) => row['QUERY PLAN']);
        const distinct = await plan('SELECT DISTINCT customer FROM orders');
        expect(distinct[0]).toContain('HashAggregate');
        expect(await plan('SELECT customer FROM orders GROUP BY customer')).toEqual(distinct);
        await expect(db.exec('SELECT customer, COUNT(DISTINCT item) OVER (PARTITION BY customer) FROM orders')).rejects.toThrow('DISTINCT is not implemented for window functions');
        const kinds = await db.query('SELECT id, kinds FROM orders JOIN (SELECT customer, COUNT(DISTINCT item) AS kinds FROM orders GROUP BY customer) AS counts USING (customer) ORDER BY id');
        expect(kinds.rows).toEqual([[1, 2], [2, 1], [3, 2], [4, 2], [5, 0], [6, 1]].map(([id, count]) => ({ id, kinds: count })));
        expect((await db.query('SELECT customer FROM orders UNION SELECT name FROM customers')).rows).toHaveLength(4);
      });
      it('repeats customers in the join, and adds up the points once each through EXISTS', async () => {
        const joined = await db.query<{ name: string }>('SELECT name FROM customers JOIN orders ON orders.customer = customers.name');
        expect(joined.rows.map((row) => row.name).sort()).toEqual(['中央', '北野', '北野', '青木', '青木', '青木']);
        expect((await db.query('SELECT SUM(points) AS total FROM customers WHERE EXISTS (SELECT 1 FROM orders WHERE orders.customer = customers.name)')).rows).toEqual([{ total: 250 }]);
        // 節の中に示した customers の表。
        const shown = topic.sections.find((section) => section.id === 'join')!.table!.rows;
        const customers = await db.query<{ name: string; points: number }>('SELECT * FROM customers');
        expect(customers.rows.map((row) => [row.name, String(row.points)])).toEqual(shown);
      });
      it('takes two rows for each customer with rn <= 2, and runs every suggested fix', async () => {
        const latest = topic.sections.find((section) => section.code.includes('ROW_NUMBER') && section.code.includes('rn = 1'))!.code;
        expect((await db.query<{ id: number }>(latest.replace('rn = 1', 'rn <= 2'))).rows.map((row) => row.id).sort()).toEqual([1, 2, 4, 5, 6].sort());
        for (const [, , fix] of topic.sections.find((section) => section.id === 'not-working')!.table!.rows) expect((await db.query(`${fix} FROM orders`)).rows.length).toBeLessThan(6);
      });
      it('leaves one of each identical row through ctid', async () => {
        const remaining = (await db.exec(topic.notes.find((note) => note.code!.includes('ctid'))!.code!)).at(-1)!;
        expect(remaining.rows).toHaveLength(5);
        expect((await db.query('SELECT 1 FROM orders')).rows).toHaveLength(6);
      });
    }

    if (topic.slug === 'alter-table') {
      it('reports the errors quoted in the mistakes', async () => {
        await expect(db.exec('ALTER TABLE members MODIFY plan varchar(20);')).rejects.toThrow('syntax error at or near "MODIFY"');
        await expect(db.exec('ALTER TABLE members CHANGE name full_name text;')).rejects.toThrow('syntax error at or near "CHANGE"');
        await expect(db.exec('ALTER TABLE members ADD (phone text, kana text);')).rejects.toThrow('syntax error at or near "("');
        await expect(db.exec('ALTER TABLE members RENAME COLUMN name TO full_name, ADD COLUMN phone text;')).rejects.toThrow('syntax error at or near ","');
        await db.exec('ALTER TABLE members ADD COLUMN phone text, ADD COLUMN kana text;');
      });
      it('leaves the table unchanged when a type change or a combined statement fails', async () => {
        await expect(db.exec('ALTER TABLE members ALTER COLUMN plan TYPE integer USING plan::integer;')).rejects.toThrow('invalid input syntax for type integer: "free"');
        await expect(db.exec('ALTER TABLE members ALTER COLUMN plan TYPE varchar(3);')).rejects.toThrow('value too long');
        await expect(db.exec('ALTER TABLE members ADD COLUMN phone text, ALTER COLUMN email SET NOT NULL;')).rejects.toThrow('contains null values');
        expect((await db.query("SELECT column_name, character_maximum_length FROM information_schema.columns WHERE table_name = 'members' AND column_name IN ('plan', 'phone')")).rows).toEqual([{ column_name: 'plan', character_maximum_length: 10 }]);
      });
      it('drops NOT NULL and DEFAULT, and a column without a default becomes NULL again', async () => {
        await db.exec("ALTER TABLE members ALTER COLUMN plan SET NOT NULL, ALTER COLUMN plan SET DEFAULT 'free'; ALTER TABLE members ALTER COLUMN plan DROP NOT NULL, ALTER COLUMN plan DROP DEFAULT; INSERT INTO members (id, name) VALUES (4, '大和');");
        expect((await db.query('SELECT plan FROM members WHERE id = 4')).rows).toEqual([{ plan: null }]);
      });
      it('rejects a foreign key or unique constraint that existing rows violate, and adds a primary key', async () => {
        await db.exec("CREATE TABLE plans (code varchar(10) PRIMARY KEY); INSERT INTO plans VALUES ('free'), ('pro');");
        await expect(db.exec('ALTER TABLE members ADD CONSTRAINT members_plan_fkey FOREIGN KEY (plan) REFERENCES plans (code);')).rejects.toThrow('violates foreign key constraint "members_plan_fkey"');
        await db.exec("UPDATE members SET plan = 'free' WHERE id = 3;");
        await expect(db.exec('ALTER TABLE members ADD CONSTRAINT members_plan_key UNIQUE (plan);')).rejects.toThrow('could not create unique index');
        await db.exec('ALTER TABLE members DROP CONSTRAINT members_pkey; ALTER TABLE members ADD PRIMARY KEY (id);');
        expect((await db.query("SELECT conname FROM pg_constraint WHERE conrelid = 'members'::regclass")).rows).toEqual([{ conname: 'members_pkey' }]);
      });
      it('refuses to drop a column used by a view unless CASCADE is given, and drops its own constraint with it', async () => {
        await db.exec('CREATE VIEW member_plans AS SELECT id, plan FROM members; ALTER TABLE members ADD CONSTRAINT members_email_key UNIQUE (email);');
        await expect(db.exec('ALTER TABLE members DROP COLUMN plan;')).rejects.toThrow('cannot drop column plan of table members because other objects depend on it');
        await db.exec('ALTER TABLE members DROP COLUMN plan CASCADE; ALTER TABLE members DROP COLUMN email;');
        expect((await db.query("SELECT COUNT(*) FROM information_schema.views WHERE table_name = 'member_plans'")).rows).toEqual([{ count: 0 }]);
        expect((await db.query("SELECT conname FROM pg_constraint WHERE conrelid = 'members'::regclass")).rows).toEqual([{ conname: 'members_pkey' }]);
      });
      it('restores a dropped column on ROLLBACK and keeps an existing column with IF NOT EXISTS', async () => {
        await db.exec('BEGIN; ALTER TABLE members DROP COLUMN email; ROLLBACK;');
        expect((await db.query('SELECT email FROM members WHERE id = 1')).rows).toEqual([{ email: 'aoki@example.com' }]);
        await db.exec('ALTER TABLE members ADD COLUMN IF NOT EXISTS email integer;');
        expect((await db.query("SELECT data_type FROM information_schema.columns WHERE table_name = 'members' AND column_name = 'email'")).rows).toEqual([{ data_type: 'text' }]);
      });
    }

    if (topic.slug === 'inner-join') {
      it('shows the addresses table as stored and backs the row counts quoted in the text', async () => {
        const addresses = await db.query<{ customer_id: number; city: string }>('SELECT * FROM addresses ORDER BY customer_id');
        const shown = topic.sections.find((section) => section.code.includes('INNER JOIN addresses\n  ON'))!.table!;
        expect(addresses.rows.map((row) => [String(row.customer_id), row.city])).toEqual(shown.rows);
        expect((await db.query('SELECT COUNT(*) FROM customers, orders')).rows).toEqual([{ count: 9 }]);
        expect((await db.query('SELECT 1 FROM customers LEFT JOIN orders ON customers.id = orders.customer_id AND orders.amount >= 10000')).rows).toHaveLength(3);
        expect((await db.query('SELECT 1 FROM customers LEFT JOIN orders ON customers.id = orders.customer_id WHERE orders.amount >= 10000')).rows).toHaveLength(2);
        expect((await db.query('SELECT * FROM orders INNER JOIN addresses ON orders.customer_id = addresses.customer_id')).fields.map((field) => field.name))
          .toEqual(['id', 'customer_id', 'amount', 'customer_id', 'city']);
        await expect(db.exec('SELECT * FROM customers INNER JOIN orders USING (customer_id)')).rejects.toThrow('does not exist');
        await expect(db.exec('SELECT * FROM customers WHERE customers.id = 1 INNER JOIN orders ON customers.id = orders.customer_id')).rejects.toThrow('syntax error');
      });
    }

    if (topic.slug === 'having') {
      it('verifies the FAQ about HAVING without GROUP BY', async () => {
        expect((await db.query('SELECT COUNT(*) FROM employees HAVING COUNT(*) >= 5')).rows).toEqual([{ count: 5 }]);
        expect((await db.query('SELECT COUNT(*) FROM employees HAVING COUNT(*) >= 6')).rows).toEqual([]);
      });
    }
  });
}
