import type { SqlTopic } from '../sqlTopics';

// customers は FROM と JOIN の節でだけ使う。冒頭の元の表には出さず、節の中の表で示す。
export const fixture = {
  setup: `CREATE TABLE orders (id integer PRIMARY KEY, customer text NOT NULL, status text NOT NULL, amount integer NOT NULL);
INSERT INTO orders VALUES
  (1, '青木', '支払済み', 3000),
  (2, '北野', '支払済み', 1500),
  (3, '青木', '支払済み', 4000),
  (4, '中央', '取消', 9000),
  (5, '北野', '支払済み', 2500),
  (6, '恵比寿', '支払済み', 1000);
CREATE TABLE customers (name text PRIMARY KEY, area text NOT NULL);
INSERT INTO customers VALUES ('青木', '東京'), ('北野', '大阪'), ('中央', '東京'), ('恵比寿', '東京');`,
  sources: ['SELECT * FROM orders ORDER BY id'],
};

export const topic: SqlTopic = {
  slug: 'execution-order',
  label: 'SQLの実行順序',
  title: 'SQLの実行順序とは？SELECT文が処理される順番を実行結果で解説',
  description: 'SQLのSELECT文は、書いた順ではなくFROM、WHERE、GROUP BY、HAVING、SELECT、ORDER BY、LIMITの順に処理されます。各段階の途中の結果を表で追い、WHEREで別名が使えない理由やHAVINGとの違いをPostgreSQLで確かめられます。',
  lead: 'SELECT文は、書いた順番どおりには処理されません。先にFROMで表を用意し、WHEREで行を絞り、最後のほうでSELECTの列を計算します。この順番を知ると、「WHEREで別名が使えない」「WHEREにCOUNTを書けない」といったエラーの理由が分かります。1つのSQLを段階ごとに分け、途中の結果を見ていきます。',
  sampleIntro: 'ordersは注文の表で、1行が1件の注文です。customerは顧客名、statusは支払いの状態、amountは金額（円）です。このページでは「支払済みの注文を顧客ごとに合計し、合計が2000円以上の顧客を、多い順に1人だけ出す」SQLを、途中で区切りながら実行します。',
  sampleTables: [
    {
      caption: 'orders：注文6件',
      headers: ['id（注文ID）', 'customer（顧客名）', 'status（状態）', 'amount（金額）'],
      rows: [
        ['1', '青木', '支払済み', '3000'],
        ['2', '北野', '支払済み', '1500'],
        ['3', '青木', '支払済み', '4000'],
        ['4', '中央', '取消', '9000'],
        ['5', '北野', '支払済み', '2500'],
        ['6', '恵比寿', '支払済み', '1000'],
      ],
    },
  ],
  syntaxGuide: {
    heading: 'SELECT文の書く順番と、実行される順番',
    form: 'SELECT 列, 集計          -- 5\nFROM 表1                 -- 1\nJOIN 表2 ON 条件         -- 1\nWHERE 行の条件           -- 2\nGROUP BY 列              -- 3\nHAVING グループの条件    -- 4\nORDER BY 列              -- 6\nLIMIT 件数;              -- 7',
    body: '右の番号が、処理される順番です。書くときは先頭にあるSELECTが、処理では5番目になります。この順番は、結果がどう決まるかを表す決まりです。SELECTにDISTINCTを付けた場合は、5の後、6の前に重複が除かれます。次のSQLには、JOIN以外の句がすべて入っています。',
  },
  syntax: "SELECT customer, SUM(amount) AS total\nFROM orders\nWHERE status = '支払済み'\nGROUP BY customer\nHAVING SUM(amount) >= 2000\nORDER BY total DESC\nLIMIT 1;",
  sections: [
    {
      id: 'from',
      heading: '1. FROMとJOINで、元になる行を用意する',
      body: '最初に処理されるのはFROMです。JOINがあれば、ここで表をつなぎます。次のcustomersをつなぐと、注文6件のそれぞれに地域が付いた、6行の表ができます。この後の句は、すべてこの表を材料にします。SELECTより先に表が決まるので、JOINで付けた表の別名は、SELECTやWHEREでも使えます。',
      table: { caption: 'customers：顧客4人', headers: ['name（顧客名）', 'area（地域）'], rows: [['青木', '東京'], ['北野', '大阪'], ['中央', '東京'], ['恵比寿', '東京']] },
      code: 'SELECT o.id, o.customer, c.area, o.status, o.amount\nFROM orders AS o\nJOIN customers AS c ON c.name = o.customer\nORDER BY o.id;',
      resultTable: { headers: ['id', 'customer', 'area', 'status', 'amount'], rows: [['1', '青木', '東京', '支払済み', '3000'], ['2', '北野', '大阪', '支払済み', '1500'], ['3', '青木', '東京', '支払済み', '4000'], ['4', '中央', '東京', '取消', '9000'], ['5', '北野', '大阪', '支払済み', '2500'], ['6', '恵比寿', '東京', '支払済み', '1000']] },
      links: [{ label: 'INNER JOINの使い方', href: '/sql/inner-join/' }],
    },
    {
      id: 'where',
      heading: '2. WHEREで、行を絞る',
      body: 'ここからは、ordersだけのSQLに戻ります。FROMの次はWHEREです。1行ずつ条件を確かめ、合わない行を外します。取消になった中央さんの注文が外れ、5行が残りました。まだ集計はしていないので、この段階で合計や件数を条件にすることはできません。',
      code: "SELECT id, customer, status, amount\nFROM orders\nWHERE status = '支払済み'\nORDER BY id;",
      resultTable: { headers: ['id', 'customer', 'status', 'amount'], rows: [['1', '青木', '支払済み', '3000'], ['2', '北野', '支払済み', '1500'], ['3', '青木', '支払済み', '4000'], ['5', '北野', '支払済み', '2500'], ['6', '恵比寿', '支払済み', '1000']] },
      links: [{ label: 'WHEREの使い方', href: '/sql/where/' }],
    },
    {
      id: 'group-by',
      heading: '3. GROUP BYで、残った行をまとめる',
      body: 'WHEREで残った5行を、顧客ごとにまとめます。青木さんは3000円と4000円で7000円、北野さんは1500円と2500円で4000円、恵比寿さんは1000円です。中央さんの行はWHEREで外れているので、グループそのものができません。ここから先は、1行が1件の注文ではなく、1人の顧客を表します。',
      code: "SELECT customer, SUM(amount) AS total\nFROM orders\nWHERE status = '支払済み'\nGROUP BY customer\nORDER BY customer;",
      resultTable: { headers: ['customer', 'total'], rows: [['北野', '4000'], ['恵比寿', '1000'], ['青木', '7000']] },
      links: [{ label: 'GROUP BYの使い方', href: '/sql/group-by/' }],
    },
    {
      id: 'having',
      heading: '4. HAVINGで、グループを絞る（WHEREとの違い）',
      body: 'HAVINGは、まとめた後のグループに条件を付けます。合計が2000円以上の青木さんと北野さんが残り、1000円の恵比寿さんが外れました。WHEREとの違いは、処理される時点です。WHEREは集計の前なので行の条件を、HAVINGは集計の後なので合計や件数の条件を書きます。WHEREに集計を書くと、まだ計算できないのでエラーになります。',
      code: "SELECT customer, SUM(amount) AS total\nFROM orders\nWHERE status = '支払済み'\nGROUP BY customer\nHAVING SUM(amount) >= 2000\nORDER BY customer;",
      failing: {
        code: 'SELECT customer, SUM(amount) AS total\nFROM orders\nWHERE SUM(amount) >= 2000\nGROUP BY customer;',
        error: 'aggregate functions are not allowed in WHERE',
      },
      resultTable: { headers: ['customer', 'total'], rows: [['北野', '4000'], ['青木', '7000']] },
      links: [{ label: 'HAVINGの使い方', href: '/sql/having/' }],
    },
    {
      id: 'select-alias',
      heading: '5. SELECTで列を計算し、別名を付ける',
      body: 'SELECTに書いた式は、行やグループが決まってから計算され、ASの別名もここで付きます。そのため、先に処理されるWHEREでは別名を使えません。税込みの金額で絞るときは、別名ではなく元の式をWHEREにもう一度書きます。税込みで3000円以上なのは、idが1と3と4の3件です。',
      code: 'SELECT id, amount * 1.1 AS amount_with_tax\nFROM orders\nWHERE amount * 1.1 >= 3000\nORDER BY id;',
      failing: {
        code: 'SELECT id, amount * 1.1 AS amount_with_tax\nFROM orders\nWHERE amount_with_tax >= 3000;',
        error: 'column "amount_with_tax" does not exist',
      },
      resultTable: { headers: ['id', 'amount_with_tax'], rows: [['1', '3300'], ['3', '4400'], ['4', '9900']] },
    },
    {
      id: 'order-by',
      heading: '6. ORDER BYでは、SELECTの別名を使える',
      body: 'ORDER BYはSELECTの後に処理されるので、別名のtotalで並べ替えられます。合計の多い順に、青木さん、北野さんと並びました。WHEREでは使えない別名がORDER BYで使えるのは、処理の順番が後だからです。',
      code: "SELECT customer, SUM(amount) AS total\nFROM orders\nWHERE status = '支払済み'\nGROUP BY customer\nHAVING SUM(amount) >= 2000\nORDER BY total DESC;",
      resultTable: { headers: ['customer', 'total'], rows: [['青木', '7000'], ['北野', '4000']] },
      links: [{ label: 'ORDER BYの使い方', href: '/sql/order-by/' }],
    },
    {
      id: 'limit',
      heading: '7. LIMITで、最後に件数を絞る',
      body: 'LIMITは最後に処理されます。並べ替えが終わった後の先頭から数えるので、ORDER BY total DESCとLIMIT 1で「合計が一番多い顧客」になります。集計する前の行が1件に減るわけではなく、青木さんの合計は7000円のままです。これで、最初に挙げたSQLの結果になりました。',
      code: "SELECT customer, SUM(amount) AS total\nFROM orders\nWHERE status = '支払済み'\nGROUP BY customer\nHAVING SUM(amount) >= 2000\nORDER BY total DESC\nLIMIT 1;",
      resultTable: { headers: ['customer', 'total'], rows: [['青木', '7000']] },
      links: [{ label: 'LIMITとOFFSETの使い方', href: '/sql/limit-offset/' }],
    },
    {
      id: 'alias-table',
      heading: '別名を使える句と、使えない句（GROUP BYは例外）',
      body: '順番どおりに考えると、SELECTより先のGROUP BYでも別名は使えないはずです。しかしPostgreSQLでは、GROUP BYに限り、SELECTの別名を書けます。下の例は、金額を2000円で分けたprice_rangeという別名で、行をまとめています。HAVINGでは使えません。GROUP BYでの扱いはデータベースによって違うので、ほかの製品では元の式を書くほうが確実です。',
      table: {
        headers: ['句', 'SELECTで付けた別名を使えるか（PostgreSQL）'],
        rows: [['WHERE', '使えない'], ['GROUP BY', '使える'], ['HAVING', '使えない'], ['ORDER BY', '使える']],
      },
      code: "SELECT\n  CASE WHEN amount >= 2000 THEN '2000円以上' ELSE '2000円未満' END AS price_range,\n  COUNT(*) AS order_count\nFROM orders\nGROUP BY price_range\nORDER BY order_count DESC;",
      failing: {
        code: 'SELECT customer, SUM(amount) AS total\nFROM orders\nGROUP BY customer\nHAVING total >= 2000;',
        error: 'column "total" does not exist',
      },
      resultTable: { headers: ['price_range', 'order_count'], rows: [['2000円以上', '4'], ['2000円未満', '2']] },
    },
    {
      id: 'subquery',
      heading: '計算した列で絞りたいときは、サブクエリかWITHで順番を変える',
      body: 'サブクエリはFROMの中に置けるので、外側のWHEREより先に処理されます。内側で別名を付けておけば、外側のWHEREで使えます。長い式を2回書かずに済み、書き間違いも減ります。WITHを使っても同じことができます。',
      code: 'SELECT id, amount_with_tax\nFROM (\n  SELECT id, amount * 1.1 AS amount_with_tax\n  FROM orders\n) AS taxed\nWHERE amount_with_tax >= 3000\nORDER BY id;',
      resultTable: { headers: ['id', 'amount_with_tax'], rows: [['1', '3300'], ['3', '4400'], ['4', '9900']] },
      links: [
        { label: 'サブクエリの使い方', href: '/sql/subquery/' },
        { label: 'WITH（CTE）で段階に分ける', href: '/sql/with/' },
      ],
    },
    {
      id: 'window',
      heading: 'ウィンドウ関数は、HAVINGの後に計算される',
      body: 'ROW_NUMBERやRANKなどのウィンドウ関数は、WHERE、GROUP BY、HAVINGが終わった後に計算されます。そのためWHEREに書くとエラーになります。「顧客ごとに金額の一番大きい注文」を出すときは、内側で番号を付け、外側のWHEREで1番だけを残します。',
      code: 'SELECT customer, id, amount\nFROM (\n  SELECT\n    customer,\n    id,\n    amount,\n    ROW_NUMBER() OVER (PARTITION BY customer ORDER BY amount DESC) AS rn\n  FROM orders\n) AS numbered\nWHERE rn = 1\nORDER BY amount DESC;',
      failing: {
        code: 'SELECT customer, id, amount\nFROM orders\nWHERE ROW_NUMBER() OVER (PARTITION BY customer ORDER BY amount DESC) = 1;',
        error: 'window functions are not allowed in WHERE',
      },
      resultTable: { headers: ['customer', 'id', 'amount'], rows: [['中央', '4', '9000'], ['青木', '3', '4000'], ['北野', '5', '2500'], ['恵比寿', '6', '1000']] },
      links: [{ label: 'グループごとに上位の行を取り出す', href: '/sql/window-functions/#top-n' }],
    },
  ],
  mistakes: [],
  notes: [
    {
      title: '実際の処理は、結果が変わらない範囲で並べ替えられる',
      body: 'ここまでの順番は、結果がどう決まるかを説明するためのものです。PostgreSQLは、同じ結果になる範囲で、速く終わる手順を選びます。どんな手順を選んだかは、EXPLAINで確かめられます。下の実行計画は、内側の行から先に処理されると読みます。WHEREの条件は、表を読む段階（Seq Scan）のFilterとして一緒に処理されています。',
      code: "EXPLAIN (COSTS OFF)\nSELECT customer, SUM(amount) AS total\nFROM orders\nWHERE status = '支払済み'\nGROUP BY customer;",
      links: [{ label: 'EXPLAINの読み方', href: '/sql/explain/' }],
    },
  ],
  faqs: [
    {
      question: 'SQLは、上から順番に実行されるのではないですか？',
      answer: '1つのSELECT文の中では、書いた順ではなく、FROM、WHERE、GROUP BY、HAVING、SELECT、ORDER BY、LIMITの順に処理されたのと同じ結果になります。セミコロンで区切って複数の文を並べた場合は、上の文から順に実行されます。',
    },
    {
      question: 'JOINとWHEREは、どちらが先ですか？',
      answer: 'JOINが先です。ONの条件で表をつないだ後に、WHEREで行を絞ります。INNER JOINでは、条件をONとWHEREのどちらに書いても同じ行が残ります。LEFT JOINでは、右の表の条件をWHEREに書くと、相手のなかった行まで外れるので、結果が変わります。',
      links: [{ label: 'LEFT JOINで、ONとWHEREに書く条件の違い', href: '/sql/left-join/' }],
    },
    {
      question: 'DISTINCTは、いつ処理されますか？',
      answer: 'SELECTで列を計算した後、ORDER BYで並べ替える前です。WHEREやGROUP BYで残った行から、SELECTの列がすべて同じ行をまとめます。',
      links: [{ label: 'DISTINCTの使い方', href: '/sql/distinct/' }],
    },
    {
      question: '条件をWHEREに書くと、HAVINGより速くなりますか？',
      answer: '集計の前に外せる行は、WHEREで外すのが基本です。まとめる行が少なくなるためです。HAVINGには、合計や件数のように、集計しないと決まらない条件を書きます。',
    },
  ],
  references: [
    { label: 'PostgreSQL公式：SELECT', url: 'https://www.postgresql.org/docs/current/sql-select.html', description: 'SELECT文が処理される順番と、別名を使える句' },
    { label: 'PostgreSQL公式：テーブル式', url: 'https://www.postgresql.org/docs/current/queries-table-expressions.html', description: 'FROM、WHERE、GROUP BY、HAVINGが順に表を変えていく仕組み' },
    { label: 'PostgreSQL公式：ウィンドウ関数', url: 'https://www.postgresql.org/docs/current/tutorial-window.html', description: 'ウィンドウ関数を書ける場所と、計算される順番' },
  ],
  related: ['select', 'where', 'group-by', 'having', 'order-by', 'limit-offset', 'distinct', 'subquery', 'with', 'window-functions', 'explain'],
  practiceCategory: 'having',
  practiceQuestionId: 'having-04',
};
