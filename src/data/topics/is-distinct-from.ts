import type { SqlTopic } from '../sqlTopics';

export const fixture = {
  setup: `CREATE TABLE product_prices (id integer PRIMARY KEY, product text NOT NULL, old_price integer, new_price integer);
INSERT INTO product_prices VALUES (1,'ペン',100,100),(2,'ノート',200,250),(3,'定規',NULL,NULL),(4,'付箋',NULL,150),(5,'のり',300,NULL),(6,'クリップ',0,NULL);
CREATE TABLE members (id integer PRIMARY KEY, name text NOT NULL, area_code text);
CREATE TABLE areas (code text, label text NOT NULL);
INSERT INTO members VALUES (1,'青木','A'),(2,'伊藤','B'),(3,'上田',NULL),(4,'江口',NULL);
INSERT INTO areas VALUES ('A','東日本'),('B','西日本'),(NULL,'未設定');`,
  sources: ['SELECT * FROM product_prices ORDER BY id', 'SELECT * FROM members ORDER BY id', "SELECT * FROM areas ORDER BY code NULLS LAST"],
};

// 実行計画は表の大きさで変わるので、計画を見る節だけ、元の表に行を足して約2万行にする。
const manyPrices = `INSERT INTO product_prices
SELECT n, '商品' || n, NULL, n % 2000
FROM generate_series(7, 20000) AS g(n);

CREATE INDEX product_prices_new_price_idx
ON product_prices (new_price);

ANALYZE product_prices;`;
const manyMembers = `INSERT INTO members
SELECT n, '会員' || n, 'C' || n % 2000
FROM generate_series(5, 20000) AS g(n);

INSERT INTO areas
SELECT 'C' || n, '地域' || n
FROM generate_series(0, 1999) AS g(n);

ANALYZE members;
ANALYZE areas;`;

export const topic: SqlTopic = {
  slug: 'is-distinct-from',
  label: 'IS DISTINCT FROM',
  title: 'SQLのIS DISTINCT FROMとは？NULLを値として比べる方法と<>との違い',
  description: 'SQLのIS DISTINCT FROM・IS NOT DISTINCT FROMをPostgreSQLの元の表・SQL・結果表で解説。NULLを値として比べる方法、<>で行が落ちる理由、旧値と新値の変更検知、結合条件での使い方を演習で学べます。',
  lead: 'IS DISTINCT FROMは、NULLを「ひとつの値」として扱って2つの値が異なるかを調べる比較です。<>はどちらかがNULLだと結果がNULLになり、WHEREで行が落ちますが、IS DISTINCT FROMは必ずtrueかfalseを返します。旧値と新値の変更検知を中心に、<>との違いを確認します。後半では、変わった行だけを更新する書き方、検索や結合が遅くなる場合、MySQLやSQL Serverなどでの書き方も説明します。',
  sampleIntro: 'product_pricesは1行が商品1件で、old_priceは旧価格、new_priceは新価格（円）です。NULLは価格未設定を表します。ペンは同じ価格、ノートは値上げ、定規は両方NULL、付箋は新たに設定、のりは設定を取り消し、クリップは旧価格0円から未設定になっています。membersは会員、areasは地域コードと名前の一覧で、areasにはコードがNULLの「未設定」の行があります。',
  sampleTables: [
    { caption: 'product_prices：商品6件', headers: ['id', 'product', 'old_price', 'new_price'], rows: [['1', 'ペン', '100', '100'], ['2', 'ノート', '200', '250'], ['3', '定規', 'NULL', 'NULL'], ['4', '付箋', 'NULL', '150'], ['5', 'のり', '300', 'NULL'], ['6', 'クリップ', '0', 'NULL']] },
    { caption: 'members：会員4人', headers: ['id', 'name', 'area_code'], rows: [['1', '青木', 'A'], ['2', '伊藤', 'B'], ['3', '上田', 'NULL'], ['4', '江口', 'NULL']] },
    { caption: 'areas：地域3件', headers: ['code', 'label'], rows: [['A', '東日本'], ['B', '西日本'], ['NULL', '未設定']] },
  ],
  syntaxGuide: {
    heading: 'IS DISTINCT FROMの意味と基本構文',
    form: '値1 IS DISTINCT FROM 値2      -- 異なるならtrue\n値1 IS NOT DISTINCT FROM 値2  -- 同じならtrue',
    body: 'distinct fromは、英語で「〜と異なる」という意味です。IS DISTINCT FROMは「値1は値2と異なる」、IS NOT DISTINCT FROMは「値1は値2と異ならない」、つまり「同じ」と読めます。値の所には、列、定数、計算式を書けます。同じDISTINCTという語でも、重複した行を除くSELECT DISTINCTとは別の構文です。たとえば、価格が変わった商品を取り出すSQLは、次のとおりです。',
  },
  syntax: `SELECT id, product
FROM product_prices
WHERE old_price IS DISTINCT FROM new_price
ORDER BY id;`,
  sections: [
    {
      heading: 'IS DISTINCT FROMは異なるかを必ずtrueかfalseで返す',
      body: 'a IS DISTINCT FROM bは、aとbが異なればtrue、同じならfalseを返します。普通の<>と違うのは、NULLを1つの値として扱う点です。NULLと数値は「異なる」のでtrue、NULLとNULLは「同じ」なのでfalseになり、結果がNULLになることはありません。ペン（100と100）は同じなのでfalse、ノート（200と250）はtrue、定規（NULLとNULL）はfalse、付箋・のり・クリップは片方がNULLなのでtrueです。',
      code: `SELECT id, product, old_price IS DISTINCT FROM new_price AS changed
FROM product_prices
ORDER BY id;`,
      resultTable: { headers: ['id', 'product', 'changed'], rows: [['1', 'ペン', 'false'], ['2', 'ノート', 'true'], ['3', '定規', 'false'], ['4', '付箋', 'true'], ['5', 'のり', 'true'], ['6', 'クリップ', 'true']] },
    },
    {
      heading: '<>はNULLが絡むと行が落ちる',
      body: 'old_price <> new_priceは、どちらかがNULLだと結果がtrueでもfalseでもなくNULLになります。WHEREはtrueの行だけを残すので、NULLの行はすべて落ちます。結果は両方に値があって違うノートの1行だけで、付箋・のり・クリップの変更が見つかりません。エラーにはならないため、変更が漏れていても気づきにくい点に注意してください。',
      code: `SELECT *
FROM product_prices
WHERE old_price <> new_price
ORDER BY id;`,
      resultTable: { headers: ['id', 'product', 'old_price', 'new_price'], rows: [['2', 'ノート', '200', '250']] },
    },
    {
      heading: 'IS DISTINCT FROMで旧値と新値が変わった行を拾う（変更検知）',
      body: '同じ条件を<>の代わりにIS DISTINCT FROMにすると、価格が変わった行がすべて残ります。ノート、付箋（新たに設定）、のり（設定を取り消し）、クリップ（0円から未設定）の4行です。ペンと、両方NULLの定規は変わっていないので入りません。旧値と新値を比べる変更検知や差分チェックで、NULLが入りうる列を比べるときの基本形です。',
      links: [{ label: '2つの表を突き合わせて、片方にしかない行も拾う（FULL OUTER JOIN）', href: '/sql/full-outer-join/#one-side-only' }],
      code: `SELECT *
FROM product_prices
WHERE old_price IS DISTINCT FROM new_price
ORDER BY id;`,
      resultTable: { headers: ['id', 'product', 'old_price', 'new_price'], rows: [['2', 'ノート', '200', '250'], ['4', '付箋', 'NULL', '150'], ['5', 'のり', '300', 'NULL'], ['6', 'クリップ', '0', 'NULL']] },
    },
    {
      heading: 'IS NOT DISTINCT FROMはNULLどうしを等しいとみなす',
      body: 'IS NOT DISTINCT FROMは、IS DISTINCT FROMの反対で、同じならtrueです。=と違い、NULLとNULLも「同じ」としてtrueを返します。価格が変わっていない行を探すと、ペン（100と100）と定規（NULLとNULL）の2行が残ります。old_price = new_priceで探すとペンしか残らず、両方NULLの定規が「変更なし」として拾えません。',
      code: `SELECT *
FROM product_prices
WHERE old_price IS NOT DISTINCT FROM new_price
ORDER BY id;`,
      resultTable: { headers: ['id', 'product', 'old_price', 'new_price'], rows: [['1', 'ペン', '100', '100'], ['3', '定規', 'NULL', 'NULL']] },
    },
    {
      heading: '定数との比較でも、NULLの行を落とさずに「異なる」を判定する',
      body: '比較の相手は列だけでなく定数でもかまいません。new_price <> 150だと、new_priceがNULLの定規・のり・クリップは落ちて、ペンとノートの2行しか残りません。new_price IS DISTINCT FROM 150にすると、150円ではない行として、NULLの行も残ります。結果は、ペン、ノート、定規、のり、クリップの5行です。付箋は150円なので入りません。「その値以外（未設定を含む）」を取りたい場面で使います。',
      code: `SELECT id, product, new_price
FROM product_prices
WHERE new_price IS DISTINCT FROM 150
ORDER BY id;`,
      resultTable: { headers: ['id', 'product', 'new_price'], rows: [['1', 'ペン', '100'], ['2', 'ノート', '250'], ['3', '定規', 'NULL'], ['5', 'のり', 'NULL'], ['6', 'クリップ', 'NULL']] },
    },
    {
      id: 'join',
      heading: '結合条件でNULLどうしを対応させる',
      body: 'JOINのONで=を使うと、NULLどうしは対応せず、area_codeがNULLの上田と江口は結果から消えます。結果は青木と伊藤の2行です。ONにIS NOT DISTINCT FROMを使うと、NULLのareas行（未設定）と対応するので、上田と江口が「未設定」に結び付き、4行になります。NULLを意味のある値（未設定）として別表に持っている場合だけ使います。通常のコード（A、B）は、どちらの書き方でも同じように対応します。',
      code: `SELECT members.name, areas.label
FROM members
JOIN areas ON members.area_code IS NOT DISTINCT FROM areas.code
ORDER BY members.id;`,
      resultTable: { headers: ['name', 'label'], rows: [['青木', '東日本'], ['伊藤', '西日本'], ['上田', '未設定'], ['江口', '未設定']] },
    },
    {
      id: 'comparison-table',
      heading: '=、<>、IS DISTINCT FROMの結果の一覧',
      body: '同じ2つの値を、4つの書き方で比べた一覧です。元の表の先頭の4行が、同じ値どうし、違う値どうし、NULLどうし、片方だけがNULLの4通りになっています。両方に値がある上の2行では、IS DISTINCT FROMは<>と、IS NOT DISTINCT FROMは=と同じ結果です。違いが出るのは、NULLがある下の2行です。=と<>はどちらもNULLになり、IS DISTINCT FROMとIS NOT DISTINCT FROMはtrueかfalseを返します。',
      code: `SELECT
  old_price,
  new_price,
  old_price = new_price AS "=",
  old_price <> new_price AS "<>",
  old_price IS DISTINCT FROM new_price AS "IS DISTINCT FROM",
  old_price IS NOT DISTINCT FROM new_price AS "IS NOT DISTINCT FROM"
FROM product_prices
WHERE id <= 4
ORDER BY id;`,
      resultTable: {
        headers: ['old_price', 'new_price', '=', '<>', 'IS DISTINCT FROM', 'IS NOT DISTINCT FROM'],
        rows: [
          ['100', '100', 'true', 'false', 'false', 'true'],
          ['200', '250', 'false', 'true', 'true', 'false'],
          ['NULL', 'NULL', 'NULL', 'NULL', 'false', 'true'],
          ['NULL', '150', 'NULL', 'NULL', 'true', 'false'],
        ],
      },
      links: [{ label: 'NULLとの比較がNULLになる理由', href: '/sql/null/#unknown' }],
    },
    {
      id: 'update',
      heading: '値が変わる行だけをUPDATEする',
      body: '旧価格を新価格にそろえる更新です。WHEREにIS DISTINCT FROMを書くと、値が変わる4行だけが更新されます。RETURNINGは、更新した行を結果として返す指定です。WHEREを書かなければ、値が同じペンと定規も含めて6行が更新されます。PostgreSQLは、新しい値が今の値と同じでも、対象になった行を書き直すためです。行が多い表や、インデックスの多い表では、そのぶん時間と容量がむだになります。WHERE old_price <> new_priceでは、NULLが関わる3行が漏れて、ノートの1行しか更新されません。',
      code: `UPDATE product_prices
SET old_price = new_price
WHERE old_price IS DISTINCT FROM new_price
RETURNING id, product, old_price, new_price;`,
      resultTable: { headers: ['id', 'product', 'old_price', 'new_price'], rows: [['2', 'ノート', '250', '250'], ['4', '付箋', '150', '150'], ['5', 'のり', 'NULL', 'NULL'], ['6', 'クリップ', 'NULL', 'NULL']] },
      links: [{ label: '別の表の値で更新する（UPDATE … FROM）', href: '/sql/update-from/' }],
    },
    {
      id: 'on-conflict',
      heading: 'ON CONFLICT DO UPDATEで、変わった行だけを更新する',
      body: '取り込んだデータを「なければ追加、あれば更新」するときも、同じ条件を使えます。DO UPDATEの後ろにWHEREを書くと、すでにある行のうち、条件に合う行だけが更新されます。EXCLUDEDは、INSERTしようとした行を指す名前です。5件を取り込むと、追加されたはさみと、価格が変わったノート、価格が未設定に変わった付箋の3行が返ります。ペンは100円のまま、定規はNULLのままなので、更新されません。条件を<>にすると、150円からNULLに変わる付箋が更新されずに残ります。',
      code: `INSERT INTO product_prices (id, product, new_price)
VALUES
  (1, 'ペン', 100),
  (2, 'ノート', 260),
  (3, '定規', NULL),
  (4, '付箋', NULL),
  (7, 'はさみ', 500)
ON CONFLICT (id)
DO UPDATE SET new_price = EXCLUDED.new_price
WHERE product_prices.new_price IS DISTINCT FROM EXCLUDED.new_price
RETURNING id, product, new_price;`,
      resultTable: { headers: ['id', 'product', 'new_price'], rows: [['2', 'ノート', '260'], ['4', '付箋', 'NULL'], ['7', 'はさみ', '500']] },
      links: [{ label: 'ON CONFLICTとEXCLUDEDの使い方', href: '/postgresql/on-conflict/' }],
    },
    {
      id: 'or-is-null',
      heading: 'ORとIS NULLで書く場合との比較',
      body: 'IS DISTINCT FROMを使わずに、「値が違う、または片方だけがNULL」とORで書くこともできます。(old_price IS NULL) <> (new_price IS NULL)は、NULLかどうかが左右で違うときにtrueになります。WHEREに書けば、残る行はどちらも同じ4行です。ただし、両方がNULLの定規では、ORの式はfalseではなくNULLになります。そのため、NOTを付けて「変わっていない行」を探すと、ORの式では定規が落ち、ペンしか残りません。IS DISTINCT FROMなら、短く書けて、NOTを付けても漏れません。',
      code: `SELECT
  id,
  product,
  old_price IS DISTINCT FROM new_price AS distinct_from,
  old_price <> new_price
    OR (old_price IS NULL) <> (new_price IS NULL) AS or_is_null
FROM product_prices
ORDER BY id;`,
      resultTable: {
        headers: ['id', 'product', 'distinct_from', 'or_is_null'],
        rows: [['1', 'ペン', 'false', 'false'], ['2', 'ノート', 'true', 'true'], ['3', '定規', 'false', 'NULL'], ['4', '付箋', 'true', 'true'], ['5', 'のり', 'true', 'true'], ['6', 'クリップ', 'true', 'true']],
      },
    },
    {
      id: 'null-and-true',
      heading: 'IS DISTINCT FROM NULLとIS DISTINCT FROM true',
      body: '相手にNULLを書いたnew_price IS DISTINCT FROM NULLは、「NULLと異なる」なので、new_price IS NOT NULLと同じ結果です。NULLかどうかだけを調べるなら、IS NOT NULLのほうが読みやすくなります。相手にtrueを書くと、「trueではない」を、NULLも含めて調べられます。new_price > 100は、価格が未設定の3行ではNULLです。<> trueで比べると、その3行はNULLのままですが、IS DISTINCT FROM trueではtrueになります。「100円より高いと確認できた商品以外」を、未設定も含めて取り出すときに使えます。PostgreSQLでは、IS NOT TRUEと書いても同じ結果です。',
      code: `SELECT
  product,
  new_price,
  new_price IS DISTINCT FROM NULL AS has_price,
  new_price > 100 AS over_100,
  (new_price > 100) <> true AS not_equal_true,
  (new_price > 100) IS DISTINCT FROM true AS distinct_from_true
FROM product_prices
ORDER BY id;`,
      resultTable: {
        headers: ['product', 'new_price', 'has_price', 'over_100', 'not_equal_true', 'distinct_from_true'],
        rows: [
          ['ペン', '100', 'true', 'false', 'true', 'true'],
          ['ノート', '250', 'true', 'true', 'false', 'false'],
          ['定規', 'NULL', 'false', 'NULL', 'NULL', 'true'],
          ['付箋', '150', 'true', 'true', 'false', 'false'],
          ['のり', 'NULL', 'false', 'NULL', 'NULL', 'true'],
          ['クリップ', 'NULL', 'false', 'NULL', 'NULL', 'true'],
        ],
      },
    },
    {
      id: 'index',
      heading: 'IS NOT DISTINCT FROMの検索では、インデックスが使われない',
      body: '商品を2万行に増やし、new_priceにインデックスを作って、実行計画を比べます。=で150円の商品を探すと、インデックスで行を絞り込みます（上の計画）。同じ検索をIS NOT DISTINCT FROMで書くと、Seq Scanになり、表の全部の行を読みます（下の計画）。定数と比べるなら、=で書けば足ります。NULLの行も一緒に取り出すときは、new_price = 150 OR new_price IS NULLと書くと、インデックスを使えます。前の節までの変更検知のように、同じ行の中の2つの列を比べる条件は、<>で書いても全部の行を読むので、この点の不利はありません。計画は、PostgreSQL 17.5で実行したものです。',
      table: {
        caption: '=で書いたとき（WHERE new_price = 150）の計画',
        headers: ['QUERY PLAN'],
        rows: [
          ['Bitmap Heap Scan on product_prices'],
          ['  Recheck Cond: (new_price = 150)'],
          ['  ->  Bitmap Index Scan on product_prices_new_price_idx'],
          ['        Index Cond: (new_price = 150)'],
        ],
      },
      code: `${manyPrices}

EXPLAIN (COSTS OFF)
SELECT *
FROM product_prices
WHERE new_price IS NOT DISTINCT FROM 150;`,
      resultTable: {
        headers: ['QUERY PLAN'],
        rows: [
          ['Seq Scan on product_prices'],
          ['  Filter: (NOT (new_price IS DISTINCT FROM 150))'],
        ],
      },
      links: [{ label: 'インデックスの作り方と、使われないとき', href: '/sql/create-index/' }],
    },
    {
      id: 'hash-join',
      heading: 'IS NOT DISTINCT FROMの結合では、ハッシュ結合が使われない',
      body: '会員を2万行、地域を2,003行に増やして、結合の実行計画を比べます。=で結合すると、片方の表をハッシュ表にして相手を探すHash Joinになります（上の計画）。IS NOT DISTINCT FROMで結合すると、Nested Loopになり、2万行と2,003行の組み合わせを1つずつ比べます（下の計画）。約4,000万通りあるので、表が大きいほど遅くなります。結ぶ列にNULLが無いか、NULLどうしを対応させなくてよいなら、=で結合してください。どうしても必要なときは、IS NOT DISTINCT FROMのほかに、=で比べられる列の条件をANDで足せないかを考えます。',
      table: {
        caption: '=で書いたとき（ON members.area_code = areas.code）の計画',
        headers: ['QUERY PLAN'],
        rows: [
          ['Hash Join'],
          ['  Hash Cond: (members.area_code = areas.code)'],
          ['  ->  Seq Scan on members'],
          ['  ->  Hash'],
          ['        ->  Seq Scan on areas'],
        ],
      },
      code: `${manyMembers}

EXPLAIN (COSTS OFF)
SELECT members.name, areas.label
FROM members
JOIN areas ON members.area_code IS NOT DISTINCT FROM areas.code;`,
      resultTable: {
        headers: ['QUERY PLAN'],
        rows: [
          ['Nested Loop'],
          ['  Join Filter: (NOT (members.area_code IS DISTINCT FROM areas.code))'],
          ['  ->  Seq Scan on members'],
          ['  ->  Materialize'],
          ['        ->  Seq Scan on areas'],
        ],
      },
      links: [{ label: 'Hash JoinとNested Loopの読み方（EXPLAIN）', href: '/sql/explain/' }],
    },
    {
      id: 'other-databases',
      heading: 'MySQL・SQL Server・Oracleなど、ほかのデータベースでの書き方',
      body: '「aとbが異なる」を、NULLも含めて調べる書き方の一覧です。MySQLには、IS NOT DISTINCT FROMと同じ働きの<=>演算子があるので、NOTを付けて使います。Oracleの公式の比較条件の一覧には、IS DISTINCT FROMが載っていません。NULLどうしを同じと見なすDECODE関数で代用できます。一覧の後のSQLは、基本的な比較とIS NULLだけで書いた条件です。長くなりますが、IS DISTINCT FROMの無い製品にも移しやすい形です。結果は、IS DISTINCT FROMで書いたときと同じ4行になります。このページで実行したのはPostgreSQLだけで、ほかの製品は公式ドキュメントで確かめました。',
      table: {
        headers: ['データベース', '対応', '「aとbが異なる」の書き方'],
        rows: [
          ['PostgreSQL', '使える', 'a IS DISTINCT FROM b'],
          ['SQL Server', '2022（16.x）から', 'a IS DISTINCT FROM b'],
          ['SQLite', '3.39.0から。IS NOTと同じ意味', 'a IS DISTINCT FROM b'],
          ['Snowflake', '使える。EQUAL_NULL関数もある', 'a IS DISTINCT FROM b'],
          ['BigQuery', '使える', 'a IS DISTINCT FROM b'],
          ['MySQL', '<=>を否定する', 'NOT (a <=> b)'],
          ['Oracle', 'DECODEで代用する', 'DECODE(a, b, 0, 1) = 1'],
        ],
      },
      code: `SELECT id, product, old_price, new_price
FROM product_prices
WHERE old_price <> new_price
  OR (old_price IS NULL AND new_price IS NOT NULL)
  OR (old_price IS NOT NULL AND new_price IS NULL)
ORDER BY id;`,
      resultTable: { headers: ['id', 'product', 'old_price', 'new_price'], rows: [['2', 'ノート', '200', '250'], ['4', '付箋', 'NULL', '150'], ['5', 'のり', '300', 'NULL'], ['6', 'クリップ', '0', 'NULL']] },
    },
  ],
  mistakes: [
    {
      title: 'COALESCEで0などに置き換えて比べると、実在する値と区別できない',
      body: 'COALESCE(old_price, 0) <> COALESCE(new_price, 0)のように、NULLを0へ置き換えて<>で比べる書き方があります。しかしクリップのように旧価格が本当に0円で、新価格が未設定の行では、どちらも0になり「変更なし」と判定されます。置き換える値が実際のデータにも存在しうるときは、IS DISTINCT FROMを使ってください。この表では、変更のあるクリップ（id 6）が結果から落ちます。',
      code: `SELECT id, product
FROM product_prices
WHERE COALESCE(old_price, 0) <> COALESCE(new_price, 0)
ORDER BY id;`,
    },
  ],
  notes: [
    {
      title: '行どうしを丸ごと比べることもできる',
      body: 'PostgreSQLでは、(a, b) IS DISTINCT FROM (c, d)のように、カッコで囲んだ複数列の組（行）を比べることもできます。組のどこか1か所でもNULLを含めて異なれば、全体が異なるとみなされます。複数列をまとめて変更検知したいときに、列ごとのORを書かずに済みます。',
      code: `SELECT id, product
FROM product_prices
WHERE (old_price, product) IS DISTINCT FROM (new_price, product)
ORDER BY id;`,
    },
    {
      title: 'PostgreSQL 19では、NULLにならない値どうしの比較が=や<>に置き換わる',
      body: '公式のリリースノートによると、PostgreSQL 19からは、NOT NULL制約のある列のように、NULLにならないと分かる値どうしのIS DISTINCT FROMとIS NOT DISTINCT FROMは、<>と=に置き換えて処理されます。このサイトの実行環境は17なので、NOT NULLの列でも、IS NOT DISTINCT FROMの検索はSeq Scanのままです。19での動作は、実行して確かめていません。',
    },
  ],
  faqs: [
    {
      question: '<>とIS DISTINCT FROMの違いは何ですか？',
      answer: '<>は、どちらかがNULLだと結果がNULLになり、WHEREで行が落ちます。IS DISTINCT FROMはNULLを値として扱い、NULLと値は異なる、NULLどうしは同じとして、必ずtrueかfalseを返します。この表では、old_price <> new_priceが1行、IS DISTINCT FROMが4行です。',
    },
    {
      question: 'NULLとの比較は、IS NULLと= NULLのどちらで書きますか？',
      answer: '= NULLや<> NULLは常にNULLとなり、WHEREでは行が残りません。NULLかどうかはIS NULL、IS NOT NULLで調べます。2つの列をNULLを含めて比べるときに、IS DISTINCT FROMとIS NOT DISTINCT FROMを使います。',
      links: [{ label: 'NULLとの比較の結果を、表で確かめる', href: '/sql/null/#unknown' }],
    },
    {
      question: 'IS DISTINCT FROMは他のデータベースでも使えますか？',
      answer: 'SQL Server 2022以降、SQLite 3.39.0以降、Snowflake、BigQueryでも、同じ書き方を使えます。MySQLでは、IS NOT DISTINCT FROMと同じ働きをする<=>演算子を使います。Oracleでは、DECODE関数で代用できます。書き方は、「ほかのデータベースでの書き方」の節の一覧にまとめています。',
    },
    {
      question: 'IS DISTINCT FROMとIS NOT DISTINCT FROMはどう使い分けますか？',
      answer: '「異なる行（変更のある行）」を取りたいときはIS DISTINCT FROM、「同じ行（変更のない行）」を取りたいときや、NULLどうしを対応させたいJOINにはIS NOT DISTINCT FROMを使います。どちらも、一方を否定すると、もう一方と同じ結果になります。',
    },
  ],
  references: [
    { label: 'PostgreSQL公式：比較関数と演算子（IS DISTINCT FROM）', url: 'https://www.postgresql.org/docs/current/functions-comparison.html', description: 'IS DISTINCT FROM・IS NOT DISTINCT FROMの意味と、NULLの扱い' },
    { label: 'PostgreSQL公式：INSERT（ON CONFLICT句）', url: 'https://www.postgresql.org/docs/current/sql-insert.html#SQL-ON-CONFLICT', description: 'DO UPDATEのWHEREに合う行だけが更新され、RETURNINGで返ること' },
    { label: 'PostgreSQL公式：トリガー関数', url: 'https://www.postgresql.org/docs/current/functions-trigger.html', description: '値が変わらない更新でも行が書き直されることと、そのむだ' },
    { label: 'PostgreSQL公式：インデックスの種類', url: 'https://www.postgresql.org/docs/current/indexes-types.html#INDEXES-TYPES-BTREE', description: 'B-treeインデックスを使える演算子と、IS NULLの扱い' },
    { label: 'PostgreSQL公式：PostgreSQL 19のリリースノート', url: 'https://www.postgresql.org/docs/19/release-19.html', description: 'NULLにならない値どうしのIS DISTINCT FROMを、=や<>に置き換える改良' },
    { label: 'MySQL公式：比較関数と演算子', url: 'https://dev.mysql.com/doc/refman/8.4/en/comparison-operators.html', description: '<=>の働きと、IS NOT DISTINCT FROMとの対応' },
    { label: 'SQL Server公式：IS [NOT] DISTINCT FROM', url: 'https://learn.microsoft.com/en-us/sql/t-sql/queries/is-distinct-from-transact-sql', description: '使える版と、NULLの扱い' },
    { label: 'SQLite公式：3.39.0のリリースノート', url: 'https://www.sqlite.org/releaselog/3_39_0.html', description: 'IS DISTINCT FROMが加わった版' },
    { label: 'Snowflake公式：IS [NOT] DISTINCT FROM', url: 'https://docs.snowflake.com/en/sql-reference/functions/is-distinct-from', description: '書き方と、NULLの扱い' },
    { label: 'BigQuery公式：演算子', url: 'https://docs.cloud.google.com/bigquery/docs/reference/standard-sql/operators', description: 'IS DISTINCT FROMの書き方と、NULLの扱い' },
    { label: 'Oracle Database公式：DECODE', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/DECODE.html', description: 'NULLどうしを同じと見なすこと' },
    { label: 'PostgreSQL公式：行と配列の比較', url: 'https://www.postgresql.org/docs/current/functions-comparisons.html#ROW-WISE-COMPARISON', description: '複数列の行どうしの比較と、IS DISTINCT FROMの扱い' },
  ],
  related: ['null', 'where', 'coalesce', 'nullif', 'update', 'update-from', 'inner-join', 'full-outer-join', 'explain', 'not-in', 'distinct'],
  seeAlso: [{ label: 'ON CONFLICT（PostgreSQL）', href: '/postgresql/on-conflict/' }],
  practiceCategory: 'is-distinct-from',
};
