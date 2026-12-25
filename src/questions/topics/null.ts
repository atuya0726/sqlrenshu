import { buildExerciseEntries } from '../exerciseEntries';

// NULLの扱いを間違えると結果が変わるように、担当者・見積もり・かかった時間・完了日のそれぞれにNULLを入れてある。
// 8は、章末問題でカッコを付け忘れると混ざる行（担当者がNULLで、完了している）。
const setup = `CREATE TABLE tasks (id integer PRIMARY KEY, title text NOT NULL, assignee text, estimate integer, spent integer, finished_on date);
INSERT INTO tasks VALUES
  (1,'請求書の確認','青木',3,2,'2026-12-01'),
  (2,'名簿の更新','北野',5,4,NULL),
  (3,'会場の予約',NULL,2,NULL,NULL),
  (4,'資料の印刷','青木',1,NULL,NULL),
  (5,'備品の注文',NULL,6,NULL,NULL),
  (6,'案内状の発送','北野',4,4,'2026-12-03'),
  (7,'写真の整理','中央',NULL,1,NULL),
  (8,'倉庫の整理',NULL,7,7,'2026-12-04');`;

const columns = ['id', 'title', 'assignee', 'estimate', 'spent', 'finished_on'];
const billing = [1, '請求書の確認', '青木', 3, 2, '2026-12-01'];
const roster = [2, '名簿の更新', '北野', 5, 4, null];
const venue = [3, '会場の予約', null, 2, null, null];
const printing = [4, '資料の印刷', '青木', 1, null, null];
const supplies = [5, '備品の注文', null, 6, null, null];
const mailing = [6, '案内状の発送', '北野', 4, 4, '2026-12-03'];
const photos = [7, '写真の整理', '中央', null, 1, null];
const storage = [8, '倉庫の整理', null, 7, 7, '2026-12-04'];

export const entries = buildExerciseEntries({
  category: 'null',
  tags: ['NULL', 'IS NULL'],
  setup,
  exercises: [
    {
      slug: 'is-null-assignee', title: 'IS NULL',
      description: 'タスク（tasks）のうち、担当者（assignee）が決まっていない、つまりNULLのタスクの全列を取得してください。行順は問いません。',
      sql: 'SELECT *\nFROM tasks\nWHERE assignee IS NULL;',
      columns, rows: [venue, supplies, storage],
      starter: 'SELECT *\nFROM tasks\nWHERE assignee = NULL;',
      hint: '= NULLでは1行も見つかりません。NULLかどうかは、列の名前の後ろにIS NULLと書いて調べます。',
      explanation: '会場の予約、備品の注文、倉庫の整理の3件です。assignee = NULLの結果は、どの行でもtrueではなくNULLになるので、WHEREに1行も残りません。',
    },
    {
      slug: 'is-not-null-finished', title: 'IS NOT NULL',
      description: '完了日（finished_on）が入っているタスク、つまり完了したタスクの全列を取得してください。finished_onがNULLのタスクは、まだ完了していません。行順は問いません。',
      sql: 'SELECT *\nFROM tasks\nWHERE finished_on IS NOT NULL;',
      columns, rows: [billing, mailing, storage],
      hint: 'NULL以外の行を取り出すときは、IS NULLの間にNOTを入れます。',
      explanation: '完了日が入っているのは、請求書の確認、案内状の発送、倉庫の整理の3件です。日付の列でも、NULLかどうかの調べ方は数値や文字列の列と同じです。',
    },
    {
      slug: 'not-equal-with-null', title: '<>とIS NULL',
      description: '担当者が青木さんではないタスクの全列を取得してください。担当者が決まっていない（assigneeがNULLの）タスクも含めます。初期SQLを修正し、行順は問いません。',
      sql: "SELECT *\nFROM tasks\nWHERE assignee <> '青木'\n   OR assignee IS NULL;",
      columns, rows: [roster, venue, supplies, mailing, photos, storage],
      starter: "SELECT *\nFROM tasks\nWHERE assignee <> '青木';",
      hint: '<>だけでは、assigneeがNULLの行が落ちます。ORで、NULLの行を残す条件を足します。',
      explanation: "青木さんの2件を除く6件です。assignee <> '青木'だけだと、担当者が決まっていない3件が落ちて、残りは3件になります。NULLが青木さんと異なるかどうかは「分からない」ので、比較の結果がNULLになるためです。assignee IS DISTINCT FROM '青木'と書いても、同じ6件になります。",
    },
    {
      slug: 'coalesce-in-calculation', title: 'COALESCEと引き算',
      description: '全タスクについて、全列の末尾に、見積もり時間（estimate）からかかった時間（spent）を引いた残り時間を、別名remainingで追加してください。かかった時間がNULLのタスクは、0時間として計算します。見積もり時間がNULLのタスクは、残り時間もNULLのままにします。行順は問いません。',
      sql: 'SELECT *, estimate - COALESCE(spent, 0) AS remaining\nFROM tasks;',
      columns: [...columns, 'remaining'],
      rows: [[...billing, 1], [...roster, 1], [...venue, 2], [...printing, 1], [...supplies, 6], [...mailing, 0], [...photos, null], [...storage, 0]],
      hint: 'NULLを引くと、結果もNULLになります。0に置き換えるのは、かかった時間だけです。',
      explanation: 'かかった時間がNULLの3件も、0に置き換えたので残り時間を計算できました。写真の整理は見積もりがNULLなので、残り時間もNULLです。引き算の全体をCOALESCEで囲むと、会場の予約の残り時間が0になり、正しい2になりません。',
    },
    {
      slug: 'count-with-null', title: 'COUNT(*)とCOUNT(列)',
      description: 'タスクの件数を1行で取得してください。全体の件数をtotal、完了日（finished_on）が入っている件数をfinished、完了日がNULLの件数をunfinishedという別名で、この順に並べます。',
      sql: 'SELECT\n  COUNT(*) AS total,\n  COUNT(finished_on) AS finished,\n  COUNT(*) - COUNT(finished_on) AS unfinished\nFROM tasks;',
      columns: ['total', 'finished', 'unfinished'], rows: [[8, 3, 5]],
      hint: 'COUNTのカッコの中に列の名前を書くと、その列がNULLではない行だけを数えます。',
      explanation: 'COUNT(*)は8行すべて、COUNT(finished_on)はNULLではない3行を数えます。その差の5が、完了していない件数です。COUNT(*) FILTER (WHERE finished_on IS NULL)と書いても、同じ5になります。',
    },
    {
      slug: 'desc-nulls-last', title: 'DESCとNULLS LAST',
      description: '全タスクの全列を、見積もり時間（estimate）の長い順に取得してください。見積もり時間がNULLのタスクは最後に並べます。初期SQLを修正してください。',
      sql: 'SELECT *\nFROM tasks\nORDER BY estimate DESC NULLS LAST;',
      columns, rows: [storage, supplies, roster, mailing, billing, venue, printing, photos], ordered: true,
      starter: 'SELECT *\nFROM tasks\nORDER BY estimate DESC;',
      hint: 'PostgreSQLでは、DESCだけだとNULLが先頭に来ます。DESCの後ろに、NULLを最後に置く指定を足します。',
      explanation: '見積もり時間が7時間から1時間までのタスクが順に並び、NULLの写真の整理が最後に来ます。NULLS LASTを付けないと、写真の整理が先頭になります。',
    },
    {
      slug: 'chapter-review-open-tasks', title: '章末問題：IS NULL・OR・NULLS LAST', review: 'chapter review', ordered: true,
      description: '完了していない（finished_onがNULLの）タスクのうち、担当者が青木さんではないものの全列を取得してください。担当者が決まっていないタスクも含めます。見積もり時間の長い順に並べ、見積もり時間がNULLのタスクは最後にします。初期SQLを修正してください。',
      sql: "SELECT *\nFROM tasks\nWHERE finished_on IS NULL\n  AND (assignee <> '青木' OR assignee IS NULL)\nORDER BY estimate DESC NULLS LAST;",
      columns, rows: [supplies, roster, venue, photos],
      starter: "SELECT *\nFROM tasks\nWHERE finished_on = NULL\n  AND assignee <> '青木'\nORDER BY estimate DESC;",
      requirements: ['完了していないタスクだけを残す', '担当者が決まっていないタスクも残す', '見積もり時間の長い順に並べ、NULLは最後に置く'],
      hint: '初期SQLには、NULLの扱いを直す所が3つあります。ORを足すときは、担当者の条件をカッコで囲みます。',
      explanation: '備品の注文、名簿の更新、会場の予約、写真の整理の4件です。カッコを付けずにORを足すと、「未完了で、青木さん以外」または「担当者がNULL」という意味に変わり、完了している倉庫の整理が混ざります。',
    },
    {
      slug: 'cumulative-review-open-tasks-by-assignee', title: 'まとめ問題：WHERE・GROUP BY・ORDER BY・NULL', review: 'cumulative review', ordered: true,
      description: '完了していない（finished_onがNULLの）タスクを担当者ごとにまとめ、担当者（assignee）、件数、見積もり時間の合計をこの順に取得してください。担当者が決まっていないタスクも1つのグループとして、担当者はNULLのまま表示します。見積もり時間の合計の大きい順に並べ、合計がNULLの担当者は最後にします。別名は付けません。',
      sql: 'SELECT assignee, COUNT(*), SUM(estimate)\nFROM tasks\nWHERE finished_on IS NULL\nGROUP BY assignee\nORDER BY SUM(estimate) DESC NULLS LAST;',
      columns: ['assignee', 'count', 'sum'], rows: [[null, 2, 8], ['北野', 1, 5], ['青木', 1, 1], ['中央', 1, null]],
      requirements: ['完了していないタスクだけを集計する', '担当者がNULLのタスクも1つのグループとして残す', '見積もり時間の合計の大きい順に並べ、NULLは最後に置く'],
      hint: 'GROUP BYは、NULLどうしを同じグループにまとめます。並べ替えには、SELECTと同じSUMの式を書けます。',
      explanation: '担当者がNULLの2件（2時間と6時間）は1つのグループになり、合計8時間で先頭に来ます。中央さんのタスクは見積もりがNULLの1件だけなので、SUMは0ではなくNULLになります。NULLS LASTを付けないと、この行が先頭に並びます。',
    },
  ],
});
