import { protocol, type PGlite } from '@electric-sql/pglite';
import type { TableSnapshot } from './pglite';
import { MAX_ROWS } from './sandboxLimits';

// SQL実行環境の中核。PostgreSQLの応答を1文ずつの結果に分ける。ブラウザではWorkerの中で、テストではNodeで動かす。

/** 1文の結果。columns が null なら、結果の表を返さない文（INSERT、CREATE TABLE など）。 */
export interface SandboxStatement {
  /** PostgreSQLが返す完了の印から、行数を除いたもの（SELECT、INSERT、CREATE TABLE など）。 */
  command: string;
  columns: { name: string; numeric: boolean }[] | null;
  rows: (string | null)[][];
  /** 返した行数、または変更した行数。行数のない文では null。 */
  rowCount: number | null;
}

export interface SandboxError {
  message: string;
  detail?: string;
  hint?: string;
  /** エラーになった場所の行番号（分かるときだけ）。 */
  line?: number;
}

export interface SandboxRun {
  statements: SandboxStatement[];
  notices: string[];
  error?: SandboxError;
  /** エラーで、この回の変更がまとめて取り消されたか。 */
  rolledBack: boolean;
  /** 実行後の状態。open は BEGIN の途中、failed は BEGIN の途中でエラーになり ROLLBACK 待ち。 */
  transaction: 'idle' | 'open' | 'failed';
  /** 実行後の表の一覧。調べられないとき（failed）は null。 */
  tables: SandboxTable[] | null;
  milliseconds: number;
}

export interface SandboxTable extends TableSnapshot {
  kind: 'table' | 'view';
  /** SQLに書くときの名前。必要なら引用符とスキーマ名が付く。 */
  reference: string;
  columns: { name: string; type: string }[];
}

const BOOLEAN = 16;
const numericTypes = new Set([20, 21, 23, 26, 700, 701, 790, 1700]);
const transactionCommands = new Set(['BEGIN', 'START TRANSACTION', 'COMMIT', 'ROLLBACK', 'PREPARE TRANSACTION']);
const readOnlyCommands = new Set(['SELECT', 'SHOW', 'EXPLAIN', 'SET', 'RESET', '']);

/** PostgreSQLが数えるエラーの位置（1から始まる文字数）を、行番号にする。 */
export function lineAt(sql: string, position: number): number {
  return Array.from(sql).slice(0, position - 1).filter((character) => character === '\n').length + 1;
}

/** 完了の印（"INSERT 0 3"、"SELECT 5"、"CREATE TABLE"）を、文の種類と行数に分ける。 */
export function parseCommandTag(tag: string): { command: string; count: number | null } {
  const [, command, count] = tag.match(/^(.*?)(?:(?: \d+)? (\d+))?$/) ?? [];
  return { command: command ?? tag, count: count === undefined ? null : Number(count) };
}

export async function readSandboxTables(db: PGlite): Promise<SandboxTable[]> {
  const { rows } = await db.query<{ id: number; name: string; reference: string; view: boolean; column: string; type: string }>(`
    SELECT c.oid::integer AS id,
           CASE WHEN n.nspname = 'public' OR n.nspname LIKE 'pg_temp%' THEN c.relname ELSE n.nspname || '.' || c.relname END AS name,
           c.oid::regclass::text AS reference, c.relkind IN ('v', 'm') AS view, a.attname AS column, format_type(a.atttypid, a.atttypmod) AS type
    FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_catalog.pg_attribute a ON a.attrelid = c.oid
    WHERE c.relkind IN ('r', 'p', 'v', 'm') AND a.attnum > 0 AND NOT a.attisdropped
      AND n.nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
    ORDER BY c.oid, a.attnum
  `);
  const tables = new Map<number, SandboxTable>();
  for (const row of rows) {
    const table = tables.get(row.id) ?? { name: row.name, reference: row.reference, kind: row.view ? 'view' : 'table', columns: [] };
    const type = row.type.replace('character varying', 'varchar').replace(/^(time(?:stamp)?)(\(\d\))? without time zone/, '$1$2').replace(/^timestamp(\(\d\))? with time zone/, 'timestamptz$1');
    table.columns.push({ name: row.column, type });
    tables.set(row.id, table);
  }
  return [...tables.values()];
}

export async function runSandboxSql(db: PGlite, sql: string): Promise<SandboxRun> {
  const startedAt = performance.now();
  const { messages } = await db.execProtocol(protocol.serialize.query(sql), { throwOnError: false });
  const milliseconds = performance.now() - startedAt;

  const run: SandboxRun = { statements: [], notices: [], rolledBack: false, transaction: 'idle', tables: null, milliseconds };
  let fields: { name: string; dataTypeID: number }[] | null = null;
  let rows: (string | null)[][] = [];
  let received = 0;
  for (const message of messages) {
    // PGliteの型は name でしぼり込めないため、種類ごとに読み替える。
    if (message.name === 'rowDescription') {
      ({ fields } = message as unknown as { fields: { name: string; dataTypeID: number }[] });
    } else if (message.name === 'dataRow') {
      received += 1;
      if (received <= MAX_ROWS) {
        const values = (message as unknown as { fields: (string | null)[] }).fields;
        rows.push(values.map((value, index) => (fields?.[index].dataTypeID === BOOLEAN && value !== null ? String(value === 't') : value)));
      }
    } else if (message.name === 'commandComplete') {
      const { command, count } = parseCommandTag((message as unknown as { text: string }).text);
      run.statements.push({
        command,
        columns: fields?.map((field) => ({ name: field.name, numeric: numericTypes.has(field.dataTypeID) })) ?? null,
        rows,
        rowCount: fields ? received : count,
      });
      fields = null;
      rows = [];
      received = 0;
    } else if (message.name === 'notice') {
      // PGliteは内部の動作記録（DEBUG）も送ってくる。PostgreSQLの既定で見える重さのものだけを残す。
      const { severity, message: text } = message as unknown as { severity: string; message: string };
      if (['NOTICE', 'WARNING', 'INFO'].includes(severity) && !/^# \d+: aborting transaction/.test(text)) run.notices.push(`${severity}: ${text}`);
    } else if (message.name === 'error') {
      const error = message as unknown as { message: string; detail?: string; hint?: string; position?: string };
      run.error = { message: error.message, detail: error.detail, hint: error.hint, line: error.position ? lineAt(sql, Number(error.position)) : undefined };
    } else if (message.name === 'readyForQuery') {
      const { status } = message as unknown as { status: string };
      run.transaction = status === 'T' ? 'open' : status === 'E' ? 'failed' : 'idle';
    }
  }

  // まとめて送った文は1つのトランザクションになり、途中でエラーになると、先に終わった文の変更も取り消される。
  run.rolledBack = Boolean(run.error) && run.transaction === 'idle'
    && run.statements.some(({ command, columns }) => !readOnlyCommands.has(command) || (command === 'SELECT' && !columns)) // 表を返さない SELECT は CREATE TABLE AS
    && !run.statements.some(({ command }) => transactionCommands.has(command));
  if (run.transaction !== 'failed') run.tables = await readSandboxTables(db);
  return run;
}
