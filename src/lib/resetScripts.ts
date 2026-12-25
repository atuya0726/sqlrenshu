/**
 * 表を最初の状態に戻すSQL。先頭から1つずつ実行する。
 * BEGIN の途中や、その中のエラーで止まったトランザクションが残っていると、後の文がすべて失敗する。
 * そのため、作り直す前に別の実行で ROLLBACK しておく（トランザクションの外なら警告が出るだけ）。
 */
export function resetScripts(setupSql: string): string[] {
  return ['ROLLBACK;', `DROP SCHEMA IF EXISTS public CASCADE;\nCREATE SCHEMA public;\n${setupSql}`];
}
