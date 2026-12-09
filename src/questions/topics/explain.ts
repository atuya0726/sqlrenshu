import { explainSetup } from '../../data/topics/explain';
import { buildExerciseEntries } from '../exerciseEntries';

const plan = ['QUERY PLAN'];
const customerSearch = `EXPLAIN (COSTS OFF)
SELECT * FROM orders WHERE customer_id = 42;`;
const topAmounts = `EXPLAIN (COSTS OFF)
SELECT id, amount FROM orders ORDER BY amount DESC LIMIT 3;`;

// 1〜6問目は、書いたEXPLAINが返す計画そのものを採点する。
// 7・8問目は、インデックスを作ったあとに決まった検索の計画（stateQuery）がどう変わったかで採点する。
export const entries = buildExerciseEntries({
  category: 'explain',
  tags: ['EXPLAIN', '実行計画'],
  setup: explainSetup,
  exercises: [
    {
      slug: 'explain-seq-scan',
      title: '注文表を読む実行計画を表示する',
      description: 'SELECT * FROM orders の実行計画を、EXPLAINで表示してください。オプションは付けません。',
      sql: 'EXPLAIN SELECT * FROM orders;',
      columns: plan, ordered: true,
      rows: [['Seq Scan on orders  (cost=0.00..330.00 rows=20000 width=21)']],
      hint: '調べたいSELECT文の前にEXPLAINと書きます。',
      explanation: '条件のないSELECTは、表を先頭から全部読むSeq Scanになります。rows=20000は返す行数の見積もりで、注文の件数と同じです。costの330.00は、130ページを読む手間と20,000行を処理する手間を足した見積もりで、時間ではありません。EXPLAINだけなら文は実行されません。',
    },
    {
      slug: 'explain-filter',
      title: '絞り込みの条件が計画のどこに出るかを見る',
      description: "SELECT * FROM orders WHERE status = 'pending' の実行計画を表示してください。見積もりの数字を省くため、EXPLAINに (COSTS OFF) を付けます。",
      sql: `EXPLAIN (COSTS OFF)
SELECT * FROM orders WHERE status = 'pending';`,
      columns: plan, ordered: true,
      rows: [['Seq Scan on orders'], ["  Filter: (status = 'pending'::text)"]],
      hint: 'オプションはEXPLAINの直後に、カッコで囲んで書きます。',
      explanation: "statusにはインデックスがないので、Seq Scanで全行を読み、Filterの条件に合わない行を捨てます。'pending'::textは、文字列がtext型として比べられていることを示します。COSTS OFFを付けると、cost・rows・widthのカッコが消え、計画の形だけが残ります。",
    },
    {
      slug: 'explain-index-scan',
      title: '主キーで探すときの計画を確かめる',
      description: 'SELECT * FROM orders WHERE id = 42 の実行計画を、(COSTS OFF) を付けて表示してください。',
      sql: `EXPLAIN (COSTS OFF)
SELECT * FROM orders WHERE id = 42;`,
      columns: plan, ordered: true,
      rows: [['Index Scan using orders_pkey on orders'], ['  Index Cond: (id = 42)']],
      hint: '前の問題のWHEREを、idの条件に変えます。',
      explanation: 'idは主キーなので、自動で作られたインデックスorders_pkeyがあります。Index Scanはインデックスから行の場所を調べ、その行だけを読みます。インデックスで絞り込めた条件は、FilterではなくIndex Condに出ます。',
    },
    {
      slug: 'explain-sort-limit',
      title: '並べ替えと件数の制限がある計画を読む',
      description: 'SELECT id, amount FROM orders ORDER BY amount DESC LIMIT 3 の実行計画を、(COSTS OFF) を付けて表示してください。',
      sql: topAmounts,
      columns: plan, ordered: true,
      rows: [['Limit'], ['  ->  Sort'], ['        Sort Key: amount DESC'], ['        ->  Seq Scan on orders']],
      hint: 'ORDER BYとLIMITを含むSELECT文の全体を、EXPLAIN (COSTS OFF) の後ろに書きます。',
      explanation: '計画は字下げの深い行から読みます。まずSeq Scanでordersを全部読み、Sortで金額の大きい順に並べ、Limitが先頭の3行だけを返します。上位3件が欲しいだけでも、amountにインデックスがなければ全行を読んで並べ替える必要があると分かります。',
    },
    {
      slug: 'explain-hash-join',
      title: '結合の方式を確かめる',
      description: '次のSELECT文の実行計画を、(COSTS OFF) を付けて表示してください。別名のoとcは変えずに使います。\n\nSELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id',
      sql: `EXPLAIN (COSTS OFF)
SELECT o.id, c.name
FROM orders o
JOIN customers c ON c.id = o.customer_id;`,
      columns: plan, ordered: true,
      rows: [['Hash Join'], ['  Hash Cond: (o.customer_id = c.id)'], ['  ->  Seq Scan on orders o'], ['  ->  Hash'], ['        ->  Seq Scan on customers c']],
      hint: 'JOINを含む文でも、先頭にEXPLAIN (COSTS OFF) を付けるだけです。',
      explanation: '注文の全件に顧客名を付けるので、両方の表を全部読むHash Joinが選ばれます。Hashノードがcustomersを読んでハッシュ表を作り、ordersの各行がcustomer_idでその表を引きます。計画には別名のoとcがそのまま表示されます。',
    },
    {
      slug: 'explain-analyze-rows',
      title: '実際に返した行数と捨てた行数を調べる',
      description: "SELECT * FROM orders WHERE status = 'cancelled' を実際に実行し、各ノードが返した行数を表示してください。EXPLAINのオプションは (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF) とします。",
      sql: `EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)
SELECT * FROM orders WHERE status = 'cancelled';`,
      columns: plan, ordered: true,
      rows: [['Seq Scan on orders (actual rows=1000 loops=1)'], ["  Filter: (status = 'cancelled'::text)"], ['  Rows Removed by Filter: 19000']],
      hint: '4つのオプションをカンマで区切り、1組のカッコに入れます。',
      explanation: 'ANALYZEを付けると文が実際に実行され、actualの行数が出ます。取消の注文は1,000行で、読んだ20,000行のうち19,000行をFilterで捨てています。TIMING OFFとSUMMARY OFFは、実行のたびに変わる時間の表示を省くオプションです。',
    },
    {
      slug: 'index-for-customer-search',
      title: '章末問題・顧客番号の検索がSeq Scanにならないようにする',
      description: '次の検索は、今はordersを全部読むSeq Scanになります。customer_idにインデックス orders_customer_idx を作り、インデックスを使う計画に変えてください。採点では、作成後にこの検索の実行計画を確かめます。\n\nSELECT * FROM orders WHERE customer_id = 42',
      review: 'chapter review',
      requirements: ['インデックス名は orders_customer_idx', '対象の列は customer_id の1列'],
      sql: 'CREATE INDEX orders_customer_idx ON orders (customer_id);',
      stateQuery: customerSearch,
      columns: plan,
      rows: [['Bitmap Heap Scan on orders'], ['  Recheck Cond: (customer_id = 42)'], ['  ->  Bitmap Index Scan on orders_customer_idx'], ['        Index Cond: (customer_id = 42)']],
      hint: 'CREATE INDEX インデックス名 ON 表名 (列名) の形で作ります。',
      explanation: '顧客42の注文は20行の見込みです。インデックスができると、Bitmap Index Scanで該当行の場所を集め、Bitmap Heap Scanでその行だけを読む計画に変わります。作る前の計画は、Seq ScanとFilter: (customer_id = 42) の2行でした。',
    },
    {
      slug: 'index-to-remove-sort',
      title: 'まとめ問題・上位3件の検索から並べ替えをなくす',
      description: '次の検索は、今はordersを全部読んでから並べ替えます。amountにインデックス orders_amount_idx を作り、計画からSortをなくしてください。採点では、作成後にこの検索の実行計画を確かめます。\n\nSELECT id, amount FROM orders ORDER BY amount DESC LIMIT 3',
      review: 'cumulative review',
      requirements: ['インデックス名は orders_amount_idx', '対象の列は amount の1列', '並び順の指定（DESCなど）は付けない'],
      sql: 'CREATE INDEX orders_amount_idx ON orders (amount);',
      stateQuery: topAmounts,
      columns: plan,
      rows: [['Limit'], ['  ->  Index Scan Backward using orders_amount_idx on orders']],
      hint: 'B-treeのインデックスは値の順に並んでいるので、PostgreSQLは逆向きにもたどれます。',
      explanation: 'amountのインデックスは金額の順に並んでいます。PostgreSQLはこれを大きいほうから逆向きにたどり（Index Scan Backward）、3行を読んだところで止めます。全行を読むSeq Scanと、並べ替えのSortが計画から消えました。',
    },
  ],
});
