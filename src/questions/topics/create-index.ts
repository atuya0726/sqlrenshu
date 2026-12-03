import { orderIndexSetup } from '../../data/topics/create-index';
import { buildExerciseEntries } from '../exerciseEntries';

const stateQuery = `SELECT c.relname AS index_name, am.amname AS method,
       pg_get_indexdef(i.indexrelid, 1, true) AS first_key,
       CASE WHEN i.indnatts > 1 THEN pg_get_indexdef(i.indexrelid, 2, true) END AS second_key,
       i.indnatts::integer AS column_count, i.indisunique AS is_unique,
       pg_get_expr(i.indpred, i.indrelid) AS predicate
FROM pg_index i
JOIN pg_class c ON c.oid = i.indexrelid
JOIN pg_am am ON am.oid = c.relam
WHERE i.indrelid = 'public.order_records'::regclass
  AND i.indisvalid
  AND NOT EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conindid = i.indexrelid)
ORDER BY c.relname;`;

const columns = ['index_name', 'method', 'first_key', 'second_key', 'column_count', 'is_unique', 'predicate'];

export const entries = buildExerciseEntries({
  category: 'create-index',
  tags: ['CREATE INDEX', 'DDL'],
  setup: orderIndexSetup,
  stateQuery,
  exercises: [
    {
      slug: 'index-customer-id',
      title: '顧客番号のインデックスを作る',
      description: 'order_recordsのcustomer_idに、order_records_customer_idxという名前のB-treeインデックスを作ってください。',
      sql: 'CREATE INDEX order_records_customer_idx ON order_records (customer_id);',
      columns,
      rows: [['order_records_customer_idx', 'btree', 'customer_id', null, 1, false, null]],
      hint: 'CREATE INDEXの後にインデックス名、ONの後に表名と対象の列を書きます。',
      explanation: 'customer_idの索引を作ると、この列で絞る検索で利用できるようになります。採点は作ったインデックスの定義を確認します。',
    },
    {
      slug: 'index-customer-and-date',
      title: '顧客番号と注文日の複合インデックスを作る',
      description: 'order_recordsにorder_records_customer_date_idxを作ってください。B-treeのキーはcustomer_id、ordered_onの順に指定します。',
      sql: 'CREATE INDEX order_records_customer_date_idx ON order_records (customer_id, ordered_on);',
      columns,
      rows: [['order_records_customer_date_idx', 'btree', 'customer_id', 'ordered_on', 2, false, null]],
      hint: '2列を1組のカッコに入れ、カンマで区切ります。',
      explanation: '先頭がcustomer_idなので、顧客を指定し、さらに日付で絞る検索に使いやすい定義です。',
    },
    {
      slug: 'unique-customer-and-date',
      title: '顧客と注文日の重複を防ぐ',
      description: 'order_recordsのcustomer_idとordered_onの組み合わせを重複させないB-treeインデックス order_records_customer_day_uidx を作ってください。キーはこの順です。',
      sql: 'CREATE UNIQUE INDEX order_records_customer_day_uidx ON order_records (customer_id, ordered_on);',
      columns,
      rows: [['order_records_customer_day_uidx', 'btree', 'customer_id', 'ordered_on', 2, true, null]],
      hint: 'CREATEとINDEXの間にUNIQUEを加えます。',
      explanation: '顧客と日付が両方同じ組み合わせを制限します。顧客だけ、または日付だけが同じ行は許されます。',
    },
    {
      slug: 'index-lower-tracking-code',
      title: '配送コードを小文字にして探す索引を作る',
      description: 'order_recordsに、lower(tracking_code)をキーにしたB-treeインデックス order_records_tracking_lower_idx を作ってください。',
      sql: 'CREATE INDEX order_records_tracking_lower_idx ON order_records (lower(tracking_code));',
      columns,
      rows: [['order_records_tracking_lower_idx', 'btree', 'lower(tracking_code)', null, 1, false, null]],
      hint: 'インデックスのカッコの中に列名の代わりにlower(tracking_code)を書きます。',
      explanation: '元のコードを変更せず、小文字にした式の値を索引のキーにします。',
    },
    {
      slug: 'index-pending-orders',
      title: '未処理注文だけを対象にする',
      description: "order_recordsのうちstatusが'pending'の行だけを対象に、customer_idのB-treeインデックス order_records_pending_customer_idx を作ってください。",
      sql: "CREATE INDEX order_records_pending_customer_idx ON order_records (customer_id) WHERE status = 'pending';",
      columns,
      rows: [['order_records_pending_customer_idx', 'btree', 'customer_id', null, 1, false, "(status = 'pending'::text)"]],
      hint: 'キーのカッコを閉じた後でWHEREを書きます。',
      explanation: '索引に載るのは未処理注文だけです。その状態に絞る検索で利用できる候補になります。',
    },
    {
      slug: 'drop-unused-index',
      title: '作成済みのインデックスを外す',
      description: 'order_recordsに追加済みの order_records_customer_idx を削除してください。',
      setup: `${orderIndexSetup}\nCREATE INDEX order_records_customer_idx ON order_records (customer_id);`,
      sql: 'DROP INDEX order_records_customer_idx;',
      columns,
      rows: [],
      hint: 'DROP INDEXに対象のインデックス名を渡します。',
      explanation: 'インデックスを外しても注文表の行は残ります。採点用の結果は、制約が自動作成した索引を除くと0行になります。',
    },
    {
      slug: 'partial-composite-index',
      title: '章末問題・未処理注文の顧客別の日付検索に備える',
      description: "order_recordsに、未処理注文だけを対象とするB-treeインデックス order_records_pending_customer_date_idx を作ってください。キーはcustomer_id、ordered_onの順です。",
      review: 'chapter review',
      requirements: ["対象はstatusが'pending'の行", 'customer_idを先頭にする'],
      sql: `CREATE INDEX order_records_pending_customer_date_idx
ON order_records (customer_id, ordered_on)
WHERE status = 'pending';`,
      columns,
      rows: [['order_records_pending_customer_date_idx', 'btree', 'customer_id', 'ordered_on', 2, false, "(status = 'pending'::text)"]],
      hint: '複合インデックスの定義の後に、対象行を絞るWHEREを付けます。',
      explanation: '顧客番号、日付の順に未処理注文だけを索引へ登録します。',
    },
    {
      slug: 'replace-indexes-for-two-searches',
      title: 'まとめ問題・注文の検索条件に合う索引に入れ替える',
      description: '既存の order_records_customer_idx を削除し、customer_id、ordered_onの順の order_records_customer_date_idx と、lower(tracking_code)の order_records_tracking_lower_idx をB-treeで作ってください。',
      review: 'cumulative review',
      requirements: ['既存の単列インデックスを削除する', '顧客番号と注文日の複合インデックスを作る', '配送コードの式インデックスを作る'],
      setup: `${orderIndexSetup}\nCREATE INDEX order_records_customer_idx ON order_records (customer_id);`,
      sql: `DROP INDEX order_records_customer_idx;
CREATE INDEX order_records_customer_date_idx ON order_records (customer_id, ordered_on);
CREATE INDEX order_records_tracking_lower_idx ON order_records (lower(tracking_code));`,
      columns,
      rows: [
        ['order_records_customer_date_idx', 'btree', 'customer_id', 'ordered_on', 2, false, null],
        ['order_records_tracking_lower_idx', 'btree', 'lower(tracking_code)', null, 1, false, null],
      ],
      hint: 'DROP INDEXを1文、CREATE INDEXを2文に分けて実行できます。',
      explanation: '顧客別の注文日検索と、小文字に変換した配送コード検索を別々の索引で支えます。',
    },
  ],
});
