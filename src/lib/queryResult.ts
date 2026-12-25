export type SqlResult = {
  /** 行のキー。同じ名前の列が2つ以上あるときは、2つ目から「id (2)」のように番号を付けて区別する。 */
  columns: string[];
  rows: Record<string, unknown>[];
  /** 画面に出す列名。PostgreSQLが返した名前のまま（重複もそのまま）。 */
  labels?: string[];
  affectedRows?: number;
};

/** 同じ名前の列に番号を付け、行のキーとして重ならない名前にする。 */
export function uniqueColumnKeys(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    let key = name;
    for (let number = 2; used.has(key); number += 1) key = `${name} (${number})`;
    used.add(key);
    return key;
  });
}

/**
 * rowMode: 'array' で受け取った結果を、列名をキーにした行へ直す。
 * 初めからオブジェクトで受け取ると、SELECT a.id, b.id のように同じ名前の列があるとき、後ろの値で上書きされてしまう。
 */
export function toSqlResult(result: { rows: unknown[]; fields: { name: string }[]; affectedRows?: number }): SqlResult {
  const labels = result.fields.map((field) => field.name);
  const columns = uniqueColumnKeys(labels);
  const rows = (result.rows as unknown[][]).map((values) => Object.fromEntries(columns.map((column, index) => [column, values[index]])));
  return { columns, labels, rows, affectedRows: result.affectedRows };
}
