import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createDatabase } from './createDatabase';
import { dateTimeParsers } from './dateTimeParsers';
import { toSqlResult, uniqueColumnKeys } from './queryResult';

describe('uniqueColumnKeys', () => {
  it('numbers repeated names without colliding with existing ones', () => {
    expect(uniqueColumnKeys(['id', 'name'])).toEqual(['id', 'name']);
    expect(uniqueColumnKeys(['id', 'id', 'id'])).toEqual(['id', 'id (2)', 'id (3)']);
    expect(uniqueColumnKeys(['id', 'id (2)', 'id'])).toEqual(['id', 'id (2)', 'id (3)']);
  });
});

describe('toSqlResult', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createDatabase();
    await db.exec("CREATE TABLE people (id integer, name text); INSERT INTO people VALUES (1, 'a'), (2, NULL);");
  });
  afterAll(async () => { await db.close(); });
  const run = async (sql: string) => toSqlResult((await db.exec(sql, { parsers: dateTimeParsers, rowMode: 'array' })).at(-1)!);

  it('keeps both values when two columns have the same name', async () => {
    const counts = await run('SELECT count(*), count(name) FROM people');
    expect(counts.labels).toEqual(['count', 'count']);
    expect(counts.columns.map((column) => counts.rows[0][column])).toEqual([2, 1]);

    const joined = await run('SELECT a.id, b.id, a.name FROM people a JOIN people b ON b.id = a.id + 1');
    expect(joined).toMatchObject({ labels: ['id', 'id', 'name'], columns: ['id', 'id (2)', 'name'], rows: [{ id: 1, 'id (2)': 2, name: 'a' }] });
  });

  it('keeps the time and offset of timestamptz', async () => {
    const result = await run("SELECT '2026-12-25 14:05:06.5+09'::timestamptz AS at");
    expect(result.rows).toEqual([{ at: '2026-12-25 05:05:06.5+00' }]);
  });

  it('returns no columns for statements without a result set', async () => {
    expect(await run("INSERT INTO people VALUES (3, 'c')")).toMatchObject({ columns: [], rows: [], affectedRows: 1 });
  });
});
