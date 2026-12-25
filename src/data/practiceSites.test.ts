import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createDatabase } from '../lib/createDatabase';
import { resetScripts } from '../lib/resetScripts';
import { readShareHash } from '../lib/sandboxShare';
import { questions } from '../questions/catalog';
import { databaseDifference, otherSites, ownSite, practiceSites, siteFaqs, sitePurposes, sitesCheckedOn } from './practiceSites';
import { sampleDatabaseBySlug } from './sampleDatabases';

describe('the list of practice sites', () => {
  it('has a unique id and a unique address for every site', () => {
    expect(new Set(practiceSites.map(({ id }) => id)).size).toBe(practiceSites.length);
    expect(new Set(practiceSites.map(({ url }) => url)).size).toBe(practiceSites.length);
    for (const { id, url } of otherSites) {
      expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(new URL(url).protocol, url).toBe('https:');
    }
  });

  it('is in the order that the page states: most problems without an account first, and this site last', () => {
    const free = otherSites.map((site) => site.free);
    expect(free).toEqual([...free].sort((a, b) => b - a));
    expect(practiceSites.at(-1)).toBe(ownSite);
  });

  it('says what a visitor can do on a site without problems that are open to everyone', () => {
    for (const { id, free, freeNote } of practiceSites) expect(Boolean(freeNote), id).toBe(free === 0);
  });

  it('counts the problems of this site from the catalog', () => {
    expect(ownSite.free).toBe(questions.length);
    expect((ownSite.levels.match(/\d+/g) ?? []).map(Number).reduce((sum, count) => sum + count, 0)).toBe(questions.length);
  });

  it('states a real date on which the sites were checked', () => {
    expect(new Date(sitesCheckedOn).toISOString().slice(0, 10)).toBe(sitesCheckedOn);
  });
});

describe('recommendations and answers', () => {
  it('points only to sites in the list, once per purpose', () => {
    const ids = new Set(practiceSites.map(({ id }) => id));
    for (const { title, picks } of sitePurposes) {
      expect(picks.length, title).toBeGreaterThan(0);
      expect(new Set(picks.map(({ site }) => site)).size, title).toBe(picks.length);
      for (const { site } of picks) expect(ids.has(site), `${title}: ${site}`).toBe(true);
    }
  });

  it('names every site whose problems are all open without an account', () => {
    for (const { name, free, total } of otherSites) expect(siteFaqs[0].answer.includes(name), name).toBe(total === `${free}問`);
  });
});

describe('the example that runs on SQLite but not on PostgreSQL', () => {
  let db: PGlite;
  beforeAll(async () => { db = await createDatabase(); });
  afterAll(async () => { await db.close(); });
  const load = async (setupSql: string) => { for (const script of resetScripts(setupSql)) await db.exec(script); };

  it('fails with the message on the page, and both corrections work', async () => {
    await load(databaseDifference.setup);
    await expect(db.query(databaseDifference.sql)).rejects.toThrow(databaseDifference.postgresqlError);
    const grouped = databaseDifference.sql.replace('GROUP BY category', 'GROUP BY category, name');
    const aggregated = databaseDifference.sql.replace('name', 'MIN(name)');
    expect((await db.query(grouped)).rows).toHaveLength(3);
    expect((await db.query(aggregated)).rows).toHaveLength(2);
  });

  it('opens in the playground with a sample that has the same table, and fails there too', async () => {
    const shared = await readShareHash(databaseDifference.sandboxHref.split('/playground/')[1]);
    expect(shared).toMatchObject({ sample: 'shop', sql: databaseDifference.sql });
    await load(sampleDatabaseBySlug.shop.setupSql);
    await expect(db.query(databaseDifference.sql)).rejects.toThrow(databaseDifference.postgresqlError);
  });
});
