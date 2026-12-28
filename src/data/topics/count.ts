import type { SqlTopic } from '../sqlTopics';

// customers は「0件のグループ」の節でだけ使う。冒頭の元の表には出さず、節の中の表で示す。
export const fixture = {
  setup: `CREATE TABLE orders (id integer PRIMARY KEY, customer text NOT NULL, status text NOT NULL, amount integer NOT NULL, coupon text);
INSERT INTO orders VALUES
  (1, '青木', '発送済み', 1200, 'A10'),
  (2, '北野', '発送済み', 3000, NULL),
  (3, '青木', '準備中', 800, NULL),
  (4, '中央', '取消', 5000, 'A10'),
  (5, '青木', '発送済み', 2500, 'B20'),
  (6, '北野', '準備中', 4000, NULL);
CREATE TABLE customers (name text PRIMARY KEY);
INSERT INTO customers VALUES ('青木'), ('北野'), ('中央'), ('恵比寿');`,
  sources: ['SELECT * FROM orders ORDER BY id'],
};

export const topic: SqlTopic = {
  slug: 'count',
  label: 'COUNT',
  title: 'SQLのCOUNTの使い方：条件付きの件数、COUNT(*)と列名の違い',
  description: 'SQLのCOUNTで行数を数える方法を、元の表と実行結果で解説。COUNT(*)・COUNT(1)・COUNT(列)の違い、NULLの扱い、条件付きの件数、複数条件、GROUP BY、DISTINCT、0件の表示までPostgreSQLで確かめられます。',
  lead: 'COUNTは、行の数を数える関数です。COUNT(*)は全部の行を、COUNT(列名)はその列がNULLでない行を数えます。6件の注文の表を使って、全体の件数から、条件付きの件数、グループごとの件数まで順に数えていきます。',
  sampleIntro: 'ordersは注文の表で、1行が1件の注文です。customerは顧客名、statusは注文の状態、amountは金額（円）、couponは使ったクーポンの番号です。couponがNULLの行は、クーポンを使わなかった注文です。',
  sampleTables: [
    {
      caption: 'orders：注文6件',
      headers: ['id（注文ID）', 'customer（顧客名）', 'status（状態）', 'amount（金額）', 'coupon（クーポン）'],
      rows: [
        ['1', '青木', '発送済み', '1200', 'A10'],
        ['2', '北野', '発送済み', '3000', 'NULL'],
        ['3', '青木', '準備中', '800', 'NULL'],
        ['4', '中央', '取消', '5000', 'A10'],
        ['5', '青木', '発送済み', '2500', 'B20'],
        ['6', '北野', '準備中', '4000', 'NULL'],
      ],
    },
  ],
  syntaxGuide: {
    heading: 'COUNTの基本構文と使い方',
    form: 'SELECT COUNT(*)\nFROM 表の名前\nWHERE 条件;',
    body: 'COUNTはSELECTの後ろに書きます。括弧の中を*にすると、行の数をそのまま数えます。WHEREは、条件に合う行だけを数えたいときに書きます。注文が全部で何件あるかを調べるSQLは、次のとおりです。',
  },
  syntax: 'SELECT COUNT(*)\nFROM orders;',
  sections: [
    {
      id: 'all-rows',
      heading: 'COUNT(*)で、表の行数を数える',
      body: 'COUNT(*)は、FROMに書いた表の行を数えます。ordersには注文が6件あるので、結果は6です。何行あっても、結果は1行にまとまります。列の名前は自動でcountになるので、ASで分かりやすい名前を付けておくと、後から読みやすくなります。',
      code: 'SELECT COUNT(*) AS order_count\nFROM orders;',
      resultTable: { headers: ['order_count'], rows: [['6']] },
    },
    {
      id: 'column',
      heading: 'COUNT(列名)は、NULLの行を数えない',
      body: '括弧の中に列名を書くと、その列がNULLでない行だけを数えます。couponに値があるのはidが1・4・5の3行なので、COUNT(coupon)は3です。COUNT(*)は値を見ずに行を数えるので6のままです。「何件あるか」はCOUNT(*)、「何件入力されているか」はCOUNT(列名)と使い分けます。2つの差の3が、クーポンを使わなかった注文の数です。',
      code: 'SELECT\n  COUNT(*) AS order_count,\n  COUNT(coupon) AS with_coupon,\n  COUNT(*) - COUNT(coupon) AS without_coupon\nFROM orders;',
      resultTable: { headers: ['order_count', 'with_coupon', 'without_coupon'], rows: [['6', '3', '3']] },
      links: [{ label: 'SUMやAVGなど、ほかの集計でのNULLの扱い', href: '/sql/null/#aggregate' }],
    },
    {
      id: 'count-one',
      heading: 'COUNT(1)とCOUNT(*)は、同じ件数になる',
      body: 'COUNT(1)という書き方も見かけます。1は「1列目」という意味ではなく、どの行でも1という値です。NULLになる行がないので、全部の行が数えられ、COUNT(*)と同じ6になります。idは主キーでNULLが入らないため、COUNT(id)も6です。行数を数えるときは、意図がそのまま伝わるCOUNT(*)をおすすめします。',
      code: 'SELECT\n  COUNT(*) AS all_rows,\n  COUNT(1) AS count_one,\n  COUNT(id) AS count_id\nFROM orders;',
      resultTable: { headers: ['all_rows', 'count_one', 'count_id'], rows: [['6', '6', '6']] },
    },
    {
      id: 'where',
      heading: 'WHEREで、条件に合う行だけを数える',
      body: '条件に合う件数だけを知りたいときは、WHEREを付けます。先にWHEREで行が絞られ、残った行をCOUNTが数えます。状態が「発送済み」の注文はidが1・2・5の3件なので、結果は3です。',
      code: "SELECT COUNT(*) AS shipped\nFROM orders\nWHERE status = '発送済み';",
      resultTable: { headers: ['shipped'], rows: [['3']] },
      links: [{ label: 'WHEREに書ける条件の一覧', href: '/sql/where/' }],
    },
    {
      id: 'multiple-conditions',
      heading: '複数の条件で数える（AND・OR）',
      body: '条件が2つ以上あるときは、WHEREの中でANDやORを使います。ここでは「発送済みで、2000円以上」の注文を数えています。発送済みの3件のうち、2000円以上はidが2（3000円）と5（2500円）なので、結果は2です。ANDをORに変えると「発送済みか、2000円以上」になり、idが3を除く5件になります。',
      code: "SELECT COUNT(*) AS shipped_2000_or_more\nFROM orders\nWHERE status = '発送済み'\n  AND amount >= 2000;",
      resultTable: { headers: ['shipped_2000_or_more'], rows: [['2']] },
    },
    {
      id: 'conditional',
      heading: '条件の違う件数を、1回のSQLで横に並べる（CASE）',
      body: 'WHEREで絞ると、ほかの状態の件数は数えられなくなります。発送済みと準備中の件数を並べて出すときは、COUNTの中にCASEを書きます。条件に合う行では1、合わない行ではNULLになり、COUNTはNULLを数えないので、合う行だけが数に入ります。ELSE 0は書きません。0はNULLではないので、付けると全部の行が数えられてしまいます。',
      code: "SELECT\n  COUNT(*) AS total,\n  COUNT(CASE WHEN status = '発送済み' THEN 1 END) AS shipped,\n  COUNT(CASE WHEN status = '準備中' THEN 1 END) AS preparing\nFROM orders;",
      resultTable: { headers: ['total', 'shipped', 'preparing'], rows: [['6', '3', '2']] },
      links: [{ label: 'CASEで条件ごとに集計する方法', href: '/sql/case/#conditional-count' }],
    },
    {
      id: 'filter',
      heading: 'PostgreSQLでは、FILTERで条件付きの件数を短く書ける',
      body: 'PostgreSQLでは、COUNT(*)の後ろにFILTER (WHERE 条件)を付けても、条件に合う行だけを数えられます。前の節と同じ結果で、CASEより短く、条件も読み取りやすくなります。FILTERが使えないデータベースもあるので、ほかの製品でも動かすSQLならCASEで書きます。',
      code: "SELECT\n  COUNT(*) AS total,\n  COUNT(*) FILTER (WHERE status = '発送済み') AS shipped,\n  COUNT(*) FILTER (WHERE status = '準備中') AS preparing\nFROM orders;",
      resultTable: { headers: ['total', 'shipped', 'preparing'], rows: [['6', '3', '2']] },
      links: [{ label: 'FILTERの使い方（SUM、AVGとの組み合わせ）', href: '/postgresql/filter/' }],
    },
    {
      id: 'group-by',
      heading: 'GROUP BYで、顧客ごとの件数を数える',
      body: 'GROUP BYを付けると、同じ値の行を1つのグループにまとめ、グループごとに数えます。青木さんは3件、北野さんは2件、中央さんは1件で、合わせると全体の6件になります。ここではORDER BYで件数の多い順に並べました。',
      code: 'SELECT customer, COUNT(*) AS order_count\nFROM orders\nGROUP BY customer\nORDER BY order_count DESC;',
      resultTable: { headers: ['customer', 'order_count'], rows: [['青木', '3'], ['北野', '2'], ['中央', '1']] },
      links: [{ label: 'GROUP BYの使い方（合計、平均、複数の列）', href: '/sql/group-by/' }],
    },
    {
      id: 'having',
      heading: '「2件以上」のように、件数で絞り込む（HAVING）',
      body: '数えた結果に条件を付けるときは、WHEREではなくHAVINGに書きます。ここでは注文が2件以上ある顧客だけを残したので、1件の中央さんが消えて2行になりました。WHEREは数える前の行を絞る句なので、COUNTを書くとエラーになります。',
      code: 'SELECT customer, COUNT(*) AS order_count\nFROM orders\nGROUP BY customer\nHAVING COUNT(*) >= 2\nORDER BY order_count DESC;',
      failing: {
        code: 'SELECT customer, COUNT(*) AS order_count\nFROM orders\nWHERE COUNT(*) >= 2\nGROUP BY customer;',
        error: 'aggregate functions are not allowed in WHERE',
      },
      resultTable: { headers: ['customer', 'order_count'], rows: [['青木', '3'], ['北野', '2']] },
      links: [
        { label: 'HAVINGの使い方', href: '/sql/having/' },
        { label: 'WHEREとHAVINGで、処理される順番がどう違うか', href: '/sql/execution-order/#having' },
      ],
    },
    {
      id: 'distinct',
      heading: 'COUNT(DISTINCT 列名)で、重複を除いて数える',
      body: '注文は6件ありますが、注文した顧客は青木・北野・中央の3人です。このように値の種類を数えるときは、列名の前にDISTINCTを書きます。COUNT(customer)は同じ人を何度も数えるので6、COUNT(DISTINCT customer)は1人を1回だけ数えるので3です。',
      code: 'SELECT\n  COUNT(customer) AS order_count,\n  COUNT(DISTINCT customer) AS customer_count\nFROM orders;',
      resultTable: { headers: ['order_count', 'customer_count'], rows: [['6', '3']] },
      links: [{ label: '複数の列の組み合わせで、種類を数える', href: '/sql/distinct/#count-distinct' }],
    },
    {
      id: 'zero-groups',
      heading: '注文のない顧客も、0件として出す（LEFT JOIN）',
      body: 'GROUP BYだけでは、注文が1件もない顧客は結果に出ません。ordersにその人の行がないためです。0件も出すには、次の顧客の表を左に置いてLEFT JOINし、注文側の列を数えます。恵比寿さんには注文がないので、つないだ行のorders.idはNULLになり、COUNT(orders.id)は0です。COUNT(*)と書くと、つないだ行そのものを数えて1になってしまいます。',
      table: { caption: 'customers：顧客4人', headers: ['name（顧客名）'], rows: [['青木'], ['北野'], ['中央'], ['恵比寿']] },
      code: 'SELECT\n  customers.name,\n  COUNT(orders.id) AS order_count,\n  COUNT(*) AS joined_rows\nFROM customers\nLEFT JOIN orders ON orders.customer = customers.name\nGROUP BY customers.name\nORDER BY order_count DESC, customers.name;',
      resultTable: { headers: ['name', 'order_count', 'joined_rows'], rows: [['青木', '3', '3'], ['北野', '2', '2'], ['中央', '1', '1'], ['恵比寿', '0', '1']] },
      links: [{ label: 'LEFT JOINで、相手のない行を残す仕組み', href: '/sql/left-join/' }],
    },
    {
      id: 'over',
      heading: '行をまとめずに、件数を横に付ける（COUNT OVER）',
      body: 'GROUP BYを使うと、注文1件ごとの金額などは見えなくなります。元の行を残したまま件数を付けるときは、COUNT(*)の後ろにOVERを書きます。OVER ()は全体の件数、OVER (PARTITION BY customer)は同じ顧客の件数です。6行のまま、青木さんの行にはどれも3が付きます。',
      code: 'SELECT\n  id,\n  customer,\n  amount,\n  COUNT(*) OVER () AS total,\n  COUNT(*) OVER (PARTITION BY customer) AS customer_orders\nFROM orders\nORDER BY id;',
      resultTable: { headers: ['id', 'customer', 'amount', 'total', 'customer_orders'], rows: [['1', '青木', '1200', '6', '3'], ['2', '北野', '3000', '6', '2'], ['3', '青木', '800', '6', '3'], ['4', '中央', '5000', '6', '1'], ['5', '青木', '2500', '6', '3'], ['6', '北野', '4000', '6', '2']] },
      links: [{ label: 'OVERとPARTITION BYの使い方', href: '/sql/window-functions/' }],
    },
    {
      id: 'ratio',
      heading: '件数から割合（％）を計算する',
      body: 'COUNTの結果は整数です。整数どうしの割り算は小数点以下が切り捨てられるので、3 / 6は0.5ではなく0になります。先に100.0を掛けて小数の計算にし、ROUNDで桁をそろえます。クーポンを使った注文は6件中3件なので、50.0％です。',
      code: 'SELECT\n  COUNT(coupon) / COUNT(*) AS integer_division,\n  ROUND(100.0 * COUNT(coupon) / COUNT(*), 1) AS coupon_percent\nFROM orders;',
      resultTable: { headers: ['integer_division', 'coupon_percent'], rows: [['0', '50.0']] },
      links: [{ label: 'ROUNDで小数点以下の桁をそろえる', href: '/sql/round/#digits' }],
    },
    {
      id: 'no-rows',
      heading: '該当する行がないとき、COUNTは0を返す',
      body: '10000円以上の注文は1件もありません。このときCOUNT(*)は、空の結果ではなく0を1行で返します。SUMは同じ場面で0ではなくNULLになるので、違いに注意してください。なお、GROUP BYを付けた場合は、グループが1つもできないので、結果は0行になります。',
      code: 'SELECT\n  COUNT(*) AS order_count,\n  SUM(amount) AS total_amount\nFROM orders\nWHERE amount >= 10000;',
      resultTable: { headers: ['order_count', 'total_amount'], rows: [['0', 'NULL']] },
    },
  ],
  mistakes: [
    {
      title: 'COUNT(条件)と書けば、条件に合う行だけを数えると考える',
      body: "COUNT(status = '準備中')の結果は、2ではなく6です。条件に合わない行の値はfalseで、falseはNULLではないので数えられます。条件に合う行だけを数えるには、WHERE、CASE、FILTERのどれかを使います。",
      code: "SELECT COUNT(status = '準備中') AS wrong_count\nFROM orders;",
    },
    {
      title: 'COUNT(*)と一緒に、集計していない列を書く',
      body: 'COUNT(*)は6行を1行にまとめますが、customerは行ごとに違うので、どの値を出せばよいか決まりません。顧客ごとの件数を出すならGROUP BY customerを付けます。全体の件数を各行の横に付けるなら、COUNT(*) OVER ()を使います。',
      code: 'SELECT customer, COUNT(*)\nFROM orders;',
      error: 'column "orders.customer" must appear in the GROUP BY clause or be used in an aggregate function',
    },
  ],
  notes: [
    {
      title: '1件でもあるかを調べるだけなら、EXISTSを使う',
      body: '「準備中の注文があるか」だけを知りたいなら、件数を最後まで数える必要はありません。EXISTSは、条件に合う行があるかどうかをtrueかfalseで返します。PostgreSQLの公式ドキュメントによると、副問い合わせは、行が1つでもあるかを判断できるところまでしか実行されないのがふつうです。',
      code: "SELECT EXISTS (\n  SELECT 1\n  FROM orders\n  WHERE status = '準備中'\n) AS has_preparing;",
      links: [{ label: 'EXISTSの使い方', href: '/sql/exists/' }],
    },
  ],
  faqs: [
    {
      question: 'COUNTとSUMは何が違いますか？',
      answer: 'COUNTは行の数、SUMは値の合計です。このページの表では、COUNT(amount)は注文の件数の6、SUM(amount)は金額の合計の16500になります。',
    },
    {
      question: 'COUNT(*)よりCOUNT(1)のほうが速いですか？',
      answer: 'PostgreSQLでは、速くするためにCOUNT(1)と書く必要はありません。どちらも全部の行を数え、結果も同じです。表全体を数えるときは、表かインデックスの全体を読むので、行数が多いほど時間がかかります。',
    },
    {
      question: 'NULLの行だけを数えるには、どうしますか？',
      answer: 'WHERE coupon IS NULLで絞ってからCOUNT(*)で数えます。COUNT(coupon)はNULLを数えないので、WHERE coupon IS NULLと組み合わせると必ず0になります。',
      links: [{ label: 'IS NULLでの判定', href: '/sql/null/#is-null' }],
    },
    {
      question: 'COUNTIFのような関数はありますか？',
      answer: 'PostgreSQLに、表計算ソフトのCOUNTIFのような関数はありません。1つの条件だけならWHERE、いくつかの条件を横に並べるならCOUNT(*) FILTER (WHERE 条件)か、COUNTの中のCASEで書きます。',
    },
    {
      question: '数えた結果の平均や最大を出せますか？',
      answer: 'MAX(COUNT(*))のように集計関数を重ねるとエラーになります。顧客ごとの件数を数えるSELECTをFROMの中か、WITHに置き、その結果に対してMAXやAVGを使います。',
      links: [{ label: 'WITHで集計を2段階に分ける', href: '/sql/with/' }],
    },
  ],
  references: [
    { label: 'PostgreSQL公式：集約関数', url: 'https://www.postgresql.org/docs/current/functions-aggregate.html', description: 'COUNT(*)とCOUNT(列)の違い、行がないときの結果、表全体を数えるときの性能' },
    { label: 'PostgreSQL公式：集約式', url: 'https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-AGGREGATES', description: '集計関数の中のDISTINCTと、FILTERの書き方' },
    { label: 'PostgreSQL公式：副問い合わせ式（EXISTS）', url: 'https://www.postgresql.org/docs/current/functions-subquery.html#FUNCTIONS-SUBQUERY-EXISTS', description: 'EXISTSの結果と、副問い合わせが実行される範囲' },
  ],
  related: ['group-by', 'having', 'distinct', 'case', 'null', 'where', 'window-functions', 'execution-order'],
  seeAlso: [{ label: 'FILTER（PostgreSQL）', href: '/postgresql/filter/' }],
  practiceCategory: 'group-by',
};
