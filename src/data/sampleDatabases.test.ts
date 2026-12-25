import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createDatabase } from '../lib/createDatabase';
import { resetScripts } from '../lib/resetScripts';
import { readSandboxTables, runSandboxSql } from '../lib/sandboxRunner';
import { postgresVersion, rewrites, supported, unsupported } from './playgroundPage';
import { sampleDatabaseBySlug, sampleDatabases } from './sampleDatabases';
import { sqlTopicBySlug } from './sqlTopics';

let db: PGlite;
beforeAll(async () => { db = await createDatabase(); });
afterAll(async () => { await db.close(); });
const load = async (setupSql: string) => { for (const script of resetScripts(setupSql)) await db.exec(script); };

describe.each(sampleDatabases)('sample database: $slug', ({ slug, setupSql, tables, examples }) => {
  beforeEach(() => load(setupSql));

  it('creates exactly the tables that the page lists, with the stated number of rows', async () => {
    expect((await readSandboxTables(db)).map(({ name }) => name)).toEqual(tables.map(({ name }) => name));
    for (const { name, count } of tables) expect((await runSandboxSql(db, `SELECT * FROM ${name}`)).statements[0].rowCount, name).toBe(count);
  });

  it('uses only types that other databases also have, so that the data can be copied elsewhere', () => {
    expect(setupSql).not.toMatch(/\b(text|serial|identity|timestamptz|jsonb|boolean)\b/i);
  });

  it('runs every example, and each shows rows', async () => {
    expect(examples.length).toBeGreaterThan(0);
    for (const { title, sql } of examples) {
      const run = await runSandboxSql(db, sql);
      expect(run.error, `${slug}: ${title}`).toBeUndefined();
      expect(run.transaction, `${slug}: ${title}`).toBe('idle');
      expect(run.statements.at(-1)?.rowCount, `${slug}: ${title}`).toBeGreaterThan(0);
    }
  });
});

describe('what the samples promise', () => {
  const rowsOf = async (slug: keyof typeof sampleDatabaseBySlug, sql: string) => {
    await load(sampleDatabaseBySlug[slug].setupSql);
    return (await runSandboxSql(db, sql)).statements[0].rows;
  };

  it('shop has a customer without orders, an unsold product, a missing prefecture and cancelled orders', async () => {
    expect(await rowsOf('shop', `
      SELECT (SELECT count(*) FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)),
             (SELECT count(*) FROM products p WHERE NOT EXISTS (SELECT 1 FROM order_items i WHERE i.product_id = p.id)),
             (SELECT count(*) FROM customers WHERE prefecture IS NULL),
             (SELECT string_agg(DISTINCT status, ',' ORDER BY status) FROM orders)`)).toEqual([['1', '1', '1', 'cancelled,paid,pending']]);
  });

  it('company has an empty department, a person without a department, a missing salary and a tie', async () => {
    expect(await rowsOf('company', `
      SELECT (SELECT count(*) FROM departments d WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.department_id = d.id)),
             (SELECT count(*) FROM employees WHERE department_id IS NULL),
             (SELECT count(*) FROM employees WHERE salary IS NULL),
             (SELECT count(*) FROM (SELECT department_id, salary FROM employees WHERE salary IS NOT NULL GROUP BY 1, 2 HAVING count(*) = 2) t)`)).toEqual([['1', '1', '1', '1']]);
  });

  it('school has absences and a full set of terms', async () => {
    expect(await rowsOf('school', 'SELECT count(*), count(score), count(DISTINCT term) FROM scores')).toEqual([['36', '34', '2']]);
  });
});

describe('statements about the playground', () => {
  beforeEach(() => load(sampleDatabaseBySlug.shop.setupSql));

  it('names the PostgreSQL version that actually runs', async () => {
    expect((await runSandboxSql(db, 'SHOW server_version')).statements[0].rows[0][0]).toBe(postgresVersion);
  });

  it.each(supported)('can do: $text', async ({ sql }) => {
    expect((await runSandboxSql(db, sql)).error).toBeUndefined();
  });

  it.each(unsupported.filter((item) => item.sql))('cannot do: $text', async ({ sql }) => {
    expect((await runSandboxSql(db, sql!)).error).toBeDefined();
  });

  it.each(rewrites)('rewrite: $purpose', async ({ others, here, guide }) => {
    for (const other of others) expect((await runSandboxSql(db, other.sql)).error, other.code).toBeDefined();
    expect((await runSandboxSql(db, here.sql)).error).toBeUndefined();
    if (guide) expect(sqlTopicBySlug[guide]).toBeDefined();
  });
});
