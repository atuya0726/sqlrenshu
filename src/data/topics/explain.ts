import type { SqlTopic } from '../sqlTopics';

// 顧客1,000件と注文20,000件。乱数を使わず、同じSQLなら毎回同じ表と同じ統計になる。
export const explainSetup = `CREATE TABLE customers (
  id integer PRIMARY KEY,
  name text NOT NULL,
  prefecture text NOT NULL
);
CREATE TABLE orders (
  id integer PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers (id),
  ordered_on date NOT NULL,
  amount integer NOT NULL,
  status text NOT NULL
);
INSERT INTO customers
SELECT n, '顧客' || n,
       (ARRAY['東京都', '大阪府', '愛知県', '福岡県', '北海道'])[n % 5 + 1]
FROM generate_series(1, 1000) AS g(n);
INSERT INTO orders
SELECT n, (n * 7) % 1000 + 1, DATE '2025-01-01' + (n % 365),
       (n * 37) % 9000 + 1000,
       CASE WHEN n % 20 = 0 THEN 'cancelled'
            WHEN n % 10 = 3 THEN 'pending'
            ELSE 'paid' END
FROM generate_series(1, 20000) AS g(n);
ANALYZE customers;
ANALYZE orders;`;

export const fixture = {
  setup: explainSetup,
  sources: ['SELECT * FROM customers ORDER BY id LIMIT 5', 'SELECT * FROM orders ORDER BY id LIMIT 5'],
};

const customerIndex = 'CREATE INDEX orders_customer_idx ON orders (customer_id);';
const orderLogs = `CREATE TABLE order_logs AS
SELECT id AS order_id, status FROM orders;`;

export const topic: SqlTopic = {
  slug: 'explain',
  label: 'EXPLAIN',
  title: 'SQLの実行計画とは？EXPLAINの見方をPostgreSQLの実例で解説',
  description: 'PostgreSQLのEXPLAINで実行計画を読む方法を、実際の出力で解説します。cost・rowsの意味、Seq ScanとIndex Scan、結合の方式、EXPLAIN ANALYZEの見方と注意点を演習つきで学べます。',
  lead: '実行計画は、PostgreSQLがSQLをどの順番で、どの方法で処理するかを示した手順書です。SQLの前にEXPLAINを付けると表示できます。注文2万件の表を使い、costやrowsの読み方、スキャンと結合の種類、EXPLAIN ANALYZEで実際の行数を確かめる方法を順に見ていきます。',
  sampleIntro: 'customersの1行は顧客1人、ordersの1行は注文1件です。実行計画は表の大きさで変わるので、このページでは顧客1,000件と注文20,000件を用意し、ANALYZEで統計を取ってあります。下の表は先頭の5行です。ordersのcustomer_idは顧客の番号、amountは金額（円）、statusはpaid（支払済み）・pending（未処理）・cancelled（取消）のどれかです。インデックスは主キーのid（orders_pkey、customers_pkey）だけがあります。出力はすべてPostgreSQL 17.5で実行したものです。',
  sampleTables: [
    {
      caption: 'customers：顧客1,000件のうち先頭5行',
      headers: ['id', 'name', 'prefecture'],
      rows: [['1', '顧客1', '大阪府'], ['2', '顧客2', '愛知県'], ['3', '顧客3', '福岡県'], ['4', '顧客4', '北海道'], ['5', '顧客5', '東京都']],
    },
    {
      caption: 'orders：注文20,000件のうち先頭5行',
      headers: ['id', 'customer_id', 'ordered_on', 'amount', 'status'],
      rows: [
        ['1', '8', '2025-01-02', '1037', 'paid'],
        ['2', '15', '2025-01-03', '1074', 'paid'],
        ['3', '22', '2025-01-04', '1111', 'pending'],
        ['4', '29', '2025-01-05', '1148', 'paid'],
        ['5', '36', '2025-01-06', '1185', 'paid'],
      ],
    },
  ],
  syntax: 'EXPLAIN SELECT * FROM orders;',
  sections: [
    {
      heading: 'EXPLAINで実行計画を表示する',
      body: '調べたいSQLの前にEXPLAINを付けます。EXPLAINだけなら文は実行されず、PostgreSQLが選んだ計画だけが返ります。結果の1行が処理の1段階（ノード）です。この例は1行だけで、Seq Scan on ordersは「ordersを先頭から順に全部読む」という意味です。条件のないSELECTなので、全行を読む以外の方法はありません。',
      code: 'EXPLAIN SELECT * FROM orders;',
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Seq Scan on orders  (cost=0.00..330.00 rows=20000 width=21)"],
        ],
      },
    },
    {
      heading: 'cost・rows・widthの意味',
      body: 'カッコの中は、PostgreSQLが実行前に立てた見積もりです。金額が9,000円以上の注文を探すと、条件はFilterの行に出ます。Seq Scanは全行を読んでから1行ずつ条件を確かめるので、costは前の例の330.00から380.00へ増え、返す行数の見積もりrowsは20000から2216へ減りました。costは時間ではなく、ページを1枚順に読む手間を1.0とした相対的な単位です。',
      table: {
        headers: ['表示', '意味', 'この例'],
        rows: [
          ['costの最初の数字', '最初の1行を返し始めるまでの見積もり', '0.00'],
          ['costの2つ目の数字', '最後の行まで返し終えるまでの見積もり', '380.00'],
          ['rows', 'このノードが返す行数の見積もり', '2216'],
          ['width', '返す1行あたりの平均の大きさ（バイト）', '21'],
        ],
      },
      code: `EXPLAIN
SELECT * FROM orders
WHERE amount >= 9000;`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Seq Scan on orders  (cost=0.00..380.00 rows=2216 width=21)"],
          ["  Filter: (amount >= 9000)"],
        ],
      },
    },
    {
      heading: 'costの数字を自分で計算して確かめる',
      body: 'Seq Scanのcostは「読むページ数 × 1.0 ＋ 読む行数 × 0.01」で計算されます。1.0と0.01はPostgreSQLの既定の設定値（seq_page_costとcpu_tuple_cost）です。ordersのページ数と行数はpg_classで確認でき、130 × 1.0 ＋ 20000 × 0.01 ＝ 330 となって、最初の例の330.00と一致します。WHEREを付けた例の380.00は、20,000行の条件判定（1行あたり0.0025）の50が加わった値です。costに「いくつ以下なら良い」という目安はありません。同じ結果を返す書き方やインデックスの有無で、数字がどう変わるかを比べるために使います。',
      code: `SELECT relpages, reltuples
FROM pg_class
WHERE relname = 'orders';`,
      resultTable: {
        headers: ["relpages", "reltuples"],
        rows: [
          ["130", "20000"],
        ],
      },
    },
    {
      heading: '実行計画は字下げの深い行から読む',
      body: '処理が複数あると、計画は木の形になります。->の付いた行が下の段のノードで、字下げが深いほど先に実行されます。この例はいちばん深いSeq Scanから読みます。ordersから未処理の注文を2,000行取り出し、Sortが金額の大きい順に並べ、Limitが先頭の5行だけを返します。上の段のcostは下の段のcostを含みます。Sortの最初の数字が413.22と大きいのは、並べ替えが終わるまで1行目を返せないからです。',
      code: `EXPLAIN
SELECT id, amount
FROM orders
WHERE status = 'pending'
ORDER BY amount DESC
LIMIT 5;`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Limit  (cost=413.22..413.23 rows=5 width=8)"],
          ["  ->  Sort  (cost=413.22..418.22 rows=2000 width=8)"],
          ["        Sort Key: amount DESC"],
          ["        ->  Seq Scan on orders  (cost=0.00..380.00 rows=2000 width=8)"],
          ["              Filter: (status = 'pending'::text)"],
        ],
      },
    },
    {
      heading: 'Index Scan：インデックスで行を探す',
      body: '主キーのidで1件を探すと、Seq ScanではなくIndex Scanになります。主キーのインデックスorders_pkeyから該当する行の場所を調べ、その行だけを表から読みます。costは8.30で、全行を読む330.00よりずっと小さくなりました。インデックスで絞り込めた条件はFilterではなくIndex Condの行に出ます。',
      code: `EXPLAIN
SELECT * FROM orders
WHERE id = 42;`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Index Scan using orders_pkey on orders  (cost=0.29..8.30 rows=1 width=21)"],
          ["  Index Cond: (id = 42)"],
        ],
      },
    },
    {
      heading: 'Index CondとFilterの違い',
      body: 'idの範囲とstatusの両方で絞ると、条件は2つの行に分かれます。Index Condはインデックスを使って探す範囲を狭めた条件、Filterは読んだ行を1行ずつ確かめて捨てる条件です。statusにはインデックスがないので、idで見つけた約100行を読んでからpaidかどうかを判定します。遅いSQLを調べるときは、行を大きく減らしている条件がIndex CondとFilterのどちらにあるかを見ます。',
      code: `EXPLAIN
SELECT * FROM orders
WHERE id BETWEEN 100 AND 200
  AND status = 'paid';`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Index Scan using orders_pkey on orders  (cost=0.29..10.56 rows=86 width=21)"],
          ["  Index Cond: ((id >= 100) AND (id <= 200))"],
          ["  Filter: (status = 'paid'::text)"],
        ],
      },
    },
    {
      heading: 'Index Only Scan：インデックスだけで答える',
      body: '取り出す列がインデックスに含まれる列だけなら、Index Only Scanになることがあります。この例はidしか使わないので、主キーのインデックスを読むだけで答えを作れます。SELECTにamountを足すと、表の行も読む必要があるので通常のIndex Scanに戻ります。PostgreSQLは行が見える状態かどうかの確認で表を読みにいくことがあり、Index Only Scanでも表をまったく読まないとは限りません。',
      code: `EXPLAIN
SELECT id FROM orders
WHERE id BETWEEN 100 AND 200;`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Index Only Scan using orders_pkey on orders  (cost=0.29..10.31 rows=101 width=4)"],
          ["  Index Cond: ((id >= 100) AND (id <= 200))"],
        ],
      },
    },
    {
      heading: 'Bitmap Scan：行の場所を集めてからまとめて読む',
      body: 'customer_idにインデックスを作り、顧客42の注文を探します。該当するのは20行の見込みで、計画は2段になりました。下のBitmap Index Scanがインデックスから該当行の場所を集め、上のBitmap Heap Scanがその場所を表の並び順にそろえてからまとめて読みます。1行ずつ表を行き来するより読み方の無駄が少なく、該当行が1件より多く、表全体よりは少ないときに選ばれやすい方法です。',
      code: `${customerIndex}

EXPLAIN
SELECT * FROM orders
WHERE customer_id = 42;`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Bitmap Heap Scan on orders  (cost=4.44..58.90 rows=20 width=21)"],
          ["  Recheck Cond: (customer_id = 42)"],
          ["  ->  Bitmap Index Scan on orders_customer_idx  (cost=0.00..4.44 rows=20 width=0)"],
          ["        Index Cond: (customer_id = 42)"],
        ],
      },
    },
    {
      heading: '該当する行が多いとインデックスがあってもSeq Scanになる',
      body: '同じインデックスがあっても、顧客番号600以下の注文を探すとSeq Scanが選ばれます。見積もりは12,000行で、表の6割にあたります。これだけ多いと、インデックスを経由して表を読むより、先頭から全部読むほうが安いとPostgreSQLが判断します。インデックスが使われないのは故障ではなく、costを比べた結果です。',
      code: `${customerIndex}

EXPLAIN
SELECT * FROM orders
WHERE customer_id <= 600;`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Seq Scan on orders  (cost=0.00..380.00 rows=12000 width=21)"],
          ["  Filter: (customer_id <= 600)"],
        ],
      },
    },
    {
      heading: 'Hash Join：片方の表をハッシュ表にして結合する',
      body: '注文の全件に顧客名を付けます。計画はHash Joinで、まず下のHashノードがcustomersの1,000行を読んでハッシュ表を作ります。次にordersを1行ずつ読み、customer_idでハッシュ表を引いて相手を見つけます。Hash Condが結合の条件です。両方の表の大部分を読む結合でよく選ばれます。',
      code: `EXPLAIN
SELECT o.id, c.name
FROM orders o
JOIN customers c ON c.id = o.customer_id;`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Hash Join  (cost=29.50..412.22 rows=20000 width=13)"],
          ["  Hash Cond: (o.customer_id = c.id)"],
          ["  ->  Seq Scan on orders o  (cost=0.00..330.00 rows=20000 width=8)"],
          ["  ->  Hash  (cost=17.00..17.00 rows=1000 width=13)"],
          ["        ->  Seq Scan on customers c  (cost=0.00..17.00 rows=1000 width=13)"],
        ],
      },
    },
    {
      heading: 'Nested Loop：外側の1行ごとに内側を探す',
      body: '注文を1件に絞ってから顧客名を付けると、Nested Loopになります。上の子（外側）で注文42を主キーから取り出し、その行のcustomer_idを使って、下の子（内側）がcustomersの主キーを引きます。内側のIndex Condがo.customer_idを参照しているのが、外側の行ごとに内側を実行している印です。外側の行が少なく、内側をインデックスで引けるときに向いています。',
      code: `EXPLAIN
SELECT o.id, o.amount, c.name
FROM orders o
JOIN customers c ON c.id = o.customer_id
WHERE o.id = 42;`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Nested Loop  (cost=0.56..16.61 rows=1 width=17)"],
          ["  ->  Index Scan using orders_pkey on orders o  (cost=0.29..8.30 rows=1 width=12)"],
          ["        Index Cond: (id = 42)"],
          ["  ->  Index Scan using customers_pkey on customers c  (cost=0.28..8.29 rows=1 width=13)"],
          ["        Index Cond: (id = o.customer_id)"],
        ],
      },
    },
    {
      heading: 'Merge Join：並んだ2つの表を順に突き合わせる',
      body: 'orders.customer_idにインデックスを作り、結果を顧客番号の順に並べるよう頼むと、Merge Joinになります。Merge Joinは結合する列で並んだ2つの入力を、先頭から順に進めながら突き合わせます。ここでは両方ともインデックスを順にたどることで並んだ行を得ているので、Sortのノードがありません。結果も顧客番号の順に出るため、ORDER BYのための並べ替えも不要になっています。',
      code: `${customerIndex}

EXPLAIN
SELECT o.id, c.name
FROM orders o
JOIN customers c ON c.id = o.customer_id
ORDER BY c.id;`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Merge Join  (cost=0.56..1202.04 rows=20000 width=17)"],
          ["  Merge Cond: (o.customer_id = c.id)"],
          ["  ->  Index Scan using orders_customer_idx on orders o  (cost=0.29..904.26 rows=20000 width=8)"],
          ["  ->  Index Scan using customers_pkey on customers c  (cost=0.28..45.27 rows=1000 width=13)"],
        ],
      },
    },
    {
      heading: 'SortとHashAggregate：ORDER BYとGROUP BYの実行計画',
      body: '状態ごとの件数を数えて並べます。下から読むと、ordersを全部読み（Seq Scan）、statusごとにまとめて数え（HashAggregate）、3行になった結果を並べ替えます（Sort）。Group Keyがまとめる列、Sort Keyが並べ替える列です。集計はGroupAggregateという別の方法になることもあります。GROUP BYのない集計はAggregateと表示されます。',
      code: `EXPLAIN
SELECT status, COUNT(*)
FROM orders
GROUP BY status
ORDER BY status;`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Sort  (cost=430.05..430.06 rows=3 width=13)"],
          ["  Sort Key: status"],
          ["  ->  HashAggregate  (cost=430.00..430.03 rows=3 width=13)"],
          ["        Group Key: status"],
          ["        ->  Seq Scan on orders  (cost=0.00..330.00 rows=20000 width=5)"],
        ],
      },
    },
    {
      heading: 'EXPLAIN ANALYZEで実際の行数を見る',
      body: 'ANALYZEを付けると、文を実際に実行し、見積もりの右に実測値を並べます。actualのrowsが実際に返した行数、loopsがそのノードを実行した回数です。この例は見積もりの2216行に対して実際も2216行で、見積もりが当たっています。Rows Removed by Filterは、読んだあとに条件で捨てた行数です。20,000行を読んで17,784行を捨てているので、この条件に合うインデックスがあれば読む量を減らせると分かります。オプションなしのEXPLAIN ANALYZEでは、actual time=0.164..12.151のような実測時間（ミリ秒）と、末尾にPlanning TimeとExecution Timeも表示されます。時間は実行のたびに変わるので、ここではTIMING OFFとSUMMARY OFFで省いています。',
      code: `EXPLAIN (ANALYZE, TIMING OFF, SUMMARY OFF)
SELECT * FROM orders
WHERE amount >= 9000;`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Seq Scan on orders  (cost=0.00..380.00 rows=2216 width=21) (actual rows=2216 loops=1)"],
          ["  Filter: (amount >= 9000)"],
          ["  Rows Removed by Filter: 17784"],
        ],
      },
    },
    {
      heading: 'loopsが2以上のときは行数を掛けて読む',
      body: '顧客7と顧客8の注文を、customer_idのインデックスを使って取り出します。Nested Loopの内側にあるBitmap Heap Scanはloops=2で、外側の顧客1人につき1回、合計2回実行されました。loopsが2以上のとき、actualのrowsは1回あたりの平均です。内側は1回に20行なので、合計は20 × 2 ＝ 40行で、いちばん上のNested Loopの40行と合います。実測時間を表示した場合も同じく1回あたりの平均なので、loopsを掛けて合計を求めます。',
      code: `${customerIndex}

EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)
SELECT c.name, o.amount
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE c.id IN (7, 8);`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Nested Loop (actual rows=40 loops=1)"],
          ["  ->  Index Scan using customers_pkey on customers c (actual rows=2 loops=1)"],
          ["        Index Cond: (id = ANY ('{7,8}'::integer[]))"],
          ["  ->  Bitmap Heap Scan on orders o (actual rows=20 loops=2)"],
          ["        Recheck Cond: (c.id = customer_id)"],
          ["        Heap Blocks: exact=40"],
          ["        ->  Bitmap Index Scan on orders_customer_idx (actual rows=20 loops=2)"],
          ["              Index Cond: (customer_id = c.id)"],
        ],
      },
    },
    {
      heading: 'EXPLAIN ANALYZEは文を実際に実行する',
      body: 'EXPLAIN ANALYZEはSELECT以外の文も本当に実行します。取消の注文を消すDELETEに付けると、計画が表示されるだけでなく、行が実際に削除されます。実行後に件数を数えると、20,000件あった注文が19,000件に減っています。UPDATE、INSERT、DELETEの計画を調べるときは、この点に注意します。',
      code: `EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)
DELETE FROM orders
WHERE status = 'cancelled';

SELECT COUNT(*) AS order_count FROM orders;`,
      resultTable: {
        headers: ["order_count"],
        rows: [
          ["19000"],
        ],
      },
    },
    {
      heading: 'BEGINとROLLBACKで囲んで更新を取り消す',
      body: '表を変えずに更新系の文の実測値を見たいときは、BEGINでトランザクションを始め、EXPLAIN ANALYZEのあとにROLLBACKで取り消します。同じDELETEを囲んで実行すると、件数は20,000件のままです。ANALYZEを付けないEXPLAINは文を実行しないので、計画を見るだけならこの囲みは要りません。',
      code: `BEGIN;

EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)
DELETE FROM orders
WHERE status = 'cancelled';

ROLLBACK;

SELECT COUNT(*) AS order_count FROM orders;`,
      resultTable: {
        headers: ["order_count"],
        rows: [
          ["20000"],
        ],
      },
    },
    {
      heading: '見積もりと実際の行数がずれる例',
      body: 'EXPLAIN ANALYZEでまず見るのは、見積もりのrowsと実際のrowsが近いかどうかです。注文の番号と状態を写した新しい表order_logsを作り、すぐに取消の行を探します。見積もりは81行ですが、実際は1,000行で、10倍以上ずれています。作ったばかりのこの表には、値の分布を表す統計がまだありません。widthも36と大きく見積もられています。見積もりが大きくずれると、PostgreSQLは向いていないスキャンや結合の方式を選ぶことがあります。',
      code: `${orderLogs}

EXPLAIN (ANALYZE, TIMING OFF, SUMMARY OFF)
SELECT * FROM order_logs
WHERE status = 'cancelled';`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Seq Scan on order_logs  (cost=0.00..331.20 rows=81 width=36) (actual rows=1000 loops=1)"],
          ["  Filter: (status = 'cancelled'::text)"],
          ["  Rows Removed by Filter: 19000"],
        ],
      },
    },
    {
      heading: 'ANALYZEで統計を更新すると見積もりが合う',
      body: '表名を指定したANALYZEは、その表を調べて統計を取り直すコマンドです（EXPLAINのANALYZEオプションとは別のものです）。同じ表でANALYZEを実行してから計画を見ると、見積もりは1000行になり、実際の1,000行と一致しました。通常のPostgreSQLではautovacuumという仕組みが自動で統計を更新しますが、大量の行を入れた直後などは間に合わないことがあります。見積もりがずれていたら、その表にANALYZEを実行してから計画を見直します。',
      code: `${orderLogs}

ANALYZE order_logs;

EXPLAIN (ANALYZE, TIMING OFF, SUMMARY OFF)
SELECT * FROM order_logs
WHERE status = 'cancelled';`,
      resultTable: {
        headers: ["QUERY PLAN"],
        rows: [
          ["Seq Scan on order_logs  (cost=0.00..378.00 rows=1000 width=9) (actual rows=1000 loops=1)"],
          ["  Filter: (status = 'cancelled'::text)"],
          ["  Rows Removed by Filter: 19000"],
        ],
      },
    },
  ],
  mistakes: [
    {
      title: 'costを実行時間（ミリ秒）として読む',
      body: 'cost=0.00..380.00は380ミリ秒という意味ではありません。costは見積もりのための相対的な単位で、実際の時間とは一致しません。時間を知りたいときはEXPLAIN ANALYZEを使い、actual timeとExecution Timeを見ます。',
    },
    {
      title: '数行の表で見た計画を、大きな表にも当てはめる',
      body: '行が少なく1ページに収まる表では、インデックスがあってもSeq Scanが選ばれるのが普通です。計画は表の大きさと統計で変わるので、数行のテスト用の表で見た結果は、本番の大きな表の計画を保証しません。調べたい状況に近い件数のデータで確かめます。',
    },
  ],
  notes: [
    {
      title: 'オプションはカッコの中に並べる',
      body: 'EXPLAINのオプションは、カッコの中にカンマで区切って書きます。COSTS OFFは見積もりの数字を省き、計画の形だけを見たいときに使えます。VERBOSEは各ノードが出力する列などを追加で表示し、FORMAT JSONは結果をJSONで返します。TIMINGとSUMMARYはANALYZEと一緒に使うオプションです。',
      code: `EXPLAIN (COSTS OFF)
SELECT * FROM orders
WHERE id = 42;`,
    },
    {
      title: '同じデータを自分のPostgreSQLで作る',
      body: 'このページの表は、次のSQLで作れます。generate_seriesで番号を作り、計算で値を決めているので、何度実行しても同じデータになります。最後のANALYZEを省くと統計がなく、このページと違う見積もりになります。PostgreSQLの版や設定が違うと、costや選ばれる計画が変わることがあります。',
      code: `DROP TABLE IF EXISTS orders, customers;\n${explainSetup}`,
    },
  ],
  faqs: [
    {
      question: 'EXPLAINとEXPLAIN ANALYZEの違いは何ですか？',
      answer: 'EXPLAINは文を実行せず、見積もりの計画だけを表示します。EXPLAIN ANALYZEは文を実際に実行し、見積もりに加えて実際の行数、実行回数、時間を表示します。実行するぶん時間がかかり、UPDATEやDELETEでは表が本当に変わるので、BEGINとROLLBACKで囲みます。',
    },
    {
      question: 'costはいくつ以下なら問題ありませんか？',
      answer: '決まった目安はありません。costは表の大きさに応じて大きくなる相対的な値で、時間でもありません。インデックスを作る前と後、書き方を変える前と後のように、同じ結果を返す2つの計画を比べるために使います。',
    },
    {
      question: 'インデックスを作ったのにSeq Scanのままなのはなぜですか？',
      answer: '条件に合う行が多い、表が小さい、列に関数や型変換をかけている、統計が古い、といった場合にSeq Scanが選ばれます。EXPLAINでrowsの見積もりを確かめ、ずれていればANALYZEで統計を更新します。条件の書き方による違いは、CREATE INDEXのガイドで例を示しています。',
      links: [{ label: 'インデックスが使われない条件の書き方（CREATE INDEX）', href: '/sql/create-index/' }],
    },
    {
      question: 'BUFFERSオプションでは何が分かりますか？',
      answer: '各ノードが読んだページ数（Buffers: shared hit=130 など）が表示され、どの段でたくさん読んでいるかが分かります。このページで使っているPostgreSQL 17では、EXPLAIN (ANALYZE, BUFFERS) のように明示して使います。公式ドキュメントの最新版では、ANALYZEを付けると既定で表示されるようになっています。',
    },
    {
      question: 'MySQLやOracleでも同じ読み方ができますか？',
      answer: 'できません。実行計画を表示する命令や出力の形は製品ごとに違います。このページのSeq Scan、Index Cond、costといった表示はPostgreSQLのものです。',
    },
  ],
  references: [
    { label: 'PostgreSQL公式：EXPLAINの利用', url: 'https://www.postgresql.org/docs/current/using-explain.html', description: 'cost・rows・widthの定義、costの計算例、各ノードの読み方、EXPLAIN ANALYZEと注意点' },
    { label: 'PostgreSQL公式：EXPLAIN', url: 'https://www.postgresql.org/docs/current/sql-explain.html', description: 'オプションの一覧と既定値、ANALYZEが文を実行すること、BEGINとROLLBACKで囲む書き方' },
    { label: 'PostgreSQL公式：プランナで使用される統計情報', url: 'https://www.postgresql.org/docs/current/planner-stats.html', description: 'pg_classのrelpages・reltuplesと、行数の見積もりに使う統計' },
    { label: 'PostgreSQL公式：プランナ／オプティマイザ', url: 'https://www.postgresql.org/docs/current/planner-optimizer.html', description: 'Nested Loop・Merge Join・Hash Joinの説明' },
    { label: 'PostgreSQL公式：インデックスオンリースキャン', url: 'https://www.postgresql.org/docs/current/indexes-index-only-scans.html', description: 'Index Only Scanになる条件と、表を読む場合があること' },
    { label: 'PostgreSQL公式：ANALYZE', url: 'https://www.postgresql.org/docs/current/sql-analyze.html', description: '統計の更新とautovacuumによる自動実行' },
  ],
  related: ['create-index', 'inner-join', 'order-by', 'group-by', 'union', 'exists'],
  practiceCategory: 'explain',
};
