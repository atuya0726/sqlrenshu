import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createDatabase } from '../lib/createDatabase';
import { resetScripts } from '../lib/resetScripts';
import { runSandboxSql } from '../lib/sandboxRunner';
import { readShareHash } from '../lib/sandboxShare';
import { explainSqlError } from '../lib/sqlErrorHelp';
import { guideSamples, guideSandboxHref } from './guideSamples';
import { postgresqlFeatures } from './postgresqlFeatures';
import { sampleDatabases } from './sampleDatabases';
import { sqlTopics, type GuideTable } from './sqlTopics';

// ガイドに載せた結果と、載せたエラー。実行環境で同じSQLを動かした結果と照合する。
const published = new Map<string, { table?: GuideTable; error?: string }>();
const key = (href: string, sql: string) => `${href}\n${sql}`;
for (const topic of sqlTopics) {
  for (const { code, error } of topic.mistakes) if (code) published.set(key(`/sql/${topic.slug}/`, code), { error });
  for (const { code, resultTable } of topic.sections) published.set(key(`/sql/${topic.slug}/`, code), { table: resultTable });
}
for (const feature of postgresqlFeatures) {
  for (const { code, error } of feature.mistakes) published.set(key(`/postgresql/${feature.slug}/`, code), { error });
  for (const { code, resultTable } of [...feature.examples, ...feature.alternatives]) if (code) published.set(key(`/postgresql/${feature.slug}/`, code), { table: resultTable });
}

// 集計の numeric は、小数の終わりの0の数が書き方で変わる。ORDER BY のない結果は、順番が決まらない。
const comparable = (rows: (string | null)[][]) => rows
  .map((row) => JSON.stringify(row.map((value) => (value !== null && /^-?\d+\.\d+$/.test(value) ? String(Number(value)) : value ?? 'NULL')))).sort();

describe('guides opened in the playground', () => {
  let db: PGlite;
  beforeAll(async () => { db = await createDatabase(); });
  afterAll(async () => { await db.close(); });

  it('covers every guide with a name of its own', () => {
    expect(guideSamples).toHaveLength(sqlTopics.length + postgresqlFeatures.length);
    expect(new Set([...sampleDatabases, ...guideSamples].map(({ slug }) => slug)).size).toBe(sampleDatabases.length + guideSamples.length);
  });

  it('refuses to link to SQL that the playground does not have', () => {
    expect(() => guideSandboxHref('/sql/select/', 'SELECT 1;')).toThrow('ありません');
    expect(() => guideSandboxHref('/sql/none/', 'SELECT 1;')).toThrow('ありません');
  });

  for (const sample of guideSamples) {
    describe(sample.href!, () => {
      beforeEach(async () => {
        for (const script of resetScripts(sample.setupSql)) await db.exec(script);
        await db.exec("SET TIME ZONE 'Asia/Tokyo'");
      });

      it('links to its own examples', async () => {
        for (const { sql } of sample.examples) {
          const shared = await readShareHash(guideSandboxHref(sample.href!, sql).split('/playground/')[1]);
          expect(shared).toMatchObject({ sample: sample.slug, sql: null });
          expect(sample.examples[shared!.example - 1].sql).toBe(sql);
        }
        expect(sample.examples.filter(({ hidden }) => !hidden).length).toBeGreaterThanOrEqual(2);
      });

      for (const { title, sql } of sample.examples) {
        it(`${title}: gives the published result`, async () => {
          const { table, error } = published.get(key(sample.href!, sql)) ?? {};
          const run = await runSandboxSql(db, sql);
          if (error) {
            expect(run.error?.message).toContain(error);
            expect(explainSqlError(run.error!.message, sql)).toBeTruthy();
            return;
          }
          expect(run.error).toBeUndefined();
          expect(run.transaction).toBe('idle');
          expect(run.statements.length).toBeGreaterThan(0);
          if (!table) return;
          const { columns, rows } = run.statements.at(-1)!;
          expect(columns!.map(({ name }) => name)).toEqual(table.headers);
          expect(comparable(rows)).toEqual(comparable(table.rows));
        });
      }
    });
  }
});
