import type { SqlTopic } from '../sqlTopics';

// customers は JOIN の節から後でだけ使う。冒頭の元の表には出さず、節の中の表で示す。
export const fixture = {
  setup: `CREATE TABLE orders (id integer PRIMARY KEY, customer text NOT NULL, item text, ordered_on date NOT NULL);
INSERT INTO orders VALUES
  (1, '青木', 'ノート', '2026-09-01'),
  (2, '北野', 'ペン', '2026-09-02'),
  (3, '青木', 'ノート', '2026-09-01'),
  (4, '青木', 'ペン', '2026-09-10'),
  (5, '中央', NULL, '2026-09-11'),
  (6, '北野', NULL, '2026-09-12');
CREATE TABLE customers (name text PRIMARY KEY, points integer NOT NULL);
INSERT INTO customers VALUES ('青木', 100), ('北野', 100), ('中央', 50), ('恵比寿', 80);`,
  sources: ['SELECT * FROM orders ORDER BY id'],
};

export const topic: SqlTopic = {
  slug: 'distinct',
  label: 'DISTINCT',
  title: 'SQLのDISTINCTとは？重複を除く書き方と複数列・COUNT・GROUP BYとの違い',
  description: 'SQLのDISTINCTをPostgreSQLの元の表・SQL・結果表で解説。重複行の除外、複数列を指定したときの判定、NULLの扱い、COUNT(DISTINCT)、ORDER BYとの併用、GROUP BYやDISTINCT ONとの違いを演習付きで学べます。',
  lead: 'DISTINCTは、検索結果から重複した行を除くための指定です。SELECTの直後に書くと、同じ値の行が1行にまとまります。注文の表を使って、1列の場合、複数列の場合、NULLがある場合の結果を順に確かめます。後半では、JOINで増えた行の扱いと、表から重複した行を削除する方法も説明します。',
  sampleIntro: 'ordersは注文の表で、1行が1件の注文です。customerは顧客名、itemは商品名、ordered_onは注文日で、itemがNULLの行は商品が未入力の注文です。idが1と3の注文は、id以外がすべて同じです。同じ注文を2回登録してしまった、という想定です。結果表の行の並びは一例です。ORDER BYを指定しない場合、表示順は保証されません。',
  sampleTables: [
    {
      caption: 'orders：注文6件',
      headers: ['id（注文ID）', 'customer（顧客名）', 'item（商品名）', 'ordered_on（注文日）'],
      rows: [
        ['1', '青木', 'ノート', '2026-09-01'],
        ['2', '北野', 'ペン', '2026-09-02'],
        ['3', '青木', 'ノート', '2026-09-01'],
        ['4', '青木', 'ペン', '2026-09-10'],
        ['5', '中央', 'NULL', '2026-09-11'],
        ['6', '北野', 'NULL', '2026-09-12'],
      ],
    },
  ],
  syntaxGuide: {
    heading: 'SELECT DISTINCTの基本構文と使い方',
    form: 'SELECT DISTINCT 列1, 列2, ...\nFROM 表の名前\nWHERE 条件\nORDER BY 列1;',
    body: 'DISTINCTは、SELECTのすぐ後ろに1回だけ書きます。列ごとに付けるものではなく、後ろに並べた列の全部にかかります。WHEREとORDER BYは、必要なときだけ書きます。たとえば、注文したことのある顧客の名前を重複なく出すSQLは、次のとおりです。',
  },
  syntax: 'SELECT DISTINCT customer\nFROM orders;',
  sections: [
    {
      heading: 'DISTINCTなしでは、同じ値が行の数だけ表示される',
      body: 'まず、DISTINCTを付けずに顧客名だけを取り出します。注文は6件あるので、結果も6行です。青木さんは3回、北野さんは2回注文しているので、同じ名前が何度も出ます。SELECTは、元の表の1行につき1行を返すためです。',
      code: 'SELECT customer\nFROM orders;',
      resultTable: { headers: ['customer'], rows: [['青木'], ['北野'], ['青木'], ['青木'], ['中央'], ['北野']] },
    },
    {
      heading: 'SELECT DISTINCTで重複を除き、値の種類だけを見る',
      body: 'SELECTの直後にDISTINCTを書くと、同じ値の行が1行にまとまります。6行あった顧客名が、青木・北野・中央の3行になりました。「注文したことのある顧客は誰か」のように、値の種類を知りたいときに使います。元のordersの行が減るわけではなく、結果の表示がまとまるだけです。',
      code: 'SELECT DISTINCT customer\nFROM orders;',
      resultTable: { headers: ['customer'], rows: [['中央'], ['北野'], ['青木']] },
    },
    {
      heading: '複数の列にDISTINCTを付けると、組み合わせで重複を判定する',
      body: '列を2つ以上書いた場合、DISTINCTは列の組み合わせが同じ行だけを重複と見なします。青木・ノートは2件あるので1行にまとまりますが、青木・ペンは別の組み合わせなので残ります。結果は5行です。DISTINCTは先頭の列だけに効くのではなく、SELECTに書いた全部の列にかかります。',
      code: 'SELECT DISTINCT customer, item\nFROM orders;',
      resultTable: { headers: ['customer', 'item'], rows: [['中央', 'NULL'], ['北野', 'ペン'], ['北野', 'NULL'], ['青木', 'ノート'], ['青木', 'ペン']] },
    },
    {
      heading: 'SELECT DISTINCT *は、行全体が同じときだけ1行にまとめる',
      body: 'SELECT DISTINCT *と書くと、全部の列の値が同じ行だけが重複と見なされます。idのように行ごとに違う列がある表では、1行も減りません。ordersも、idが1と3の行はid以外が同じですが、6行のまま残ります。重複を除きたいときは*を使わず、SELECT DISTINCT customer, item, ordered_onのように、比べたい列だけを書きます。',
      code: 'SELECT DISTINCT *\nFROM orders\nORDER BY id;',
      resultTable: {
        headers: ['id', 'customer', 'item', 'ordered_on'],
        rows: [
          ['1', '青木', 'ノート', '2026-09-01'],
          ['2', '北野', 'ペン', '2026-09-02'],
          ['3', '青木', 'ノート', '2026-09-01'],
          ['4', '青木', 'ペン', '2026-09-10'],
          ['5', '中央', 'NULL', '2026-09-11'],
          ['6', '北野', 'NULL', '2026-09-12'],
        ],
      },
    },
    {
      heading: 'DISTINCTはNULLどうしも1行にまとめる',
      body: 'itemがNULL（未入力）の注文は2件あります。ふつうの比較ではNULL = NULLはtrueになりませんが、DISTINCTは重複を判定するとき、NULLどうしを同じ値として扱います。そのため結果は、ノート、ペン、NULLの3行です。NULLの行が消えるわけではなく、1行として残ります。',
      links: [{ label: '=や<>で比べたときのNULLの扱い', href: '/sql/null/#unknown' }],
      code: 'SELECT DISTINCT item\nFROM orders;',
      resultTable: { headers: ['item'], rows: [['ノート'], ['ペン'], ['NULL']] },
    },
    {
      heading: 'WHEREで絞り込んだ行から、DISTINCTで重複を除く',
      body: 'WHEREは、いつもどおりFROMの後ろに書きます。先にWHEREで行が絞られ、残った行にDISTINCTがかかります。ここでは、商品が入力されている注文だけを残してから、顧客名の種類を出します。残る注文は4件で、青木さんが3件、北野さんが1件なので、結果は2行です。中央さんの注文は商品が未入力なので、結果に出ません。',
      code: 'SELECT DISTINCT customer\nFROM orders\nWHERE item IS NOT NULL;',
      resultTable: { headers: ['customer'], rows: [['北野'], ['青木']] },
    },
    {
      heading: 'DISTINCTの結果をORDER BYで並べ替える',
      body: 'DISTINCTの結果も、ORDER BYで並べ替えられます。ここでは顧客名の順に並べています。ただし、並べ替えに使えるのはSELECTに書いた列だけです。まとめたあとの1行は、元の複数の行を代表しています。青木さんの行のidは1・3・4のどれとも決められないので、ORDER BY idはエラーになります。',
      code: 'SELECT DISTINCT customer\nFROM orders\nORDER BY customer;',
      failing: {
        code: 'SELECT DISTINCT customer\nFROM orders\nORDER BY id;',
        error: 'for SELECT DISTINCT, ORDER BY expressions must appear in select list',
      },
      resultTable: { headers: ['customer'], rows: [['中央'], ['北野'], ['青木']] },
    },
    {
      heading: '結果に出さない列で並べ替えるなら、GROUP BYでまとめる',
      body: '「顧客名だけを、最初に注文した順に出したい」ときは、DISTINCTの代わりにGROUP BYで顧客ごとにまとめます。ORDER BYにMIN(ordered_on)のような集計した値を書けるので、並べる基準を1つに決められます。最初の注文日は青木さんが9月1日、北野さんが9月2日、中央さんが9月11日なので、この順に並びます。',
      code: 'SELECT customer\nFROM orders\nGROUP BY customer\nORDER BY MIN(ordered_on);',
      resultTable: { headers: ['customer'], rows: [['青木'], ['北野'], ['中央']] },
    },
    {
      id: 'count-distinct',
      heading: 'COUNT(DISTINCT 列)で、値の種類の数を数える',
      body: 'DISTINCTは、COUNTの括弧の中にも書けます。COUNT(*)は行の数、COUNT(DISTINCT customer)は顧客の種類の数です。注文は6件、顧客は3人です。COUNT(DISTINCT item)が2なのは、COUNTがNULLを数えないためです。SELECT DISTINCT itemの結果はNULLを含めて3行でしたが、数えるとノートとペンの2種類になります。',
      code: 'SELECT\n  COUNT(*) AS orders,\n  COUNT(DISTINCT customer) AS customers,\n  COUNT(DISTINCT item) AS items\nFROM orders;',
      resultTable: { headers: ['orders', 'customers', 'items'], rows: [['6', '3', '2']] },
    },
    {
      heading: 'COUNT(DISTINCT (列1, 列2))で、組み合わせの種類を数える',
      body: '複数の列の組み合わせが何種類あるかを数えるときは、列を括弧で囲み、1つの値にしてから渡します。「どの顧客が、どの商品を注文したか」の組み合わせは5種類です。括弧で囲んだ場合は、itemがNULLの組み合わせも1種類として数えます。括弧で囲まずにカンマで並べると、PostgreSQLではエラーになります。',
      code: 'SELECT COUNT(DISTINCT (customer, item)) AS pairs\nFROM orders;',
      failing: {
        code: 'SELECT COUNT(DISTINCT customer, item) AS pairs\nFROM orders;',
        error: 'function count(text, text) does not exist',
      },
      resultTable: { headers: ['pairs'], rows: [['5']] },
    },
    {
      heading: 'DISTINCTとGROUP BYの違い：件数も出すならGROUP BY',
      body: '値の種類を見るだけならDISTINCTで足ります。顧客ごとの注文件数のように、まとめた行について集計もしたいときはGROUP BYを使います。GROUP BY customerは顧客ごとに行をまとめ、COUNT(*)でそれぞれの件数を数えます。SELECT DISTINCT customerと同じ3人が並び、件数の列が加わります。',
      code: 'SELECT customer, COUNT(*) AS orders\nFROM orders\nGROUP BY customer\nORDER BY customer;',
      resultTable: { headers: ['customer', 'orders'], rows: [['中央', '1'], ['北野', '2'], ['青木', '3']] },
      links: [{ label: 'GROUP BYの使い方（SUM、AVG、複数の列）', href: '/sql/group-by/' }],
    },
    {
      id: 'one-column',
      heading: '1つの列だけで重複を除き、ほかの列も出す（DISTINCT ON）',
      body: '「顧客ごとに、最新の注文を1行だけ」のように、1つの列で重複を除きながら、ほかの列も表示したいことがあります。SELECT DISTINCTは全部の列で判定するので、この形にはなりません。PostgreSQLでは、DISTINCT ON (customer)と書くと、customerが同じ行のうち、ORDER BYで先頭になる1行だけが残ります。ここでは注文日の新しい順に並べているので、顧客ごとに最新の注文が残ります。ORDER BYの最初には、ONの括弧と同じ列を書きます。',
      code: 'SELECT DISTINCT ON (customer)\n  customer, id, item, ordered_on\nFROM orders\nORDER BY customer, ordered_on DESC;',
      resultTable: {
        headers: ['customer', 'id', 'item', 'ordered_on'],
        rows: [['中央', '5', 'NULL', '2026-09-11'], ['北野', '6', 'NULL', '2026-09-12'], ['青木', '4', 'ペン', '2026-09-10']],
      },
      links: [{ label: 'DISTINCT ONの使い方（最高額の1件、別の列での並べ替え、よくあるエラー）', href: '/postgresql/distinct-on/' }],
    },
    {
      heading: 'DISTINCT ONを使わずに、ROW_NUMBER()で1行ずつ取り出す',
      body: 'DISTINCT ONはPostgreSQL独自の書き方です。標準SQLにあるROW_NUMBER()でも、同じ結果を出せます。顧客ごとに注文日の新しい順で番号を付け、外側のWHEREで1番だけを残します。結果はDISTINCT ONと同じ3行です。条件をrn <= 2に変えると、顧客ごとに新しい2件を取り出せます。',
      code: 'SELECT customer, id, item, ordered_on\nFROM (\n  SELECT customer, id, item, ordered_on,\n    ROW_NUMBER() OVER (\n      PARTITION BY customer\n      ORDER BY ordered_on DESC\n    ) AS rn\n  FROM orders\n) AS numbered\nWHERE rn = 1\nORDER BY customer;',
      resultTable: {
        headers: ['customer', 'id', 'item', 'ordered_on'],
        rows: [['中央', '5', 'NULL', '2026-09-11'], ['北野', '6', 'NULL', '2026-09-12'], ['青木', '4', 'ペン', '2026-09-10']],
      },
      links: [{ label: 'ROW_NUMBERとPARTITION BYの使い方', href: '/sql/window-functions/' }],
    },
    {
      id: 'join',
      heading: 'JOINで増えた行は、DISTINCTでまとめられる',
      body: '次の表は、顧客1人につき1行のcustomersです。注文のある顧客を出そうとしてordersとJOINすると、注文の数だけ行が増え、青木さんが3行、北野さんが2行になります。DISTINCTを付けると、同じ行がまとまり、1人1行に戻ります。恵比寿さんは注文がないので、結果に出ません。',
      table: { caption: 'customers：顧客4人', headers: ['name（顧客名）', 'points（ポイント）'], rows: [['青木', '100'], ['北野', '100'], ['中央', '50'], ['恵比寿', '80']] },
      code: 'SELECT DISTINCT customers.name, customers.points\nFROM customers\nJOIN orders ON orders.customer = customers.name\nORDER BY customers.name;',
      resultTable: { headers: ['name', 'points'], rows: [['中央', '50'], ['北野', '100'], ['青木', '100']] },
      links: [{ label: 'JOINで行が増える理由（INNER JOINの使い方）', href: '/sql/inner-join/' }],
    },
    {
      heading: 'JOINした表の列を出さないなら、EXISTSで書く',
      body: '結果に注文の列を出さないなら、JOINで行を増やす必要はありません。EXISTSは「注文が1件でもあるか」だけを調べるので、customersの行は増えず、DISTINCTも要りません。結果は前の節と同じ3行です。JOINの条件を書き間違えて行が増えたときも、DISTINCTを付けると見た目だけは直ることがあります。DISTINCTで消す前に、行が増えた理由を確かめてください。',
      code: 'SELECT name, points\nFROM customers\nWHERE EXISTS (\n  SELECT 1\n  FROM orders\n  WHERE orders.customer = customers.name\n)\nORDER BY name;',
      resultTable: { headers: ['name', 'points'], rows: [['中央', '50'], ['北野', '100'], ['青木', '100']] },
      links: [{ label: 'EXISTS・NOT EXISTSの使い方', href: '/sql/exists/' }],
    },
    {
      heading: 'SUM(DISTINCT 列)では、JOINで増えた分の合計を直せない',
      body: 'SUMやAVGの括弧の中にもDISTINCTを書けます。ただし、まとめるのは同じ行ではなく、同じ値です。注文のある3人のポイントは100、100、50で、正しい合計は250です。JOINしたまま合計すると、青木さんが3回、北野さんが2回足されて550になります。SUM(DISTINCT customers.points)にすると、今度は青木さんと北野さんの100が1回にまとまり、150になります。合計を出すときは、前の節のEXISTSのように、1人1行にしてからSUMを使います。',
      code: 'SELECT\n  SUM(customers.points) AS joined_total,\n  SUM(DISTINCT customers.points) AS distinct_total\nFROM customers\nJOIN orders ON orders.customer = customers.name;',
      resultTable: { headers: ['joined_total', 'distinct_total'], rows: [['550', '150']] },
    },
    {
      id: 'find-duplicates',
      heading: '重複している行と件数を調べる（GROUP BYとHAVING）',
      body: 'DISTINCTは重複を除きますが、どの行が何件あったかは分かりません。重複の中身を調べるときは、同じかどうかを比べたい列を全部GROUP BYに書き、HAVINGで2件以上の組だけを残します。この表で重複しているのは、青木さんが9月1日にノートを買った注文で、2件あります。',
      code: 'SELECT customer, item, ordered_on, COUNT(*) AS times\nFROM orders\nGROUP BY customer, item, ordered_on\nHAVING COUNT(*) >= 2;',
      resultTable: { headers: ['customer', 'item', 'ordered_on', 'times'], rows: [['青木', 'ノート', '2026-09-01', '2']] },
      links: [{ label: 'HAVINGの使い方', href: '/sql/having/' }],
    },
    {
      id: 'delete-duplicates',
      heading: '重複した行を削除して、1件だけ残す（DELETE）',
      body: 'SELECT DISTINCTは結果の見え方を変えるだけで、表の行は減りません。表から重複を消すにはDELETEを使います。ここでは、顧客名、商品名、注文日が同じ行にidの小さい順で番号を付け、2番目以降を削除します。idが3の行が消え、1件だけ残りました。確定した削除は元に戻せないので、先に内側のSELECTだけを実行し、消える行を確かめてください。',
      code: 'DELETE FROM orders\nWHERE id IN (\n  SELECT id\n  FROM (\n    SELECT id,\n      ROW_NUMBER() OVER (\n        PARTITION BY customer, item, ordered_on\n        ORDER BY id\n      ) AS rn\n    FROM orders\n  ) AS numbered\n  WHERE rn >= 2\n);\n\nSELECT *\nFROM orders\nORDER BY id;',
      resultTable: {
        headers: ['id', 'customer', 'item', 'ordered_on'],
        rows: [
          ['1', '青木', 'ノート', '2026-09-01'],
          ['2', '北野', 'ペン', '2026-09-02'],
          ['4', '青木', 'ペン', '2026-09-10'],
          ['5', '中央', 'NULL', '2026-09-11'],
          ['6', '北野', 'NULL', '2026-09-12'],
        ],
      },
      links: [
        { label: 'DELETEの使い方', href: '/sql/delete/' },
        { label: '同じ値を2回入れられないようにするUNIQUE制約', href: '/sql/create-table/' },
      ],
    },
    {
      id: 'not-working',
      heading: 'DISTINCTが効かないように見えるときの原因',
      body: 'DISTINCTを付けても重複が残るときは、次の3つを確かめます。見落としやすいのは3つ目です。画面では同じ文字に見えても、末尾に空白が入っていると別の値になります。下の例は「ペン」の3行のうち1行だけ、末尾に空白が入っています。文字数を一緒に出すと、違いが分かります。',
      table: {
        headers: ['起きていること', '原因', '直し方の例'],
        rows: [
          ['行が1行も減らない', 'idや日時のように、行ごとに違う列もSELECTに書いている', 'SELECT DISTINCT customer, item'],
          ['1つの列だけにかけたつもりが、同じ値が何行も出る', 'DISTINCTは、SELECTに書いた全部の列の組み合わせで判定する', 'SELECT DISTINCT ON (customer) customer, item'],
          ['同じ文字に見える行が2行出る', '末尾の空白、全角と半角、大文字と小文字が違う', 'SELECT DISTINCT TRIM(item)'],
        ],
      },
      code: "SELECT DISTINCT item, LENGTH(item) AS characters\nFROM (VALUES ('ペン'), ('ペン '), ('ペン')) AS entries(item)\nORDER BY characters;",
      resultTable: { headers: ['item', 'characters'], rows: [['ペン', '2'], ['ペン ', '3']] },
    },
  ],
  mistakes: [
    {
      title: 'DISTINCT (列)と括弧を付ければ、その列だけに効くと考える',
      body: 'DISTINCT (customer), itemと書いても、括弧はcustomerを囲んでいるだけで、DISTINCTはcustomerとitemの組み合わせにかかります。下のSQLの結果は、括弧のないSELECT DISTINCT customer, itemと同じ5行です。1つの列だけで重複を除きたいときは、DISTINCT ONかROW_NUMBER()を使います。',
      code: 'SELECT DISTINCT (customer), item\nFROM orders;',
    },
  ],
  notes: [
    {
      title: '組み合わせの種類は、副問い合わせでも数えられる',
      body: 'COUNT(DISTINCT (customer, item))の代わりに、SELECT DISTINCTの結果をFROMの中に置き、COUNT(*)で行数を数えても、同じ5になります。内側のSELECTだけを実行すれば、数えている組み合わせを目で確かめられます。customer || itemのように文字をつないで数える方法は避けます。itemがNULLの行は、つないだ結果もNULLになって数から漏れ、この表では3になります。',
      code: 'SELECT COUNT(*) AS pairs\nFROM (\n  SELECT DISTINCT customer, item\n  FROM orders\n) AS distinct_pairs;',
    },
    {
      title: 'idの無い表では、ctidで1行ずつ区別して削除する',
      body: 'CSVを取り込んだ表のようにidが無く、全部の列が同じ行が並んでいると、どの行を消すかをWHEREで書き分けられません。PostgreSQLの表には、行が置かれている場所を表すctidという隠れた列があり、これで1行ずつ区別できます。下の例は、idを除いた写しを作り、内容が同じ行のうちctidが最小の1件だけを残します。ctidは行を更新すると変わるので、行の番号として保存する用途には使えません。',
      code: 'CREATE TABLE imported AS\nSELECT customer, item, ordered_on\nFROM orders;\n\nDELETE FROM imported\nWHERE ctid NOT IN (\n  SELECT MIN(ctid)\n  FROM imported\n  GROUP BY customer, item, ordered_on\n);\n\nSELECT *\nFROM imported;',
    },
  ],
  faqs: [
    {
      question: 'DISTINCTとGROUP BYはどちらを使えばよいですか？',
      answer: '値の種類を一覧にするだけならDISTINCT、まとめた行ごとに件数や合計も出すならGROUP BYを使います。SELECT DISTINCT customerとSELECT customer … GROUP BY customerは同じ行を返しますが、COUNTやSUMを一緒に使えるのはGROUP BYです。',
    },
    {
      question: 'DISTINCTとGROUP BYは、どちらが速いですか？',
      answer: 'このページのordersで実行計画を調べると、SELECT DISTINCT customerとSELECT customer … GROUP BY customerは同じ計画（HashAggregate）でした。重複を除くだけなら、速さではなく読みやすさで選んで構いません。実行計画は、行数やインデックス、PostgreSQLのバージョンによって変わります。遅いと感じたSQLは、EXPLAINで確かめてください。',
    },
    {
      question: '複数の列のうち、1列だけを基準に重複を除けますか？',
      answer: 'SELECT DISTINCTだけではできません。SELECTに書いた全部の列の組み合わせで判定するためです。PostgreSQLのDISTINCT ONを使うか、ROW_NUMBER()で番号を付けて1番だけを残します。ほかの列を合計や最大値にまとめてよいなら、GROUP BYも使えます。',
    },
    {
      question: 'COUNT(DISTINCT 列)はNULLを数えますか？',
      answer: '数えません。COUNT(列)がNULLを除いて数えるのと同じで、COUNT(DISTINCT 列)もNULLでない値の種類だけを数えます。このページの例では、SELECT DISTINCT itemはNULLを含む3行を返しますが、COUNT(DISTINCT item)は2です。',
    },
    {
      question: 'COUNT(DISTINCT 列)に、OVERを付けて使えますか？',
      answer: 'PostgreSQLでは使えません。DISTINCT is not implemented for window functionsというエラーになります。先にGROUP BYで種類の数を求め、その結果を元の表とJOINすると、各行の横に種類の数を並べられます。',
    },
    {
      question: 'DISTINCTとUNIONの重複の除き方は、何が違いますか？',
      answer: 'DISTINCTは、1つのSELECTの結果から重複を除きます。UNIONは、2つ以上のSELECTの結果を縦につなぎ、つないだ全体から重複を除きます。1つの表にある値の種類を調べるならDISTINCT、2つの表の値を1つの一覧にまとめるならUNIONを使います。',
    },
    {
      question: 'DISTINCTはSELECTのどこに書きますか？',
      answer: 'SELECTの直後、最初の列名の前に書きます。SELECT customer, DISTINCT itemのように途中の列の前には書けません。集計関数の中で使う場合は、COUNT(DISTINCT item)のように括弧の中の先頭に書きます。',
    },
  ],
  references: [
    {
      label: 'PostgreSQL公式：DISTINCT',
      url: 'https://www.postgresql.org/docs/current/queries-select-lists.html#QUERIES-DISTINCT',
      description: '重複行の除外と、NULLを等しいものとして扱うこと、DISTINCT ON',
    },
    {
      label: 'PostgreSQL公式：SELECT（DISTINCT句）',
      url: 'https://www.postgresql.org/docs/current/sql-select.html#SQL-DISTINCT',
      description: 'DISTINCTとDISTINCT ONの構文、ORDER BYとの関係',
    },
    {
      label: 'PostgreSQL公式：集約式',
      url: 'https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-AGGREGATES',
      description: '集計関数の中に書くDISTINCTと、NULLの扱い',
    },
    {
      label: 'PostgreSQL公式：ウィンドウ関数呼び出し',
      url: 'https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-WINDOW-FUNCTIONS',
      description: 'OVERを付けて関数を呼び出すときの構文',
    },
    {
      label: 'PostgreSQL公式：システム列',
      url: 'https://www.postgresql.org/docs/current/ddl-system-columns.html',
      description: 'ctidの意味と、行の識別子には向かないこと',
    },
  ],
  related: ['select', 'group-by', 'having', 'order-by', 'union', 'exists', 'window-functions', 'delete', 'is-distinct-from', 'explain', 'count', 'normalization'],
  seeAlso: [{ label: 'DISTINCT ON（PostgreSQL）', href: '/postgresql/distinct-on/' }],
  practiceCategory: 'distinct',
};
