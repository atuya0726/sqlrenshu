import type { PGlite } from '@electric-sql/pglite';
import { createDatabase } from '../lib/createDatabase';
import { readSandboxTables, runSandboxSql, type SandboxRun, type SandboxTable } from '../lib/sandboxRunner';

// SQL実行環境のデータベース。画面を固めないよう別スレッドで動かし、止めるときは画面側がこのWorkerごと終わらせる。

export type SandboxRequest = { type: 'start'; setupSql: string } | { type: 'run'; sql: string };
export type SandboxReply = { ok: true; value: SandboxTable[] | SandboxRun } | { ok: false; message: string };

let db: PGlite | undefined;

async function handle(request: SandboxRequest): Promise<SandboxTable[] | SandboxRun> {
  if (request.type === 'start') {
    db = await createDatabase();
    await db.exec("SET TIME ZONE 'Asia/Tokyo';");
    if (request.setupSql) await db.exec(request.setupSql);
    return readSandboxTables(db);
  }
  if (!db) throw new Error('データベースが初期化されていません。');
  return runSandboxSql(db, request.sql);
}

const reply = (message: SandboxReply) => (self as unknown as Worker).postMessage(message);

self.addEventListener('message', (event: MessageEvent<SandboxRequest>) => {
  handle(event.data).then(
    (value) => reply({ ok: true, value }),
    (error: unknown) => reply({ ok: false, message: error instanceof Error ? error.message : String(error) }),
  );
});
