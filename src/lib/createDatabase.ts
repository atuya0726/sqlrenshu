import { PGlite, type PGliteOptions } from '@electric-sql/pglite';

// PGlite は enable_seqscan = off で起動する（pg_settings の source は「command line」）。
// そのままだと、通常の PostgreSQL なら Seq Scan になる検索でもインデックスが選ばれ、
// EXPLAIN の結果が公式ドキュメントや本番の PostgreSQL と食い違う。
// ブラウザ、ビルド、テストのすべてで PostgreSQL の既定値（on）に戻してから使う。
export const plannerDefaultsSql = 'SET enable_seqscan = on;';

export async function createDatabase(options?: PGliteOptions): Promise<PGlite> {
  const db = await PGlite.create('memory://', options);
  await db.exec(plannerDefaultsSql);
  return db;
}
