import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createDatabase } from './createDatabase';
import { resetScripts } from './resetScripts';
import { MAX_ROWS } from './sandboxLimits';
import { lineAt, parseCommandTag, readSandboxTables, runSandboxSql } from './sandboxRunner';

describe('parseCommandTag', () => {
  it('separates the command from its row count', () => {
    expect(parseCommandTag('INSERT 0 3')).toEqual({ command: 'INSERT', count: 3 });
    expect(parseCommandTag('UPDATE 12')).toEqual({ command: 'UPDATE', count: 12 });
    expect(parseCommandTag('SELECT 5')).toEqual({ command: 'SELECT', count: 5 });
    expect(parseCommandTag('CREATE TABLE')).toEqual({ command: 'CREATE TABLE', count: null });
  });
});

describe('lineAt', () => {
  it('counts characters the way PostgreSQL does, including those outside the BMP', () => {
    expect(lineAt('SELECT 1', 1)).toBe(1);
    expect(lineAt("SELECT '😀'\nFORM x", 13)).toBe(2);
  });
});

describe('runSandboxSql', () => {
  let db: PGlite;
  beforeAll(async () => { db = await createDatabase(); });
  afterAll(async () => { await db.close(); });
  beforeEach(async () => {
    for (const script of resetScripts("CREATE TABLE items (id integer PRIMARY KEY, name varchar(10), ok boolean); INSERT INTO items VALUES (1, 'あ', true), (2, NULL, false), (3, '', NULL);")) await db.exec(script);
  });

  it('returns one result per statement with raw values', async () => {
    const run = await runSandboxSql(db, "SELECT * FROM items ORDER BY id; UPDATE items SET ok = true; CREATE TABLE a (n numeric(5,2)); INSERT INTO a VALUES (1.5), (2) RETURNING n;");
    expect(run.error).toBeUndefined();
    expect(run.statements.map(({ command, rowCount }) => [command, rowCount])).toEqual([['SELECT', 3], ['UPDATE', 3], ['CREATE TABLE', null], ['INSERT', 2]]);
    expect(run.statements[0].columns).toEqual([{ name: 'id', numeric: true }, { name: 'name', numeric: false }, { name: 'ok', numeric: false }]);
    expect(run.statements[0].rows).toEqual([['1', 'あ', 'true'], ['2', null, 'false'], ['3', '', null]]);
    expect(run.statements[1].columns).toBeNull();
    expect(run.statements[3].rows).toEqual([['1.50'], ['2.00']]);
    expect(run).toMatchObject({ transaction: 'idle', rolledBack: false, notices: [] });
  });

  it('keeps both values of columns with the same name', async () => {
    const run = await runSandboxSql(db, 'SELECT count(*), count(name) FROM items');
    expect(run.statements[0].columns?.map(({ name }) => name)).toEqual(['count', 'count']);
    expect(run.statements[0].rows).toEqual([['3', '2']]);
  });

  it('keeps changes between runs and lists the tables as they are now', async () => {
    await runSandboxSql(db, 'CREATE TABLE later (at timestamp, z timestamp with time zone, s varchar(3)); CREATE VIEW names AS SELECT name FROM items;');
    const run = await runSandboxSql(db, 'INSERT INTO later VALUES (now(), now(), $$x$$)');
    expect(run.statements[0].rowCount).toBe(1);
    expect(run.tables).toEqual([
      { name: 'items', reference: 'items', kind: 'table', columns: [{ name: 'id', type: 'integer' }, { name: 'name', type: 'varchar(10)' }, { name: 'ok', type: 'boolean' }] },
      { name: 'later', reference: 'later', kind: 'table', columns: [{ name: 'at', type: 'timestamp' }, { name: 'z', type: 'timestamptz' }, { name: 's', type: 'varchar(3)' }] },
      { name: 'names', reference: 'names', kind: 'view', columns: [{ name: 'name', type: 'varchar(10)' }] },
    ]);
  });

  it('reports the line of a syntax error', async () => {
    const run = await runSandboxSql(db, "SELECT '日本語'\n  AS a;\nSELECT * FORM items;");
    expect(run.error).toMatchObject({ message: 'syntax error at or near "FORM"', line: 3 });
    expect(run.statements).toEqual([]);
  });

  it('says that a failed run was rolled back as a whole', async () => {
    const run = await runSandboxSql(db, "INSERT INTO items VALUES (9, 'x', true); SELECT 1 / 0;");
    expect(run.error?.message).toBe('division by zero');
    expect(run.rolledBack).toBe(true);
    expect(run.notices).toEqual([]);
    expect((await runSandboxSql(db, 'SELECT count(*) FROM items')).statements[0].rows).toEqual([['3']]);
    expect((await runSandboxSql(db, 'CREATE TABLE copied AS SELECT * FROM items; SELECT 1 / 0;')).rolledBack).toBe(true);
  });

  it('does not claim a rollback when nothing was changed or the run used its own transaction', async () => {
    expect((await runSandboxSql(db, 'SELECT 1; SELECT 1 / 0;')).rolledBack).toBe(false);
    expect((await runSandboxSql(db, "BEGIN; INSERT INTO items VALUES (9, 'x', true); COMMIT; SELECT 1 / 0;")).rolledBack).toBe(false);
    expect((await runSandboxSql(db, 'SELECT count(*) FROM items')).statements[0].rows).toEqual([['4']]);
  });

  it('follows a transaction over several runs', async () => {
    expect((await runSandboxSql(db, 'BEGIN; DELETE FROM items;')).transaction).toBe('open');
    const failed = await runSandboxSql(db, 'SELECT 1 / 0;');
    expect(failed).toMatchObject({ transaction: 'failed', tables: null, rolledBack: false });
    expect((await runSandboxSql(db, 'SELECT 1;')).error?.message).toContain('current transaction is aborted');
    expect((await runSandboxSql(db, 'ROLLBACK;')).transaction).toBe('idle');
    expect((await runSandboxSql(db, 'SELECT count(*) FROM items')).statements[0].rows).toEqual([['3']]);
  });

  it('shows notices that PostgreSQL shows by default, without internal records', async () => {
    const run = await runSandboxSql(db, "DROP TABLE IF EXISTS nothing; DO $$ BEGIN RAISE NOTICE 'hello'; END $$; VACUUM;");
    // VACUUM は複数の文と一緒には実行できない。
    expect(run.error?.message).toContain('VACUUM');
    expect(run.notices).toEqual(['NOTICE: table "nothing" does not exist, skipping', 'NOTICE: hello']);
    expect(await runSandboxSql(db, 'VACUUM')).toMatchObject({ notices: [], statements: [{ command: 'VACUUM' }] });
  });

  it('sends only the first rows of a large result', async () => {
    const run = await runSandboxSql(db, `SELECT * FROM generate_series(1, ${MAX_ROWS * 5}) AS n`);
    expect(run.statements[0].rows).toHaveLength(MAX_ROWS);
    expect(run.statements[0].rowCount).toBe(MAX_ROWS * 5);
  });

  it('returns nothing for input without a statement', async () => {
    expect(await runSandboxSql(db, '-- comment')).toMatchObject({ statements: [], transaction: 'idle' });
  });

  it('names tables outside the public schema with their schema', async () => {
    await db.exec('CREATE SCHEMA other; CREATE TABLE other.items (id integer); CREATE TEMP TABLE scratch (id integer);');
    expect((await readSandboxTables(db)).map(({ name }) => name)).toEqual(['items', 'other.items', 'scratch']);
    await db.exec('DROP SCHEMA other CASCADE; DROP TABLE scratch;');
  });

  it('gives a name that works in SQL for tables that need quotes', async () => {
    await db.exec('CREATE TABLE "Order Items" (id integer); CREATE TABLE 社員 (名前 text);');
    const tables = await readSandboxTables(db);
    expect(tables.map(({ name }) => name)).toEqual(['items', 'Order Items', '社員']);
    for (const { reference } of tables) expect((await runSandboxSql(db, `SELECT * FROM ${reference}`)).error).toBeUndefined();
  });
});
