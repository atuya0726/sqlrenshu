import { textParsers } from './textParsers';
import { toSqlResult, type SqlResult } from './queryResult';
import { relationColumnsSql } from './relationColumns';
import { resetScripts } from './resetScripts';
import { PGliteWorker } from '@electric-sql/pglite/worker';
import PGliteWorkerModule from '@/workers/pglite.worker?worker';

const INITIALIZATION_TIMEOUT_MS = 30_000;

function createDatabaseId(): string {
  const suffix = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  return `sqlrenshu-${suffix}`;
}

export type TableColumn = {
  name: string;
};

export type TableSnapshot = {
  name: string;
  /** ビューとマテリアライズドビューは view。 */
  kind: 'table' | 'view';
  columns: TableColumn[];
};

export class QuestionDatabase {
  private db: PGliteWorker | null = null;
  private worker: Worker | null = null;
  private setupSql = '';
  private operationQueue: Promise<unknown> = Promise.resolve();
  private terminated = false;

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.operationQueue.then(operation, operation);
    this.operationQueue = result.then(() => undefined, () => undefined);
    return result;
  }

  private async resetDatabase(): Promise<void> {
    if (!this.db) throw new Error('データベースが初期化されていません。');
    // Teardown and fixture creation stay in one worker request so another reset
    // cannot create the same tables between these two phases.
    for (const script of resetScripts(this.setupSql)) await this.db.exec(script);
  }

  async initialize(setupSql: string): Promise<void> {
    return this.enqueue(async () => {
      if (this.terminated) throw new Error('データベースは終了しています。');
      this.setupSql = setupSql;
      if (!this.db) await this.start();
      await this.resetDatabase();
    });
  }

  private async start(): Promise<void> {
    const worker = new PGliteWorkerModule();
    const db = new PGliteWorker(worker, { id: createDatabaseId() });
    this.worker = worker;
    this.db = db;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        db.waitReady,
        new Promise<never>((_, reject) => {
          timeoutId = setTimeout(
            () => reject(new Error('データベースの初期化がタイムアウトしました。')),
            INITIALIZATION_TIMEOUT_MS,
          );
        }),
      ]);
    } catch (error) {
      if (this.db === db) this.stop();
      throw error;
    } finally {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    }
    if (this.terminated) {
      if (this.db === db) this.stop();
      throw new Error('データベースは終了しています。');
    }
  }

  private stop(): void {
    void this.db?.close();
    this.worker?.terminate();
    this.db = null;
    this.worker = null;
  }

  async reset(): Promise<void> {
    return this.enqueue(async () => {
      try {
        await this.resetDatabase();
      } catch {
        // COPY ... FROM STDIN などで処理系ごと止まると、以後は何を実行しても失敗する。作り直してからやり直す。
        this.stop();
        if (this.terminated) throw new Error('データベースは終了しています。');
        await this.start();
        await this.resetDatabase();
      }
    });
  }

  async execute(sql: string): Promise<SqlResult> {
    return this.enqueue(async () => {
      if (!this.db) throw new Error('データベースが初期化されていません。');
      const results = await this.db.exec(sql, { parsers: textParsers, rowMode: 'array' });
      const last = results.at(-1);
      return last ? toSqlResult(last) : { columns: [], rows: [] };
    });
  }

  async inspectTables(): Promise<TableSnapshot[]> {
    return this.enqueue(async () => {
      if (!this.db) throw new Error('データベースが初期化されていません。');
      const { rows } = await this.db.query<{ relation: string; is_view: boolean; name: string }>(relationColumnsSql);
      return [...new Set(rows.map((row) => row.relation))].map((relation) => {
        const columns = rows.filter((row) => row.relation === relation);
        return { name: relation, kind: columns[0].is_view ? 'view' : 'table', columns: columns.map(({ name }) => ({ name })) };
      });
    });
  }

  terminate(): void {
    if (this.terminated) return;
    this.terminated = true;
    this.stop();
  }
}

export function readablePostgresError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  return raw
    .replace(/^error:\s*/i, '')
    .replace(/\n\s*at\s.+/gs, '')
    .trim();
}
