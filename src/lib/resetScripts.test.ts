import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createDatabase } from './createDatabase';
import { resetScripts } from './resetScripts';

describe('resetScripts', () => {
  let db: PGlite;
  const setupSql = 'CREATE TABLE items (id integer); INSERT INTO items VALUES (1), (2);';
  const reset = async () => { for (const script of resetScripts(setupSql)) await db.exec(script); };
  const ids = async () => (await db.query<{ id: number }>('SELECT id FROM items ORDER BY id')).rows.map((row) => row.id);

  beforeAll(async () => { db = await createDatabase(); await reset(); });
  afterAll(async () => { await db.close(); });

  it('restores the tables after an error inside BEGIN', async () => {
    await expect(db.exec('BEGIN; DELETE FROM items; SELECT 1/0;')).rejects.toThrow('division by zero');
    await expect(db.exec('SELECT 1')).rejects.toThrow('current transaction is aborted');
    await reset();
    expect(await ids()).toEqual([1, 2]);
  });

  it('discards the changes of a transaction left open', async () => {
    await db.exec('BEGIN; DELETE FROM items;');
    expect(await ids()).toEqual([]);
    await reset();
    expect(await ids()).toEqual([1, 2]);
  });
});
