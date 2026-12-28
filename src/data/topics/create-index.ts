import type { SqlTopic } from '../sqlTopics';

export const orderIndexSetup = `CREATE TABLE order_records (
  id integer PRIMARY KEY,
  customer_id integer NOT NULL,
  ordered_on date NOT NULL,
  status text NOT NULL,
  tracking_code text NOT NULL UNIQUE
);
INSERT INTO order_records VALUES
  (1, 101, '2025-01-02', 'paid', 'SHIP-01'),
  (2, 102, '2025-01-02', 'pending', 'SHIP-02'),
  (3, 101, '2025-01-03', 'pending', 'SHIP-03'),
  (4, 103, '2025-01-04', 'paid', 'SHIP-04');`;

export const fixture = {
  setup: orderIndexSetup,
  sources: ['SELECT * FROM order_records ORDER BY id'],
};

const largeOrders = `INSERT INTO order_records
SELECT n, n, DATE '2025-01-01' + (n % 365),
       CASE WHEN n % 10 = 0 THEN 'pending' ELSE 'paid' END,
       'bulk-' || n
FROM generate_series(5, 20000) AS g(n);
ANALYZE order_records;`;

const findOrder = `EXPLAIN (COSTS OFF)
SELECT * FROM order_records WHERE customer_id = 42;`;

export const topic: SqlTopic = {
  slug: 'create-index',
  label: 'CREATE INDEX',
  title: 'SQLのインデックスとは？CREATE INDEXの作り方・確認・削除',
  description: 'PostgreSQLのCREATE INDEXを実行例で解説。インデックスの作り方、EXPLAINでの確認、複合・UNIQUE・式・部分インデックス、DROP INDEXを演習で学べます。',
  lead: 'SQLのインデックスは、条件に合う行を探すための索引です。CREATE INDEXで注文表に索引を作り、同じ検索の実行計画がどう変わるかを確認します。',
  sampleIntro: 'order_recordsの1行は注文1件です。顧客番号をcustomer_id、注文日をordered_on、状態をstatus、配送コードをtracking_codeに入れています。以下の例は毎回この4行から始めます。実行計画を比べる節では、判定の違いが見えるように注文を2万行へ増やします。',
  sampleTables: [{
    caption: 'order_records：注文4件',
    headers: ['id', 'customer_id', 'ordered_on', 'status', 'tracking_code'],
    rows: [
      ['1', '101', '2025-01-02', 'paid', 'SHIP-01'],
      ['2', '102', '2025-01-02', 'pending', 'SHIP-02'],
      ['3', '101', '2025-01-03', 'pending', 'SHIP-03'],
      ['4', '103', '2025-01-04', 'paid', 'SHIP-04'],
    ],
  }],
  syntax: 'CREATE INDEX order_records_customer_idx ON order_records (customer_id);',
  sections: [
    {
      heading: 'CREATE INDEXで探す列の索引を作る',
      body: '顧客番号でよく注文を探すので、customer_idにインデックスを作ります。名前の次にONで表を指定し、カッコ内に検索対象の列を書きます。PostgreSQLの既定はB-treeです。キーを順に持つので、等しい値や範囲を探すときに使えます。',
      code: `CREATE INDEX order_records_customer_idx ON order_records (customer_id);

SELECT id, customer_id
FROM order_records
WHERE customer_id = 101
ORDER BY id;`,
      resultTable: { headers: ['id', 'customer_id'], rows: [['1', '101'], ['3', '101']] },
    },
    {
      heading: '作ったインデックスをpg_indexesで確認する',
      body: 'pg_indexesで表名とスキーマを絞ると、インデックス名と定義をSQLで確認できます。psqlのメタコマンドを使わず、ブラウザでも実行できます。',
      code: `CREATE INDEX order_records_customer_idx ON order_records (customer_id);

SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public' AND tablename = 'order_records'
  AND indexname = 'order_records_customer_idx';`,
      resultTable: {
        headers: ['indexname', 'indexdef'],
        rows: [['order_records_customer_idx', 'CREATE INDEX order_records_customer_idx ON public.order_records USING btree (customer_id)']],
      },
    },
    {
      heading: 'PRIMARY KEYとUNIQUEに自動で付くインデックス',
      body: '注文表はCREATE TABLEでidを主キー、tracking_codeをUNIQUEにしました。この2列には制約を守るための一意インデックスが作成されています。同じ目的のインデックスを改めて作る必要はありません。',
      code: `SELECT indexname
FROM pg_indexes
WHERE schemaname = 'public' AND tablename = 'order_records'
ORDER BY indexname;`,
      resultTable: { headers: ['indexname'], rows: [['order_records_pkey'], ['order_records_tracking_code_key']] },
    },
    {
      heading: '作成前の実行計画をEXPLAINで見る',
      body: '注文を2万行に増やし、ANALYZEで検索方法の判断に使う統計を更新します。customer_idのインデックスがない状態ではSeq Scanになり、表を走査して条件に合う注文を探します。',
      code: `${largeOrders}\n\n${findOrder}`,
      resultTable: { headers: ['QUERY PLAN'], rows: [['Seq Scan on order_records'], ['  Filter: (customer_id = 42)']] },
    },
    {
      heading: '作成後にIndex Scanを確認する',
      body: '同じ2万行と同じ条件で、今度はcustomer_idのインデックスを作ってから実行計画を見ます。この例ではIndex Scanになり、Index Condに顧客番号の条件が出ます。少数の行しかない表や対象が多い条件では、作成後もSeq Scanが選ばれることがあります。',
      links: [{ label: 'ビューを通して探しても、元の表のインデックスが使われる', href: '/sql/create-view/#performance' }],
      code: `${largeOrders}

CREATE INDEX order_records_customer_idx ON order_records (customer_id);

${findOrder}`,
      resultTable: {
        headers: ['QUERY PLAN'],
        rows: [['Index Scan using order_records_customer_idx on order_records'], ['  Index Cond: (customer_id = 42)']],
      },
    },
    {
      heading: '複合インデックスは列の順序を決めて作る',
      body: '顧客番号から注文日でさらに絞る検索には、customer_id、ordered_onの順で作ります。B-treeでは先頭列に条件があると検索範囲を狭めやすくなります。日付だけで探すことが多いなら、日付を先頭にした定義も検討します。',
      code: `${largeOrders}

CREATE INDEX order_records_customer_date_idx
ON order_records (customer_id, ordered_on);

EXPLAIN (COSTS OFF)
SELECT * FROM order_records
WHERE customer_id = 42 AND ordered_on = DATE '2025-02-12';`,
      resultTable: {
        headers: ['QUERY PLAN'],
        rows: [
          ['Index Scan using order_records_customer_date_idx on order_records'],
          ["  Index Cond: ((customer_id = 42) AND (ordered_on = '2025-02-12'::date))"],
        ],
      },
    },
    {
      heading: '2列目だけの条件でも実行計画を確認する',
      body: "同じ複合インデックスで、今度は顧客番号を指定せず日付だけで検索します。この例はSeq Scanになり、インデックスは使われません。B-treeの複合インデックスは先頭のcustomer_idから順に並んでいるので、2列目のordered_onだけでは探す範囲を絞れないためです。日付だけの検索をよく使うなら、注文日を先頭にしたインデックスを別に作ります。",
      code: `${largeOrders}

CREATE INDEX order_records_customer_date_idx
ON order_records (customer_id, ordered_on);

EXPLAIN (COSTS OFF)
SELECT * FROM order_records
WHERE ordered_on = DATE '2025-02-12';`,
      resultTable: {
        headers: ['QUERY PLAN'],
        rows: [["Seq Scan on order_records"], ["  Filter: (ordered_on = '2025-02-12'::date)"]],
      },
    },
    {
      heading: 'UNIQUEインデックスで組み合わせの重複を防ぐ',
      body: 'この例では顧客ごとに同じ日付の注文を1行だけ許す想定です。customer_idとordered_onの組にUNIQUEインデックスを作ると、顧客101の1月2日を再登録しようとしたときにエラーになります。',
      links: [{ label: '作る前に、重複している行を調べる', href: '/sql/distinct/#find-duplicates' }],
      code: `CREATE UNIQUE INDEX order_records_customer_day_uidx
ON order_records (customer_id, ordered_on);

SELECT indexname FROM pg_indexes
WHERE schemaname = 'public' AND indexname = 'order_records_customer_day_uidx';`,
      resultTable: { headers: ['indexname'], rows: [['order_records_customer_day_uidx']] },
      failing: {
        code: "INSERT INTO order_records VALUES (5, 101, '2025-01-02', 'paid', 'SHIP-05');",
        error: 'duplicate key value violates unique constraint "order_records_customer_day_uidx"',
      },
    },
    {
      heading: '列を型変換するとインデックスが使われないことがある',
      body: '整数のcustomer_idに通常のインデックスを作った状態で、条件をcustomer_id::textに変えます。この例はSeq Scanです。顧客番号を整数として探せるなら、比較も整数で書くと作成済みのインデックスを使える形になります。',
      code: `${largeOrders}

CREATE INDEX order_records_customer_idx ON order_records (customer_id);

EXPLAIN (COSTS OFF)
SELECT * FROM order_records WHERE customer_id::text = '42';`,
      resultTable: {
        headers: ['QUERY PLAN'],
        rows: [['Seq Scan on order_records'], ["  Filter: ((customer_id)::text = '42'::text)"]],
      },
    },
    {
      heading: '関数をかけた列や後方一致のLIKEで計画が変わる',
      body: '通常の索引を持つ列でも、abs(customer_id)で加工した条件や、配送コードの末尾を探すLIKEでは、このデータでSeq Scanが選ばれます。Appendの最初がabsの例、次がLIKEの例です。加工した値を頻繁に同じ式で探す場合は、次の式インデックスを検討します。',
      code: `${largeOrders}

CREATE INDEX order_records_customer_idx ON order_records (customer_id);

EXPLAIN (COSTS OFF)
SELECT * FROM order_records WHERE abs(customer_id) = 42
UNION ALL
SELECT * FROM order_records WHERE tracking_code LIKE '%42';`,
      resultTable: {
        headers: ['QUERY PLAN'],
        rows: [
          ['Append'],
          ['  ->  Seq Scan on order_records'],
          ['        Filter: (abs(customer_id) = 42)'],
          ['  ->  Seq Scan on order_records order_records_1'],
          ["        Filter: (tracking_code ~~ '%42'::text)"],
        ],
      },
    },
    {
      heading: '式インデックスと部分インデックス',
      body: '配送コードを小文字にそろえて探すなら、lower(tracking_code)という式を索引にできます。未処理の注文だけをよく検索するなら、WHEREでpendingの行だけを登録する部分インデックスが候補です。検索条件から、対象行が部分インデックスの条件を満たすとPostgreSQLが判断できる必要があります。',
      code: `CREATE INDEX order_records_tracking_lower_idx
ON order_records (lower(tracking_code));

CREATE INDEX order_records_pending_customer_idx
ON order_records (customer_id) WHERE status = 'pending';

SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname IN ('order_records_tracking_lower_idx', 'order_records_pending_customer_idx')
ORDER BY indexname;`,
      resultTable: {
        headers: ['indexname', 'indexdef'],
        rows: [
          ['order_records_pending_customer_idx', "CREATE INDEX order_records_pending_customer_idx ON public.order_records USING btree (customer_id) WHERE (status = 'pending'::text)"],
          ['order_records_tracking_lower_idx', 'CREATE INDEX order_records_tracking_lower_idx ON public.order_records USING btree (lower(tracking_code))'],
        ],
      },
    },
    {
      heading: 'DROP INDEXでインデックスを削除する',
      body: '不要になったインデックスは、表名ではなくインデックス名を指定して削除します。結果のfalseは指定したインデックスが消えたことを示し、表には4行が残ります。',
      code: `CREATE INDEX order_records_customer_idx ON order_records (customer_id);
DROP INDEX order_records_customer_idx;

SELECT EXISTS (
  SELECT 1 FROM pg_indexes
  WHERE schemaname = 'public' AND indexname = 'order_records_customer_idx'
) AS index_exists, COUNT(*) AS order_count
FROM order_records;`,
      resultTable: { headers: ['index_exists', 'order_count'], rows: [['false', '4']] },
    },
  ],
  mistakes: [],
  notes: [{
    title: 'インデックスの容量も確認する',
    body: 'インデックスには保存領域が必要で、追加・更新・削除のときに保守の作業も発生します。候補は、頻繁に使うWHEREやJOIN、ORDER BYから選びます。次のSQLで、主キー用インデックスが使う容量をバイト単位で調べられます。',
    code: "SELECT pg_relation_size('order_records_pkey') AS index_bytes;",
  }],
  faqs: [
    { question: 'インデックスは何個まで作れますか？', answer: '使う検索と更新の頻度から判断します。よく使う検索の実行計画と、追加による容量・書き込みへの影響を確認します。' },
    { question: '外部キーを付けると参照元にもインデックスができますか？', answer: 'PostgreSQLは外部キーを宣言した参照元の列には自動でインデックスを作りません。参照元の列でよく結合や検索をするなら追加を検討します。', links: [{ label: '主キーと外部キーの違い', href: '/sql/primary-key-foreign-key/' }] },
  ],
  references: [
    { label: 'PostgreSQL公式：CREATE INDEX', url: 'https://www.postgresql.org/docs/current/sql-createindex.html', description: 'インデックスの作成構文' },
    { label: 'PostgreSQL公式：複数列インデックス', url: 'https://www.postgresql.org/docs/current/indexes-multicolumn.html', description: 'B-treeで列の順序が効く条件' },
    { label: 'PostgreSQL公式：インデックスの利用確認', url: 'https://www.postgresql.org/docs/current/indexes-examine.html', description: 'ANALYZEとEXPLAINで実行計画を調べる方法' },
    { label: 'PostgreSQL公式：式インデックス', url: 'https://www.postgresql.org/docs/current/indexes-expressional.html', description: '列を加工した値へのインデックス' },
    { label: 'PostgreSQL公式：部分インデックス', url: 'https://www.postgresql.org/docs/current/indexes-partial.html', description: '条件に合う行だけを対象にするインデックス' },
    { label: 'PostgreSQL公式：制約', url: 'https://www.postgresql.org/docs/current/ddl-constraints.html', description: '主キー・UNIQUE・外部キーとインデックスの関係' },
    { label: 'PostgreSQL公式：DROP INDEX', url: 'https://www.postgresql.org/docs/current/sql-dropindex.html', description: 'インデックスの削除' },
  ],
  related: ['explain', 'create-table', 'alter-table', 'where', 'order-by'],
  practiceCategory: 'create-index',
};
