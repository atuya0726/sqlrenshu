import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { textParsers } from '../lib/textParsers';
import type { PGlite } from '@electric-sql/pglite';
import { createDatabase } from '../lib/createDatabase';
import { questions } from './catalog';
import { explainStateError, gradeResult } from '../lib/grader';
import { extraTopicSlugs } from '../lib/categories';

// src/questions/topics/ に置いた追加カテゴリ（1カテゴリ6問以上、章末・まとめ問題つき）。
const extraCategories = [...new Set(questions.map((question) => question.category as string))].filter((category) => extraTopicSlugs.includes(category));
const extraQuestionCount = questions.filter((question) => extraCategories.includes(question.category)).length;

describe('question catalog', () => {
  let db: PGlite;
  beforeAll(async () => { db = await createDatabase({ parsers: textParsers }); });
  afterAll(async () => { await db.close(); });

  it('contains 178 unique questions with the intended chapter sizes', () => {
    expect(questions).toHaveLength(178 + extraQuestionCount);
    expect(new Set(questions.map((question) => question.id)).size).toBe(178 + extraQuestionCount);
    for (const category of extraCategories) expect(questions.filter((question) => question.category === category).length, category).toBeGreaterThanOrEqual(6);
    for (const [category, count] of Object.entries({ select: 9, 'order-by': 9, where: 14, 'group-by': 15, having: 8, case: 9, coalesce: 10, with: 6, union: 6, 'date-filter': 6, 'date-trunc': 6, 'string-functions': 6, exists: 6, 'intersect-except': 6, like: 8, insert: 8, update: 8, delete: 8, join: 11, subquery: 8, 'window-functions': 11, lateral: 6, 'create-index': 8 })) {
      expect(questions.filter((question) => question.category === category), category).toHaveLength(count);
    }
  });

  it('ends each revised chapter with progressively harder reviews and explicit requirements', () => {
    for (const category of ['group-by', 'having', 'case', 'coalesce', 'join', 'subquery', 'with', 'union', 'date-filter', 'date-trunc', 'string-functions', 'exists', 'intersect-except', 'like', 'insert', 'update', 'delete', 'window-functions', ...extraCategories]) {
      const chapter = questions.filter((question) => question.category === category);
      const [review, cumulative] = chapter.slice(-2);
      expect(review.tags.at(-1)).toBe('chapter review');
      expect(cumulative.tags.at(-1)).toBe('cumulative review');
      expect(review.level).toBeGreaterThan(chapter[0].level);
      expect(cumulative.level).toBeGreaterThan(review.level);
      expect(review.requirements!.length).toBeGreaterThan(1);
      expect(cumulative.requirements!.length).toBeGreaterThan(1);
    }
  });

  const caseMistakes = [
    { id: 'case-01', label: 'excludes the exact threshold', change: (sql: string) => sql.replace('>= 350000', '> 350000') },
    { id: 'case-02', label: 'checks the lower threshold first', change: (sql: string) => sql.replace("WHEN salary >= 400000 THEN '高'\n    WHEN salary >= 350000 THEN '中'", "WHEN salary >= 350000 THEN '中'\n    WHEN salary >= 400000 THEN '高'") },
    { id: 'case-04', label: 'compares NULL with equals', change: (sql: string) => sql.replace('salary IS NULL', 'salary = NULL') },
    { id: 'case-07', label: 'counts both ones and zeros', change: (sql: string) => sql.replace('SUM(CASE', 'COUNT(CASE') },
    { id: 'case-07', label: 'removes the zero-count department', change: (sql: string) => sql.replace('GROUP BY department', 'WHERE salary >= 350000\nGROUP BY department') },
    { id: 'case-09', label: 'includes inactive employees', change: (sql: string) => sql.replace('WHERE active = true', '') },
  ];
  for (const mistake of caseMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
      await db.exec(question.setupSql);
      const sql = mistake.change(question.solutionSql);
      expect(sql).not.toBe(question.solutionSql);
      const result = (await db.exec(sql)).at(-1)!;
      const actual = { columns: result.fields.map((field) => field.name), rows: result.rows as Record<string, unknown>[] };
      expect(gradeResult(actual, question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  const coalesceMistakes = [
    { id: 'coalesce-01', label: 'treats zero as missing', change: (sql: string) => sql.replace('bonus IS NULL', 'bonus = 0') },
    { id: 'coalesce-02', label: 'drops a known zero', change: (sql: string) => sql.replace('bonus IS NOT NULL', 'bonus > 0') },
    { id: 'coalesce-03', label: 'confuses empty strings and NULL', change: (sql: string) => sql.replace("nickname = ''", 'nickname IS NULL') },
    { id: 'coalesce-05', label: 'reverses fallback priority', change: (sql: string) => sql.replace('nickname, name', 'name, nickname') },
    { id: 'coalesce-05', label: 'replaces an empty string', change: (sql: string) => sql.replace('COALESCE(nickname,', "COALESCE(NULLIF(nickname, ''),") },
    { id: 'coalesce-07', label: 'averages before replacing NULL', change: (sql: string) => sql.replace('AVG(COALESCE(bonus, 0))', 'COALESCE(AVG(bonus), 0) AS avg') },
    { id: 'coalesce-10', label: 'drops missing salaries before averaging', change: (sql: string) => sql.replace(' OR salary IS NULL', '') },
  ];
  for (const mistake of coalesceMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
      await db.exec(question.setupSql);
      const sql = mistake.change(question.solutionSql);
      expect(sql).not.toBe(question.solutionSql);
      const result = (await db.exec(sql)).at(-1)!;
      const actual = { columns: result.fields.map((field) => field.name), rows: result.rows as Record<string, unknown>[] };
      expect(gradeResult(actual, question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  const nullMistakes = [
    { id: 'null-01', label: 'compares NULL with equals', change: (sql: string) => sql.replace('IS NULL', '= NULL') },
    { id: 'null-02', label: 'keeps the unfinished tasks', change: (sql: string) => sql.replace('IS NOT NULL', 'IS NULL') },
    { id: 'null-03', label: 'drops the rows whose assignee is NULL', change: (sql: string) => sql.replace('\n   OR assignee IS NULL', '') },
    { id: 'null-04', label: 'subtracts NULL', change: (sql: string) => sql.replace('COALESCE(spent, 0)', 'spent') },
    { id: 'null-04', label: 'replaces the whole subtraction', change: (sql: string) => sql.replace('estimate - COALESCE(spent, 0)', 'COALESCE(estimate - spent, 0)') },
    { id: 'null-04', label: 'treats a missing estimate as zero', change: (sql: string) => sql.replace('estimate -', 'COALESCE(estimate, 0) -') },
    { id: 'null-05', label: 'counts every row as finished', change: (sql: string) => sql.replace('COUNT(finished_on) AS finished', 'COUNT(*) AS finished') },
    { id: 'null-06', label: 'puts NULL first', change: (sql: string) => sql.replace(' NULLS LAST', '') },
    { id: 'null-07', label: 'forgets the parentheses around OR', change: (sql: string) => sql.replace("(assignee <> '青木' OR assignee IS NULL)", "assignee <> '青木' OR assignee IS NULL") },
    { id: 'null-07', label: 'drops the rows whose assignee is NULL', change: (sql: string) => sql.replace(' OR assignee IS NULL', '') },
    { id: 'null-07', label: 'keeps the initial SQL', change: (_sql: string) => questions.find((q) => q.id === 'null-07')!.starterSql! },
    { id: 'null-08', label: 'includes finished tasks', change: (sql: string) => sql.replace('WHERE finished_on IS NULL\n', '') },
    { id: 'null-08', label: 'drops the group without an assignee', change: (sql: string) => sql.replace('finished_on IS NULL', 'finished_on IS NULL AND assignee IS NOT NULL') },
    { id: 'null-08', label: 'puts the NULL total first', change: (sql: string) => sql.replace(' NULLS LAST', '') },
  ];
  for (const mistake of nullMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      const sql = mistake.change(question.solutionSql);
      expect(sql).not.toBe(question.solutionSql);
      const actual = await runForGrading(question, sql);
      expect(gradeResult(actual, question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  const withMistakes = [
    { id: 'with-02', label: 'excludes the exact total threshold', change: (sql: string) => sql.replace('sum >= 650000', 'sum > 650000') },
    { id: 'with-04', label: 'aggregates the source instead of the previous CTE', change: (sql: string) => sql.replace('FROM known_salary', 'FROM employees') },
    { id: 'with-05', label: 'uses the wrong total threshold', change: (sql: string) => sql.replace('sum >= 700000', 'sum >= 650000') },
    { id: 'with-06', label: 'includes inactive employees', change: (sql: string) => sql.replace('WHERE active = true', '') },
    { id: 'with-06', label: 'reverses the total order', change: (sql: string) => sql.replace('sum DESC', 'sum ASC') },
  ];
  for (const mistake of withMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
      await db.exec(question.setupSql);
      const result = (await db.exec(mistake.change(question.solutionSql))).at(-1)!;
      const actual = { columns: result.fields.map((field) => field.name), rows: result.rows as Record<string, unknown>[] };
      expect(gradeResult(actual, question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  const unionMistakes = [
    { id: 'union-01', label: 'removes duplicate measurements', change: (sql: string) => sql.replace('UNION ALL', 'UNION') },
    { id: 'union-02', label: 'keeps duplicate measurements', change: (sql: string) => sql.replace('UNION', 'UNION ALL') },
    { id: 'union-04', label: 'reverses the score order', change: (sql: string) => sql.replace('score DESC', 'score ASC') },
    { id: 'union-05', label: 'keeps duplicate combinations', change: (sql: string) => sql.replace('UNION', 'UNION ALL') },
    { id: 'union-06', label: 'merges distinct people with the same salary', change: (sql: string) => sql.replace('UNION ALL', 'UNION') },
    { id: 'union-06', label: 'includes inactive people from the second table', change: (sql: string) => sql.replace('FROM contractors\n  WHERE active = true', 'FROM contractors') },
  ];
  for (const mistake of unionMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
      await db.exec(question.setupSql);
      const result = (await db.exec(mistake.change(question.solutionSql))).at(-1)!;
      const actual = { columns: result.fields.map((field) => field.name), rows: result.rows as Record<string, unknown>[] };
      expect(gradeResult(actual, question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  it('union-03: mismatched positions and column counts produce errors', async () => {
    const question = questions.find((question) => question.id === 'union-03')!;
    await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
    await db.exec(question.setupSql);
    await expect(db.exec(question.starterSql!)).rejects.toThrow();
    await expect(db.exec('SELECT score, name FROM morning_results UNION ALL SELECT score FROM evening_results')).rejects.toThrow();
  });

  const dateMistakes = [
    { id: 'date-filter-01', label: 'filters order dates instead of delivery dates', change: (sql: string) => sql.replace('delivery_on =', 'ordered_at =') },
    { id: 'date-filter-02', label: 'excludes the first delivery date', change: (sql: string) => sql.replace('delivery_on >=', 'delivery_on >') },
    { id: 'date-filter-03', label: 'selects only midnight', change: (sql: string) => sql.replace('ordered_at >=', 'ordered_at =') },
    { id: 'date-filter-04', label: 'includes the next month boundary', change: (sql: string) => sql.replace('ordered_at <', 'ordered_at <=') },
    { id: 'date-filter-04', label: 'drops the fractional last second', change: (sql: string) => sql.replace("ordered_at < TIMESTAMP '2026-10-01 00:00:00'", "ordered_at <= TIMESTAMP '2026-09-30 23:59:59'") },
    { id: 'date-filter-04', label: 'includes unknown order dates', change: (sql: string) => sql.replace("TIMESTAMP '2026-10-01 00:00:00';", "TIMESTAMP '2026-10-01 00:00:00' OR ordered_at IS NULL;") },
    { id: 'date-filter-05', label: 'keeps the incorrect initial date range', change: (_sql: string) => questions.find((q) => q.id === 'date-filter-05')!.starterSql! },
    { id: 'date-filter-06', label: 'excludes the first day of the period', change: (sql: string) => sql.replace('ordered_on >=', 'ordered_on >') },
    { id: 'date-filter-06', label: 'includes the next period', change: (sql: string) => sql.replace('ordered_on <', 'ordered_on <=') },
    { id: 'date-filter-06', label: 'includes cancelled orders', change: (sql: string) => sql.replace("    AND status = 'paid'", '') },
  ];
  for (const mistake of dateMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
      await db.exec(question.setupSql);
      const result = (await db.exec(mistake.change(question.solutionSql))).at(-1)!;
      const actual = { columns: result.fields.map((field) => field.name), rows: result.rows as Record<string, unknown>[] };
      expect(gradeResult(actual, question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  const monthlyMistakes = [
    { id: 'date-trunc-01', label: 'truncates to days instead of months', change: (sql: string) => sql.replace("'month'", "'day'") },
    { id: 'date-trunc-02', label: 'merges the same month across years', change: (sql: string) => sql.replaceAll("DATE_TRUNC('month', ordered_at)", "MAKE_DATE(2000, EXTRACT(MONTH FROM ordered_at)::integer, 1)::timestamp").replace('::timestamp, COUNT(*)', '::timestamp AS date_trunc, COUNT(*)') },
    { id: 'date-trunc-03', label: 'counts orders instead of summing money', change: (sql: string) => sql.replace('SUM(amount)', 'COUNT(*) AS sum') },
    { id: 'date-trunc-04', label: 'includes the next period boundary', change: (sql: string) => sql.replace('ordered_at <', 'ordered_at <=') },
    { id: 'date-trunc-04', label: 'reverses chronological month order', change: (sql: string) => sql.replace("ORDER BY DATE_TRUNC('month', ordered_at);", "ORDER BY DATE_TRUNC('month', ordered_at) DESC;") },
    { id: 'date-trunc-05', label: 'groups by each original timestamp', change: (_sql: string) => questions.find((q) => q.id === 'date-trunc-05')!.starterSql! },
    { id: 'date-trunc-06', label: 'includes cancelled orders', change: (sql: string) => sql.replace("    AND status = 'paid'", '') },
    { id: 'date-trunc-06', label: 'excludes the first midnight', change: (sql: string) => sql.replace('ordered_at >=', 'ordered_at >') },
    { id: 'date-trunc-06', label: 'includes the next month midnight', change: (sql: string) => sql.replace('ordered_at <', 'ordered_at <=') },
    { id: 'date-trunc-06', label: 'drops a month exactly at the minimum total', change: (sql: string) => sql.replace('SUM(amount) >= 5000', 'SUM(amount) > 5000') },
  ];
  for (const mistake of monthlyMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
      await db.exec(question.setupSql);
      const result = (await db.exec(mistake.change(question.solutionSql))).at(-1)!;
      const actual = { columns: result.fields.map((field) => field.name), rows: result.rows as Record<string, unknown>[] };
      expect(gradeResult(actual, question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  const stringMistakes = [
    { id: 'string-functions-01', label: 'treats CONCAT like nullable concatenation', change: (sql: string) => sql.replace('CONCAT(last_name, first_name)', '(last_name || first_name) AS concat') },
    { id: 'string-functions-02', label: 'starts the substring one character late', change: (sql: string) => sql.replace('FROM 1 FOR 2', 'FROM 2 FOR 2') },
    { id: 'string-functions-03', label: 'removes internal spaces as well', change: (sql: string) => sql.replace('TRIM(product_code)', "REPLACE(product_code, ' ', '') AS btrim") },
    { id: 'string-functions-04', label: 'removes only the first hyphen', change: (sql: string) => sql.replace("REPLACE(product_code, '-', '')", "REGEXP_REPLACE(product_code, '-', '') AS replace") },
    { id: 'string-functions-05', label: 'cuts the prefix before trimming', change: (sql: string) => sql.replace("REPLACE(TRIM(product_code), '-', '')", "REPLACE(product_code, '-', '')") },
    { id: 'string-functions-06', label: 'groups by the unprocessed name', change: (sql: string) => sql.replace("GROUP BY REPLACE(TRIM(customers.name), '-', '')", 'GROUP BY customers.name') },
    { id: 'string-functions-06', label: 'includes cancelled orders', change: (sql: string) => sql.replace("WHERE orders.status = 'paid'", '') },
  ];
  for (const mistake of stringMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
      await db.exec(question.setupSql);
      const result = (await db.exec(mistake.change(question.solutionSql))).at(-1)!;
      const actual = { columns: result.fields.map((field) => field.name), rows: result.rows as Record<string, unknown>[] };
      expect(gradeResult(actual, question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  const existsMistakes = [
    { id: 'exists-02', label: 'omits the correlation condition', change: (sql: string) => sql.replace('  WHERE orders.customer_id = customers.id', '') },
    { id: 'exists-02', label: 'uses COUNT inside EXISTS', change: (sql: string) => sql.replace('SELECT 1', 'SELECT COUNT(*)') },
    { id: 'exists-03', label: 'accepts any order instead of a paid one', change: (sql: string) => sql.replace("    AND orders.status = 'paid'", '') },
    { id: 'exists-04', label: 'uses NOT IN with a NULL candidate', change: (_sql: string) => 'SELECT * FROM customers WHERE id NOT IN (SELECT customer_id FROM orders);' },
    { id: 'exists-04', label: 'tests absence of paid orders instead of all orders', change: (sql: string) => sql.replace('orders.customer_id = customers.id', "orders.customer_id = customers.id AND orders.status = 'paid'") },
    { id: 'exists-05', label: 'overlooks a separate cancelled order', change: (_sql: string) => questions.find((q) => q.id === 'exists-05')!.starterSql! },
    { id: 'exists-06', label: 'drops the first midnight from the paid period', change: (sql: string) => sql.replace('orders.ordered_on >=', 'orders.ordered_on >') },
    { id: 'exists-06', label: 'includes a cancellation at the next period boundary', change: (sql: string) => sql.replace("orders.ordered_on < DATE '2026-03-01'", "orders.ordered_on <= DATE '2026-03-01'") },
    { id: 'exists-06', label: 'ignores February cancellations', change: (sql: string) => sql.replace("orders.ordered_on < DATE '2026-03-01'", "orders.ordered_on < DATE '2026-02-01'") },
    { id: 'exists-06', label: 'omits the outer region condition', change: (sql: string) => sql.replace("region = '東'\n  AND ", '') },
  ];
  for (const mistake of existsMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
      await db.exec(question.setupSql);
      const result = (await db.exec(mistake.change(question.solutionSql))).at(-1)!;
      const actual = { columns: result.fields.map((field) => field.name), rows: result.rows as Record<string, unknown>[] };
      expect(gradeResult(actual, question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  const setOperationMistakes = [
    { id: 'intersect-except-01', label: 'combines rather than intersects the results', change: (sql: string) => sql.replace('INTERSECT', 'UNION') },
    { id: 'intersect-except-01', label: 'removes unknown IDs from the comparison', change: (sql: string) => sql.replace('FROM store_purchases', 'FROM store_purchases WHERE customer_id IS NOT NULL') },
    { id: 'intersect-except-02', label: 'reverses the difference direction', change: (sql: string) => sql.replace('store_purchases', 'comparison_temp').replace('online_purchases', 'store_purchases').replace('comparison_temp', 'online_purchases') },
    { id: 'intersect-except-03', label: 'removes duplicate common rows', change: (sql: string) => sql.replace('INTERSECT ALL', 'INTERSECT') },
    { id: 'intersect-except-04', label: 'removes matching values instead of subtracting their counts', change: (sql: string) => sql.replace('EXCEPT ALL', 'EXCEPT') },
    { id: 'intersect-except-05', label: 'reverses the requested order', change: (sql: string) => sql.replace('ORDER BY customer_id;', 'ORDER BY customer_id DESC;') },
    { id: 'intersect-except-06', label: 'keeps repeated common IDs and duplicates customers', change: (sql: string) => sql.replace('INTERSECT', 'INTERSECT ALL') },
    { id: 'intersect-except-06', label: 'includes cancelled purchases in January', change: (sql: string) => sql.replace("WHERE status = 'paid'", 'WHERE true') },
    { id: 'intersect-except-06', label: 'includes the March boundary in February', change: (sql: string) => sql.replace("ordered_on < DATE '2026-03-01'", "ordered_on <= DATE '2026-03-01'") },
  ];
  for (const mistake of setOperationMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
      await db.exec(question.setupSql);
      const result = (await db.exec(mistake.change(question.solutionSql))).at(-1)!;
      const actual = { columns: result.fields.map((field) => field.name), rows: result.rows as Record<string, unknown>[] };
      expect(gradeResult(actual, question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  // INSERT・UPDATE・DELETEの問題はアプリと同じく、ユーザーSQLの実行後にstateQueryを実行した結果を採点する。
  async function runForGrading(question: (typeof questions)[number], sql: string) {
    await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
    await db.exec(question.setupSql);
    const executed = (await db.exec(sql)).at(-1)!;
    const result = question.grading.mode === 'table-state' && question.grading.stateQuery
      ? (await db.exec(question.grading.stateQuery)).at(-1)!
      : executed;
    return { columns: result.fields.map((field) => field.name), rows: result.rows as Record<string, unknown>[] };
  }

  const dmlMistakes = [
    { id: 'like-01', label: 'omits the trailing wildcard', change: (sql: string) => sql.replace("'ボールペン%'", "'ボールペン'") },
    { id: 'like-02', label: 'matches only the prefix', change: (sql: string) => sql.replace("'%ペン%'", "'ペン%'") },
    { id: 'like-03', label: 'fixes the length at one character', change: (sql: string) => sql.replace("'NOTE-__'", "'NOTE-_'") },
    { id: 'like-04', label: 'does not escape the underscore', change: (sql: string) => sql.replace('SALE\\_10', 'SALE_10') },
    { id: 'like-05', label: 'uses case-sensitive LIKE', change: (sql: string) => sql.replace('ILIKE', 'LIKE') },
    { id: 'like-06', label: 'drops the parentheses around OR', change: (sql: string) => sql.replace("(name LIKE '%ペン%' OR name LIKE 'ノート%')", "name LIKE '%ペン%' OR name LIKE 'ノート%'") },
    { id: 'like-06', label: 'excludes the price boundary', change: (sql: string) => sql.replace('price >= 150', 'price > 150') },
    { id: 'insert-02', label: 'sets the stock explicitly', change: (sql: string) => sql.replace('(id, name, price)', '(id, name, price, stock)').replace('150)', '150, 30)') },
    { id: 'insert-04', label: 'loses the incoming stock values', change: (sql: string) => sql.replace('price, stock\nFROM', 'price, 0\nFROM') },
    { id: 'insert-05', label: 'uses the loose price threshold', change: (sql: string) => sql.replace('price >= 150', 'price >= 100') },
    { id: 'insert-06', label: 'ignores the stock condition', change: (sql: string) => sql.replace('  AND stock >= 1', '') },
    { id: 'update-01', label: 'updates a different row', change: (sql: string) => sql.replace('id = 2', 'id = 1') },
    { id: 'update-03', label: 'overwrites with a constant instead of subtracting', change: (sql: string) => sql.replace('stock - 1', '1') },
    { id: 'update-04', label: 'omits WHERE and updates every row', change: (sql: string) => sql.replace('WHERE stock = 0', '') },
    { id: 'update-05', label: 'uses AND instead of OR', change: (sql: string) => sql.replace(' OR ', ' AND ') },
    { id: 'update-06', label: 'uses the wrong discount ratio', change: (sql: string) => sql.replace('price * 9 / 10', 'price * 8 / 10') },
    { id: 'update-06', label: 'updates out-of-stock rows too', change: (sql: string) => sql.replace('WHERE stock >= 1', '') },
    { id: 'delete-01', label: 'omits WHERE and deletes every row', change: (sql: string) => sql.replace('WHERE id = 3', '') },
    { id: 'delete-03', label: 'uses AND instead of OR', change: (sql: string) => sql.replace(' OR ', ' AND ') },
    { id: 'delete-05', label: 'uses OR instead of AND', change: (sql: string) => sql.replace('\n  AND id IN', '\n  OR id IN') },
    { id: 'delete-06', label: 'deletes discontinued rows too', change: (sql: string) => sql.replace('NOT EXISTS', 'EXISTS') },
  ];
  for (const mistake of dmlMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      const sql = mistake.change(question.solutionSql);
      expect(sql).not.toBe(question.solutionSql);
      const actual = await runForGrading(question, sql);
      expect(gradeResult(actual, question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  // 初級の追加問題（beginnerExtras.ts）。初期SQLの誤りとは別の、起こりやすい誤りを確かめる。
  const beginnerMistakes: { id: string; label: string; change: (sql: string) => string }[] = [
    { id: 'select-07', label: 'adds instead of multiplying', change: (sql) => sql.replace('price * stock', 'price + stock') },
    { id: 'select-09', label: 'removes duplicates of the genre only', change: (sql) => sql.replace('DISTINCT genre', 'DISTINCT ON (genre) genre') },
    { id: 'order-by-08', label: 'takes the most expensive book', change: (sql) => sql.replace('ASC', 'DESC') },
    { id: 'order-by-09', label: 'sorts by stock only', change: (sql) => sql.replace('price * stock', 'stock') },
    { id: 'where-12', label: 'joins the exclusions with OR', change: (sql) => sql.replace("genre NOT IN ('小説', '写真')", "genre <> '小説' OR genre <> '写真'") },
    { id: 'where-14', label: 'excludes the exact threshold', change: (sql) => sql.replace('>=', '>') },
    { id: 'like-07', label: 'matches only the prefix', change: (sql) => sql.replace("'%ペン'", "'ペン%'") },
    { id: 'like-08', label: 'omits the wildcard', change: (sql) => sql.replace('割引券%', '割引券') },
    { id: 'group-by-14', label: 'excludes the exact threshold', change: (sql) => sql.replace('>=', '>') },
    { id: 'join-09', label: 'keeps the returned loans', change: (sql) => sql.replace('IS NULL', 'IS NOT NULL') },
    { id: 'join-11', label: 'joins the book by the loan id', change: (sql) => sql.replace('b.id = l.book_id', 'b.id = l.id') },
    { id: 'update-07', label: 'omits WHERE and updates every row', change: (sql) => sql.replace('\nWHERE id IN (2, 4)', '') },
    { id: 'update-08', label: 'clears every memo', change: (sql) => sql.replace('\nWHERE id = 1', '') },
    { id: 'delete-08', label: 'deletes the rows with a memo', change: (sql) => sql.replace('IS NULL', 'IS NOT NULL') },
  ];
  for (const mistake of beginnerMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      const sql = mistake.change(question.solutionSql);
      expect(sql).not.toBe(question.solutionSql);
      expect(gradeResult(await runForGrading(question, sql), question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  it('shows the error that insert-08 explains', async () => {
    const question = questions.find((question) => question.id === 'insert-08')!;
    await expect(runForGrading(question, question.starterSql!)).rejects.toThrow('is of type date but expression is of type integer');
  });

  it('grades INSERT, UPDATE and DELETE questions by the table state after execution', () => {
    for (const category of ['insert', 'update', 'delete']) {
      for (const question of questions.filter((question) => question.category === category)) {
        expect(question.grading.mode, question.id).toBe('table-state');
        expect(question.grading.stateQuery, question.id).toBe('SELECT * FROM products ORDER BY id');
        expect(question.grading.compareRowOrder, question.id).toBe(true);
      }
    }
  });

  it('keeps the unchanged table from passing a table-state question', async () => {
    for (const question of questions.filter((question) => question.grading.mode === 'table-state')) {
      // ビューを作る問題と、表に分けて行を移す問題では、作る前に採点用のSELECTを実行すると「まだ無い」というエラーになる。画面ではその説明を出す。
      const actual = await runForGrading(question, 'SELECT 1').catch((error: Error) => {
        expect(['create-view', 'normalization'], question.id).toContain(question.category);
        expect(explainStateError(error.message), question.id).toContain('がまだありません');
        return null;
      });
      expect(actual !== null && gradeResult(actual, question.expectedResult, question.grading).correct, question.id).toBe(false);
    }
  });

  it('keeps the starter SQL from passing as it is', async () => {
    const passing: string[] = [];
    for (const question of questions.filter((question) => question.starterSql?.trim())) {
      // 書きかけの初期SQLは、そのまま実行するとエラーになる。
      const correct = await runForGrading(question, question.starterSql!)
        .then((actual) => gradeResult(actual, question.expectedResult, question.grading).correct, () => false);
      if (correct) passing.push(question.id);
    }
    expect(passing).toEqual([]);
  }, 30_000);

  const designMistakes: { id: string; label: string; change: (sql: string) => string }[] = [
    { id: 'primary-key-foreign-key-02', label: 'allows NULL in the email', change: (sql) => sql.replace('NOT NULL UNIQUE', 'UNIQUE') },
    { id: 'primary-key-foreign-key-03', label: 'uses UNIQUE instead of a primary key', change: (sql) => sql.replace('PRIMARY KEY', 'UNIQUE') },
    { id: 'primary-key-foreign-key-05', label: 'keeps the images with SET NULL', change: (sql) => sql.replace('CASCADE', 'SET NULL') },
    { id: 'primary-key-foreign-key-06', label: 'deletes every article', change: (sql) => sql.replace('\nWHERE author_id = 2', '') },
    { id: 'primary-key-foreign-key-07', label: 'requires an author', change: (sql) => sql.replace('author_id integer', 'author_id integer NOT NULL') },
    { id: 'primary-key-foreign-key-08', label: 'deletes the sales instead of clearing the shop', change: (sql) => sql.replace('UPDATE sales\nSET shop_code = NULL', 'DELETE FROM sales') },
    { id: 'normalization-02', label: 'merges the same item of different columns', change: (sql) => sql.replace('rental_id, item2', '1, item2') },
    { id: 'normalization-05', label: 'drops the column that connects the tables', change: (sql) => sql.replace('DROP COLUMN member_name', 'DROP COLUMN member_id') },
    { id: 'normalization-06', label: 'keeps the days in the rentals', change: (sql) => sql.replace('rented_on date NOT NULL,', 'rented_on date NOT NULL,\n  days integer NOT NULL,') },
    { id: 'normalization-07', label: 'keeps the oldest name', change: (sql) => sql.replace('received_on DESC', 'received_on') },
    { id: 'er-diagram-03', label: 'makes the theater optional', change: (sql) => sql.replace('NOT NULL UNIQUE', 'UNIQUE') },
    { id: 'er-diagram-04', label: 'uses one column as the primary key', change: (sql) => sql.replace('(movie_id, theater_id)', '(movie_id)') },
    { id: 'er-diagram-06', label: 'allows one review per movie', change: (sql) => sql.replace('body text NOT NULL', 'body text NOT NULL,\n  UNIQUE (member_id, movie_id)') },
    { id: 'er-diagram-07', label: 'allows only one appointment per doctor', change: (sql) => sql.replace('UNIQUE (doctor_id, starts_at)', 'UNIQUE (doctor_id)') },
  ];
  for (const mistake of designMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      const sql = mistake.change(question.solutionSql);
      expect(sql).not.toBe(question.solutionSql);
      expect(gradeResult(await runForGrading(question, sql), question.expectedResult, question.grading).correct).toBe(false);
    });
  }

  it('accepts the same design written with table constraints', async () => {
    const question = questions.find((question) => question.id === 'er-diagram-03')!;
    const sql = 'CREATE TABLE managers (id int, name text NOT NULL, theater_id int NOT NULL, UNIQUE (theater_id), PRIMARY KEY (id), FOREIGN KEY (theater_id) REFERENCES theaters);';
    expect(gradeResult(await runForGrading(question, sql), question.expectedResult, question.grading).correct).toBe(true);
  });

  const viewMistakes: { id: string; label: string; change: (sql: string) => string }[] = [
    { id: 'create-view-01', label: 'keeps the closed lessons', change: (sql) => sql.replace('\nWHERE is_open = true', '') },
    { id: 'create-view-01', label: 'writes the columns in another order', change: (sql) => sql.replace('id, title, fee', 'id, fee, title') },
    { id: 'create-view-01', label: 'creates a table with the same rows', change: (sql) => sql.replace('CREATE VIEW', 'CREATE TABLE') },
    { id: 'create-view-02', label: 'drops the lesson without bookings', change: (sql) => sql.replace('LEFT JOIN', 'JOIN') },
    { id: 'create-view-02', label: 'counts the unmatched row', change: (sql) => sql.replace('COUNT(b.id)', 'COUNT(*)') },
    { id: 'create-view-02', label: 'leaves the count without a name', change: (sql) => sql.replace(' AS booked_count', '') },
    { id: 'create-view-03', label: 'keeps the present definition', change: () => questions.find((q) => q.id === 'create-view-03')!.starterSql! },
    { id: 'create-view-03', label: 'loses the condition', change: (sql) => sql.replace('\nWHERE is_open = true', '') },
    { id: 'create-view-04', label: 'updates every row of the table', change: (sql) => sql.replace('UPDATE open_lessons', 'UPDATE lessons') },
    { id: 'create-view-05', label: 'omits WITH CHECK OPTION', change: (sql) => sql.replace('\nWITH CHECK OPTION', '') },
    { id: 'create-view-06', label: 'refreshes without data', change: (sql) => sql.replace(';', ' WITH NO DATA;') },
    { id: 'create-view-07', label: 'omits WITH CHECK OPTION', change: (sql) => sql.replace('\nWITH CHECK OPTION', '') },
    { id: 'create-view-07', label: 'keeps the old capacity limit', change: (sql) => sql.replace('capacity <= 6', 'capacity <= 8') },
    { id: 'create-view-08', label: 'counts the bookings of every month', change: (sql) => sql.replace("WHERE b.booked_on >= '2026-12-01'\n  AND b.booked_on < '2027-01-01'\n", '') },
    { id: 'create-view-08', label: 'includes January 1', change: (sql) => sql.replace("< '2027-01-01'", "<= '2027-01-01'") },
    { id: 'create-view-08', label: 'keeps the lessons with one booking', change: (sql) => sql.replace('\nHAVING COUNT(*) >= 2', '') },
  ];
  for (const mistake of viewMistakes) {
    it(`${mistake.id}: rejects a solution that ${mistake.label}`, async () => {
      const question = questions.find((question) => question.id === mistake.id)!;
      const sql = mistake.change(question.solutionSql);
      expect(sql).not.toBe(question.solutionSql);
      const correct = await runForGrading(question, sql)
        .then((actual) => gradeResult(actual, question.expectedResult, question.grading).correct, () => false);
      expect(correct).toBe(false);
    });
  }

  it('accepts other ways to reach the same view', async () => {
    const accepted: [id: string, sql: string][] = [
      ['create-view-01', 'CREATE OR REPLACE VIEW open_lessons (id, title, fee) AS SELECT id, title, fee FROM lessons WHERE is_open;'],
      ['create-view-03', "DROP VIEW open_lessons; CREATE VIEW open_lessons AS SELECT id, title, fee, weekday FROM lessons WHERE is_open;"],
      ['create-view-05', "CREATE VIEW monday_lessons AS SELECT id, title, weekday FROM lessons WHERE weekday = '月' WITH LOCAL CHECK OPTION;"],
    ];
    for (const [id, sql] of accepted) {
      const question = questions.find((question) => question.id === id)!;
      expect(gradeResult(await runForGrading(question, sql), question.expectedResult, question.grading), id).toMatchObject({ correct: true });
    }
  });

  it('shows the errors that the view questions explain', async () => {
    const [replace, review] = ['create-view-03', 'create-view-07'].map((id) => questions.find((question) => question.id === id)!);
    await expect(runForGrading(replace, replace.solutionSql.replace('title, fee, weekday', 'title, weekday, fee'))).rejects.toThrow('cannot change name of view column');
    await expect(runForGrading(review, review.starterSql!)).rejects.toThrow('cannot drop columns from view');
  });

  for (const question of questions) {
    it(`${question.id}: solution reaches expected result`, async () => {
      const actual = await runForGrading(question, question.solutionSql);
      const grade = gradeResult(actual, question.expectedResult, question.grading);
      expect(grade, grade.details).toMatchObject({ correct:true });
    });
  }
});
