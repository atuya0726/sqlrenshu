import type { SqlTopic } from '../sqlTopics';

export const fixture = {
  setup: `CREATE TABLE order_sheet (order_id integer PRIMARY KEY, ordered_on date NOT NULL, customer_name text NOT NULL, items text NOT NULL);
INSERT INTO order_sheet VALUES (1, '2026-12-01', '青木商店', 'ノート×2、ペン×5'), (2, '2026-12-02', '北野物産', 'ノート×1'), (3, '2026-12-03', '青木商店', 'ペン×3、消しゴム×1');
CREATE TABLE order_lines (order_id integer, product_id integer, ordered_on date NOT NULL, customer_id integer NOT NULL, customer_name text NOT NULL, product_name text NOT NULL, price integer NOT NULL, quantity integer NOT NULL, PRIMARY KEY (order_id, product_id));
INSERT INTO order_lines VALUES (1, 10, '2026-12-01', 1, '青木商店', 'ノート', 200, 2), (1, 20, '2026-12-01', 1, '青木商店', 'ペン', 120, 5), (2, 10, '2026-12-02', 2, '北野物産', 'ノート', 200, 1), (3, 20, '2026-12-03', 1, '青木商店', 'ペン', 120, 3), (3, 30, '2026-12-03', 1, '青木商店', '消しゴム', 80, 1);`,
  sources: ['SELECT * FROM order_sheet ORDER BY order_id', 'SELECT * FROM order_lines ORDER BY order_id, product_id'],
};

export const topic: SqlTopic = {
  slug: 'normalization',
  label: '正規化',
  title: 'データベースの正規化とは？第一〜第三正規形を注文の表で順番に解説',
  description: 'データベースの正規化を、注文の表をSQLで少しずつ分けながら解説。更新で起こる食い違い、第一正規形・第二正規形・第三正規形の違い、関数従属の確かめ方、分けた表の主キーと外部キー、JOINで元に戻す方法を、実行結果と演習で学べます。',
  lead: '正規化とは、同じ事実を何か所にも書かないように、表を分けることです。1つの大きな注文の表を、第一正規形、第二正規形、第三正規形の順に、顧客・商品・注文・明細の4つの表へ分けていきます。用語を覚えるより先に、なぜ分けるのかをデータで確かめましょう。',
  sampleIntro: 'どちらも同じ3件の注文です。order_sheetは紙の伝票のように、1つの欄に商品をまとめて書いた表です。order_linesは、1行に商品を1つずつ書き、顧客と商品の番号や価格も入れた表です。このページの各節は、いつもこの2つの表がある状態から始めます。',
  sampleTables: [
    { caption: 'order_sheet：1つの欄に商品をまとめて書いた注文の表', headers: ['order_id（注文ID）', 'ordered_on（注文日）', 'customer_name（顧客名）', 'items（商品と数量）'], rows: [['1', '2026-12-01', '青木商店', 'ノート×2、ペン×5'], ['2', '2026-12-02', '北野物産', 'ノート×1'], ['3', '2026-12-03', '青木商店', 'ペン×3、消しゴム×1']] },
    { caption: 'order_lines：1行に商品を1つずつ書いた注文の表（order_idとproduct_idの組み合わせが主キー）', headers: ['order_id（注文ID）', 'product_id（商品ID）', 'ordered_on（注文日）', 'customer_id（顧客ID）', 'customer_name（顧客名）', 'product_name（商品名）', 'price（価格）', 'quantity（数量）'], rows: [
      ['1', '10', '2026-12-01', '1', '青木商店', 'ノート', '200', '2'],
      ['1', '20', '2026-12-01', '1', '青木商店', 'ペン', '120', '5'],
      ['2', '10', '2026-12-02', '2', '北野物産', 'ノート', '200', '1'],
      ['3', '20', '2026-12-03', '1', '青木商店', 'ペン', '120', '3'],
      ['3', '30', '2026-12-03', '1', '青木商店', '消しゴム', '80', '1'],
    ] },
  ],
  syntaxGuide: {
    heading: '正規化の3つの段階',
    form: '第一正規形：1つの欄に、値を1つだけ入れる\n第二正規形：主キーの一部だけで決まる列を、別の表に分ける\n第三正規形：主キー以外の列から決まる列を、別の表に分ける',
    formLang: 'text',
    body: '段階は順番に進めます。第二正規形は第一正規形を、第三正規形は第二正規形を満たしていることが前提です。表を分けるときは、分けたい列だけを重複なしで取り出します。下の例は、order_linesから商品の情報だけを取り出したものです。5行の注文から、3つの商品が1行ずつ残ります。',
  },
  syntax: `SELECT DISTINCT product_id, product_name, price
FROM order_lines
ORDER BY product_id;`,
  sections: [
    {
      heading: '正規化しない表では、同じ事実が何度も書かれる',
      id: 'redundancy',
      body: '「顧客1の名前は青木商店」という事実は、本来1つだけです。ところがorder_linesでは、注文の明細が増えるたびに顧客名も書き足されます。下のSQLで数えると、青木商店という名前は4行に書かれています。この重複が、次の節で見る食い違いの原因になります。',
      code: `SELECT customer_id, customer_name, COUNT(*) AS written_rows
FROM order_lines
GROUP BY customer_id, customer_name
ORDER BY customer_id;`,
      resultTable: { headers: ['customer_id', 'customer_name', 'written_rows'], rows: [['1', '青木商店', '4'], ['2', '北野物産', '1']] },
      links: [{ label: 'GROUP BYとCOUNTで、値ごとに行を数える', href: '/sql/group-by/' }],
    },
    {
      heading: '重複があると、更新・追加・削除で困ることが起きる',
      id: 'anomalies',
      body: '同じ事実が何行にもあると、一部だけを直したときに食い違います。下の例は、青木商店の名前が変わったので直したつもりが、注文1の行だけを更新してしまったものです。結果には、顧客1の名前が2つ出てきます。どちらが正しいかは、表を見ても分かりません。追加と削除でも、下の表のような問題が起きます。',
      table: {
        headers: ['操作', 'order_linesで起こる問題'],
        rows: [
          ['更新', '一部の行だけを直すと、同じ顧客に2つの名前が残る'],
          ['追加', 'まだ一度も売れていない商品は、注文がないので登録できない'],
          ['削除', '北野物産のただ1件の注文を消すと、北野物産という顧客の情報も消える'],
        ],
      },
      code: `UPDATE order_lines
SET customer_name = '青木文具店'
WHERE order_id = 1;

SELECT DISTINCT customer_id, customer_name
FROM order_lines
WHERE customer_id = 1;`,
      resultTable: { headers: ['customer_id', 'customer_name'], rows: [['1', '青木商店'], ['1', '青木文具店']] },
    },
    {
      heading: '第一正規形：1つの欄に、値を1つだけ入れる',
      id: 'first-normal-form',
      body: 'order_sheetのitemsには、「ノート×2、ペン×5」のように複数の商品と数量が入っています。これではペンの合計数を求めるにも、文字列を切り分けなければなりません。1行に1商品となるように行を分けると、第一正規形になります。下のSQLは、読点で分けて行にし、×の前後を商品名と数量の列にしています。商品1、商品2、商品3のように、同じ種類の列を横に並べた表も同じ問題を持つので、行に分けます。',
      code: `SELECT s.order_id,
  split_part(item, '×', 1) AS product_name,
  split_part(item, '×', 2)::integer AS quantity
FROM order_sheet AS s
CROSS JOIN LATERAL string_to_table(s.items, '、') AS item
ORDER BY s.order_id, quantity DESC;`,
      resultTable: { headers: ['order_id', 'product_name', 'quantity'], rows: [['1', 'ペン', '5'], ['1', 'ノート', '2'], ['2', 'ノート', '1'], ['3', 'ペン', '3'], ['3', '消しゴム', '1']] },
      links: [{ label: '文字列を区切り文字で分ける（SPLIT_PART）', href: '/sql/string-functions/' }],
    },
    {
      heading: '関数従属：どの列が決まれば、どの列が決まるか',
      id: 'functional-dependency',
      body: '商品IDが決まれば、商品名と価格は1つに決まります。このとき「商品名と価格は、商品IDに関数従属する」といいます。第二正規形からは、この関係をもとに表を分けます。下のSQLは、商品IDごとに、違う値がいくつあるかを数えています。商品名と価格はどれも1種類、数量は2種類ある商品があります。数量は、商品だけでは決まりません。ただし、これで分かるのは今のデータに矛盾がないことだけです。本当に1つに決まるかは、仕事の決まりを確認して判断します。',
      table: {
        headers: ['決める列', '決まる列'],
        rows: [
          ['product_id（商品ID）', 'product_name、price'],
          ['order_id（注文ID）', 'ordered_on、customer_id'],
          ['customer_id（顧客ID）', 'customer_name'],
          ['order_id と product_id の組み合わせ', 'quantity'],
        ],
      },
      code: `SELECT product_id,
  COUNT(DISTINCT product_name) AS names,
  COUNT(DISTINCT price) AS prices,
  COUNT(DISTINCT quantity) AS quantities
FROM order_lines
GROUP BY product_id
ORDER BY product_id;`,
      resultTable: { headers: ['product_id', 'names', 'prices', 'quantities'], rows: [['10', '1', '1', '2'], ['20', '1', '1', '2'], ['30', '1', '1', '1']] },
      links: [{ label: '重複を除いて数える（COUNT DISTINCT）', href: '/sql/count/' }],
    },
    {
      heading: '第二正規形：主キーの一部だけで決まる列を分ける（商品）',
      id: 'second-normal-form',
      body: 'order_linesの主キーは、order_idとproduct_idの組み合わせです。ところが商品名と価格は、product_idだけで決まります。このような「主キーの一部だけに従属する列」を別の表に出すと、第二正規形に近づきます。下の例では、商品の表productsを作り、まだ売れていない商品40も追加しています。注文がなくても商品を登録できるようになりました。',
      code: `CREATE TABLE products AS
SELECT DISTINCT product_id, product_name, price
FROM order_lines;

ALTER TABLE products ADD PRIMARY KEY (product_id);

INSERT INTO products (product_id, product_name, price)
VALUES (40, '定規', 150);

SELECT *
FROM products
ORDER BY product_id;`,
      resultTable: { headers: ['product_id', 'product_name', 'price'], rows: [['10', 'ノート', '200'], ['20', 'ペン', '120'], ['30', '消しゴム', '80'], ['40', '定規', '150']] },
    },
    {
      heading: '第二正規形：注文IDだけで決まる列も分ける',
      id: 'split-orders',
      body: '注文日と顧客は、order_idだけで決まります。これも主キーの一部だけに従属する列なので、注文の表に分けます。元の表に残るのは、注文IDと商品IDの両方がないと決まらない数量だけです。これで第二正規形になりました。ただし、下の結果には青木商店がまだ2回出てきます。この重複をなくすのが、次の第三正規形です。',
      code: `CREATE TABLE orders AS
SELECT DISTINCT order_id, ordered_on, customer_id, customer_name
FROM order_lines;

SELECT *
FROM orders
ORDER BY order_id;`,
      resultTable: { headers: ['order_id', 'ordered_on', 'customer_id', 'customer_name'], rows: [['1', '2026-12-01', '1', '青木商店'], ['2', '2026-12-02', '2', '北野物産'], ['3', '2026-12-03', '1', '青木商店']] },
    },
    {
      heading: '第三正規形：主キー以外の列から決まる列を分ける（顧客）',
      id: 'third-normal-form',
      body: '注文の表の主キーはorder_idですが、顧客名を直接決めているのはcustomer_idです。「注文IDが決まると顧客IDが決まり、顧客IDが決まると顧客名が決まる」という間接的な関係を、推移的関数従属と呼びます。顧客名を顧客の表に移し、注文の表にはcustomer_idだけを残すと、第三正規形になります。下の例では、名前の変更が1行の更新で済み、食い違いは起こりません。',
      code: `CREATE TABLE customers AS
SELECT DISTINCT customer_id, customer_name
FROM order_lines;

ALTER TABLE customers ADD PRIMARY KEY (customer_id);

UPDATE customers
SET customer_name = '青木文具店'
WHERE customer_id = 1;

SELECT *
FROM customers
ORDER BY customer_id;`,
      resultTable: { headers: ['customer_id', 'customer_name'], rows: [['1', '青木文具店'], ['2', '北野物産']] },
    },
    {
      heading: '分けた4つの表を作り、JOINで元の形に戻す',
      id: 'final-tables',
      body: '正規化が終わると、注文の表は顧客・注文・明細・商品の4つに分かれます。表どうしは、主キーと外部キーでつなぎます。下のSQLは、4つの表を作ってorder_linesから行を移し、最後にJOINで元の5行に戻しています。同じ行が戻ってくるので、分けても情報は失われていません。金額は価格と数量から計算できるので、列として持たせず、表示するときに計算します。',
      figure: {
        caption: '第三正規形まで分けた4つの表。PKは主キー、FKは外部キー、鳥の足の形をした側が「多」です。',
        entities: [
          { name: 'customers', columns: [['customer_id', 'PK'], ['customer_name']] },
          { name: 'orders', columns: [['order_id', 'PK'], ['ordered_on'], ['customer_id', 'FK']] },
          { name: 'order_items', columns: [['order_id', 'PK,FK'], ['product_id', 'PK,FK'], ['quantity']] },
          { name: 'products', columns: [['product_id', 'PK'], ['product_name'], ['price']] },
        ],
        relations: [['one', 'zero-or-many'], ['one', 'one-or-many'], ['zero-or-many', 'one']],
      },
      code: `CREATE TABLE customers (
  customer_id integer PRIMARY KEY,
  customer_name text NOT NULL
);
CREATE TABLE products (
  product_id integer PRIMARY KEY,
  product_name text NOT NULL,
  price integer NOT NULL
);
CREATE TABLE orders (
  order_id integer PRIMARY KEY,
  ordered_on date NOT NULL,
  customer_id integer NOT NULL REFERENCES customers (customer_id)
);
CREATE TABLE order_items (
  order_id integer REFERENCES orders (order_id),
  product_id integer REFERENCES products (product_id),
  quantity integer NOT NULL,
  PRIMARY KEY (order_id, product_id)
);

INSERT INTO customers
SELECT DISTINCT customer_id, customer_name FROM order_lines;
INSERT INTO products
SELECT DISTINCT product_id, product_name, price FROM order_lines;
INSERT INTO orders
SELECT DISTINCT order_id, ordered_on, customer_id FROM order_lines;
INSERT INTO order_items
SELECT order_id, product_id, quantity FROM order_lines;

SELECT o.order_id, c.customer_name, p.product_name,
  p.price * i.quantity AS amount
FROM order_items AS i
JOIN orders AS o ON o.order_id = i.order_id
JOIN customers AS c ON c.customer_id = o.customer_id
JOIN products AS p ON p.product_id = i.product_id
ORDER BY o.order_id, p.product_id;`,
      resultTable: { headers: ['order_id', 'customer_name', 'product_name', 'amount'], rows: [['1', '青木商店', 'ノート', '400'], ['1', '青木商店', 'ペン', '600'], ['2', '北野物産', 'ノート', '200'], ['3', '青木商店', 'ペン', '360'], ['3', '青木商店', '消しゴム', '80']] },
      links: [{ label: 'ER図の記号の読み方と書き方', href: '/sql/er-diagram/' }, { label: '主キーと外部キーの違い', href: '/sql/primary-key-foreign-key/' }, { label: '複数の表を結合する（INNER JOIN）', href: '/sql/inner-join/' }],
    },
    {
      heading: '注文したときの価格は、重複に見えても明細に残す',
      id: 'price-at-order',
      body: '同じ値でも、意味が違えば別の事実です。productsの価格は「今の価格」で、値上げをすれば変わります。注文の金額をその価格で計算すると、過去の注文の金額まで変わってしまいます。「注文したときの価格」は注文と商品の組み合わせで決まる事実なので、明細に列を作って残します。下の例では、ノートを250円に値上げしても、注文したときの200円は変わりません。',
      code: `CREATE TABLE products AS
SELECT DISTINCT product_id, product_name, price
FROM order_lines;

CREATE TABLE order_items AS
SELECT order_id, product_id, quantity, price AS unit_price
FROM order_lines;

UPDATE products
SET price = 250
WHERE product_id = 10;

SELECT i.order_id, p.price AS current_price, i.unit_price, i.unit_price * i.quantity AS amount
FROM order_items AS i
JOIN products AS p ON p.product_id = i.product_id
WHERE i.product_id = 10
ORDER BY i.order_id;`,
      resultTable: { headers: ['order_id', 'current_price', 'unit_price', 'amount'], rows: [['1', '250', '200', '400'], ['2', '250', '200', '200']] },
    },
  ],
  mistakes: [
    {
      title: '名前が同じだからと、1つの顧客にまとめる',
      body: 'order_sheetには顧客IDがなく、顧客名しかありません。名前で重複を除くと、同じ名前の別の顧客が1つにまとまってしまいます。分ける前に、顧客を見分ける番号を用意し、同じ名前の行が本当に同じ顧客かどうかを確認します。',
    },
    {
      title: '分けた表に、つなぐための列を残さない',
      body: '顧客の表を分けたあと、注文の表から顧客名と一緒にcustomer_idまで消すと、どの顧客の注文か分からなくなります。分けた先の主キーは、元の表に外部キーとして残します。',
    },
  ],
  notes: [
    {
      title: '主キーが1列だけなら、第二正規形で分ける列はない',
      body: '第二正規形で探すのは「主キーの一部だけで決まる列」です。主キーが1列だけの表には、一部というものがありません。ほかに行を決められる列の組み合わせがなければ、第一正規形の表はそのまま第二正規形を満たします。次は、第三正規形の「主キー以外の列から決まる列」を探します。',
    },
    {
      title: '今の表に食い違いがないかは、HAVINGで調べられる',
      body: 'すでに使っている表を分けるときは、先に食い違いを探します。同じ商品IDに2つ以上の商品名があれば、下のSQLに出てきます。この表には食い違いがないので、結果は0行です。',
      code: `SELECT product_id, COUNT(DISTINCT product_name) AS names
FROM order_lines
GROUP BY product_id
HAVING COUNT(DISTINCT product_name) > 1;`,
      links: [{ label: 'HAVINGで、集計した結果を絞り込む', href: '/sql/having/' }],
    },
  ],
  faqs: [
    { question: '正規化はどこまで行えばよい？', answer: '日々の更新がある表では、まず第三正規形を目安にします。更新・追加・削除で困る重複の多くは、ここまででなくなります。その先にはボイス・コッド正規形、第四正規形、第五正規形もあり、主キーの候補が複数あって重なっている表などで検討します。' },
    { question: '正規化のデメリットは？', answer: '表が増えるので、1つの画面を出すためのJOINが増えます。行数や条件によっては、検索が遅くなることがあります。まず正規化した表で作り、遅いSQLが見つかったら、インデックスや集計結果の保存を検討します。', links: [{ label: 'よく使うJOINに名前を付けて保存する（ビュー）', href: '/sql/create-view/' }] },
    { question: '非正規化とは？', answer: '検索を速くするためなどの理由で、分けた表をまとめたり、計算した値を列に持たせたりすることです。重複が戻るので、値がずれないように更新する仕組みが必要になります。最初から分けていない表は「非正規形」と呼び、意図してまとめ直す非正規化とは区別します。' },
    { question: '第二正規形と第三正規形の違いは？', answer: '分ける列を決めているものが違います。第二正規形で分けるのは、複合主キーの一部だけで決まる列です。このページでは、商品IDだけで決まる商品名が当てはまります。第三正規形で分けるのは、主キーではない列から決まる列です。顧客IDから決まる顧客名が当てはまります。' },
    { question: '正規化とER図は、どちらを先に行う？', answer: '決まった順番はありません。伝票や表計算のファイルがあるときは、正規化で表を分けてからER図にまとめると進めやすくなります。何もないところから作るときは、ER図で登場するものと関係を書き出し、正規化の考え方で重複がないかを確かめます。', links: [{ label: 'ER図の書き方', href: '/sql/er-diagram/' }] },
  ],
  references: [
    { label: 'Microsoft Learn：データベースの正規化の基礎', url: 'https://learn.microsoft.com/ja-jp/office/troubleshoot/access/database-normalization-description', description: '第一・第二・第三正規形の決まりと例' },
    { label: 'PostgreSQL公式：Constraints', url: 'https://www.postgresql.org/docs/current/ddl-constraints.html', description: '分けた表をつなぐ主キーと外部キー' },
    { label: 'PostgreSQL公式：String Functions', url: 'https://www.postgresql.org/docs/current/functions-string.html', description: 'split_partとstring_to_table' },
    { label: 'PostgreSQL公式：CREATE TABLE AS', url: 'https://www.postgresql.org/docs/current/sql-createtableas.html', description: '検索結果から表を作る構文' },
  ],
  related: ['primary-key-foreign-key', 'er-diagram', 'create-table', 'distinct', 'inner-join', 'insert-select'],
  practiceCategory: 'normalization',
};
