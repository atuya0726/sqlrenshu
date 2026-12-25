import type { SqlTopic } from '../sqlTopics';

export const fixture = {
  setup: `CREATE TABLE staff (
  id integer PRIMARY KEY,
  name text NOT NULL,
  branch text NOT NULL,
  joined_on date NOT NULL,
  salary integer
);
INSERT INTO staff VALUES
  (1, '青木', '東京', '2020-04-01', 300000),
  (2, '北野', '大阪', '2021-04-01', 280000),
  (3, '中央', '東京', '2018-10-01', 350000),
  (4, '大和', '福岡', '2026-04-01', 240000);
CREATE TABLE sales (
  id integer PRIMARY KEY,
  staff_id integer NOT NULL REFERENCES staff (id),
  sold_on date NOT NULL,
  amount integer NOT NULL
);
INSERT INTO sales VALUES
  (101, 1, '2026-12-01', 12000),
  (102, 1, '2026-12-03', 8000),
  (103, 2, '2026-12-03', 25000),
  (104, 3, '2026-12-05', 9000);`,
  sources: ['SELECT * FROM staff ORDER BY id', 'SELECT * FROM sales ORDER BY id'],
};

const tokyoStaff = `CREATE VIEW tokyo_staff AS
SELECT id, name, branch, joined_on
FROM staff
WHERE branch = '東京';`;

const shortTokyoStaff = `CREATE VIEW tokyo_staff AS
SELECT id, name, branch
FROM staff
WHERE branch = '東京';`;

const branchCounts = `CREATE VIEW branch_counts AS
SELECT branch, COUNT(*) AS staff_count
FROM staff
GROUP BY branch;`;

const staffSales = `CREATE VIEW staff_sales AS
SELECT st.id, st.name,
       COUNT(s.id) AS sales_count,
       COALESCE(SUM(s.amount), 0) AS total_amount
FROM staff AS st
LEFT JOIN sales AS s
  ON s.staff_id = st.id
GROUP BY st.id, st.name;`;

const staffTotals = `CREATE MATERIALIZED VIEW staff_totals AS
SELECT st.id, st.name,
       COALESCE(SUM(s.amount), 0) AS total_amount
FROM staff AS st
LEFT JOIN sales AS s
  ON s.staff_id = st.id
GROUP BY st.id, st.name;

INSERT INTO sales
VALUES (105, 4, '2026-12-06', 7000);`;

export const topic: SqlTopic = {
  slug: 'create-view',
  label: 'CREATE VIEW（ビュー）',
  title: 'SQLのビュー（VIEW）とは？CREATE VIEWの作り方・確認・更新・削除',
  description: 'SQLのビュー（VIEW）をPostgreSQLの実行例で解説。CREATE VIEWでの作成、テーブルとの違い、一覧と定義の確認、CREATE OR REPLACE VIEWでの変更、更新できる条件、DROP VIEW、マテリアライズドビューとの違いを演習つきで学べます。',
  lead: 'ビュー（VIEW）は、SELECT文に名前を付けて保存したものです。データは持たず、使うたびに元の表を読みます。長い結合や集計を短い名前で呼び出したり、見せる行と列を絞ったりするのに使います。',
  sampleIntro: 'staffの1行は社員1人で、branchは支店、joined_onは入社日、salaryは月給（円）です。salesの1行は売上1件で、staff_idは担当した社員、amountは金額（円）です。以下の例は、どれもこの2つの表だけがある状態から始めます。ビューは、それぞれの例の中で作ります。',
  sampleTables: [
    {
      caption: 'staff：社員4人',
      headers: ['id', 'name', 'branch', 'joined_on', 'salary'],
      rows: [
        ['1', '青木', '東京', '2020-04-01', '300000'],
        ['2', '北野', '大阪', '2021-04-01', '280000'],
        ['3', '中央', '東京', '2018-10-01', '350000'],
        ['4', '大和', '福岡', '2026-04-01', '240000'],
      ],
    },
    {
      caption: 'sales：売上4件',
      headers: ['id', 'staff_id', 'sold_on', 'amount'],
      rows: [
        ['101', '1', '2026-12-01', '12000'],
        ['102', '1', '2026-12-03', '8000'],
        ['103', '2', '2026-12-03', '25000'],
        ['104', '3', '2026-12-05', '9000'],
      ],
    },
  ],
  syntax: tokyoStaff,
  syntaxGuide: {
    heading: 'CREATE VIEWの書き方',
    form: `CREATE VIEW ビュー名 AS
SELECT 列1, 列2, ...
FROM 表
WHERE 条件;`,
    body: 'CREATE VIEWの後ろにビューの名前、ASの後ろに保存したいSELECT文を書きます。下の例は、東京支店の社員だけを、月給の列を除いて見せるビューです。作っただけでは、結果の表は出ません。使うときは、FROMに表の名前の代わりにビューの名前を書きます。',
  },
  sections: [
    {
      heading: 'ビューとは：SELECT文に名前を付けて保存したもの',
      id: 'what-is-view',
      body: 'ビューが持っているのは、データではなくSELECT文です。ビューをSELECTするたびに、保存したSELECT文が元の表に対して実行されます。下の例では、東京支店の2人だけが、月給の列を除いて出ます。ビューの名前は表と同じ場所に書けますが、社員のデータがあるのはstaffだけです。',
      table: {
        headers: ['比べる点', 'テーブル', 'ビュー'],
        rows: [
          ['持っているもの', '行のデータ', 'SELECT文'],
          ['SELECTの書き方', 'FROMに名前を書く', 'テーブルと同じ'],
          ['結果が変わるとき', '行を追加、更新、削除したとき', '元の表が変わったとき'],
          ['INSERT・UPDATE・DELETE', 'できる', '単純なビューならできる（変わるのは元の表）'],
          ['インデックス', '作れる', '作れない（元の表のものが使われる）'],
        ],
      },
      code: `${tokyoStaff}

SELECT * FROM tokyo_staff
ORDER BY id;`,
      resultTable: {
        headers: ['id', 'name', 'branch', 'joined_on'],
        rows: [['1', '青木', '東京', '2020-04-01'], ['3', '中央', '東京', '2018-10-01']],
      },
    },
    {
      heading: '長い結合と集計を、短い名前で呼び出す',
      id: 'join-aggregate',
      body: '何度も使う結合や集計は、ビューにしておくと、毎回書かずに済みます。staff_salesは、社員ごとの売上の件数と合計を出すビューです。使う側では、total_amountをふつうの列と同じように扱えます。集計した値の条件にHAVINGではなくWHEREを使えるのは、集計がビューの中で済んでいるからです。',
      code: `${staffSales}

SELECT * FROM staff_sales
WHERE total_amount >= 20000
ORDER BY total_amount DESC;`,
      resultTable: {
        headers: ['id', 'name', 'sales_count', 'total_amount'],
        rows: [['2', '北野', '1', '25000'], ['1', '青木', '2', '20000']],
      },
      links: [{ label: 'LEFT JOINで、売上のない社員も残す', href: '/sql/left-join/' }],
    },
    {
      heading: '元の表を変えると、ビューの結果も変わる',
      id: 'live-data',
      body: 'ビューは使うたびに元の表を読むので、作り直さなくても、いつも今のデータが出ます。大和の売上を1件足してからビューをSELECTすると、大和の合計が0円から7,000円に変わります。',
      code: `${staffSales}

INSERT INTO sales
VALUES (105, 4, '2026-12-06', 7000);

SELECT * FROM staff_sales
ORDER BY id;`,
      resultTable: {
        headers: ['id', 'name', 'sales_count', 'total_amount'],
        rows: [['1', '青木', '2', '20000'], ['2', '北野', '1', '25000'], ['3', '中央', '1', '9000'], ['4', '大和', '1', '7000']],
      },
    },
    {
      heading: 'ビューのメリット・デメリットと使いどころ',
      id: 'use-cases',
      body: 'ビューが向いているのは、下の3つの場面です。デメリットは、元の表の列を変えにくくなることと、短い名前の裏で重い集計が動いていても気づきにくいことです。また、列を外したビューを作るだけでは、元の表を読むことは防げません。見せたくない列があるときは、ビューだけを読めるように、GRANTで権限を分けます。例のSQLは、3つ目の場面です。ビューの名前の後ろのカッコに列名を並べると、見せる列名だけを変えられます。',
      table: {
        headers: ['場面', 'ビューにするもの', 'メリット'],
        rows: [
          ['同じ集計を何度も使う', '結合と集計のSELECT文', '計算の決まりを変えるとき、直すのが1か所で済む'],
          ['見せる行と列を絞る', '月給を除いた社員の一覧', '使う人が、要らない列を気にせずに済む'],
          ['列の名前をそろえる', '日本語の列名を付けた一覧', '元の表を変えずに、表計算ソフトなどへ渡せる'],
        ],
      },
      code: `CREATE VIEW staff_list (社員番号, 氏名, 支店) AS
SELECT id, name, branch
FROM staff;

SELECT * FROM staff_list
ORDER BY 社員番号;`,
      resultTable: {
        headers: ['社員番号', '氏名', '支店'],
        rows: [['1', '青木', '東京'], ['2', '北野', '大阪'], ['3', '中央', '東京'], ['4', '大和', '福岡']],
      },
    },
    {
      heading: 'ビューの一覧を確認する',
      id: 'list',
      body: 'ビューの一覧は、pg_viewsで確かめます。PostgreSQLがもともと持っているビューも入っているので、schemanameで自分のスキーマ（ふつうはpublic）に絞ります。psqlでは、\\dvでも一覧を出せます。ブラウザの実行環境はpsqlではないので、\\dvは使えません。',
      code: `${shortTokyoStaff}

${branchCounts}

SELECT viewname
FROM pg_views
WHERE schemaname = 'public'
ORDER BY viewname;`,
      resultTable: { headers: ['viewname'], rows: [['branch_counts'], ['tokyo_staff']] },
    },
    {
      heading: 'ビューの定義を確認する',
      id: 'definition',
      body: 'ビューに保存されたSELECT文は、pg_get_viewdefで確かめます。カッコの1つ目には、ビューの名前を\'tokyo_staff\'::regclassの形で書きます。2つ目のtrueは、読みやすく整える指定です。返ってくるのは、書いたSQLそのものではなく、PostgreSQLが組み立て直した文です。そのため、改行の位置が変わり、\'東京\'に型の名前が付いています。pg_viewsのdefinition列や、psqlの\\d+ ビュー名でも確かめられます。',
      code: `${shortTokyoStaff}

SELECT pg_get_viewdef('tokyo_staff'::regclass, true);`,
      resultTable: {
        headers: ['pg_get_viewdef'],
        rows: [[" SELECT id,\n    name,\n    branch\n   FROM staff\n  WHERE branch = '東京'::text;"]],
      },
    },
    {
      heading: 'CREATE OR REPLACE VIEWで、ビューを変更する',
      id: 'or-replace',
      body: '同じ名前のビューがあるときにCREATE VIEWを実行すると、エラーになります。CREATE OR REPLACE VIEWなら、ビューがあれば中身を入れ替え、なければ新しく作ります。変えられる範囲は、下の表のとおりです。例のSQLは、最後に入社日の列を足しています。列を減らそうとすると、エラーになります。',
      table: {
        headers: ['変えたいこと', 'OR REPLACE', 'できないときの方法'],
        rows: [
          ['WHEREの条件、計算の中身', 'できる', '―'],
          ['列を最後に足す', 'できる', '―'],
          ['列を減らす、途中に足す、並べ替える', 'エラー', 'DROP VIEWで消してから作り直す'],
          ['列のデータ型を変える', 'エラー', 'DROP VIEWで消してから作り直す'],
          ['列の名前を変える', 'エラー', 'ALTER VIEW … RENAME COLUMN'],
        ],
      },
      code: `${shortTokyoStaff}

CREATE OR REPLACE VIEW tokyo_staff AS
SELECT id, name, branch, joined_on
FROM staff
WHERE branch = '東京';

SELECT * FROM tokyo_staff
ORDER BY id;`,
      resultTable: {
        headers: ['id', 'name', 'branch', 'joined_on'],
        rows: [['1', '青木', '東京', '2020-04-01'], ['3', '中央', '東京', '2018-10-01']],
      },
      failing: {
        code: `CREATE OR REPLACE VIEW tokyo_staff AS
SELECT id, name
FROM staff
WHERE branch = '東京';`,
        error: 'cannot drop columns from view',
      },
    },
    {
      heading: '列を減らすときは、ビューを消してから作り直す',
      id: 'recreate',
      body: '列を減らすときや、途中に足すときは、DROP VIEWで消してからCREATE VIEWで作り直します。2つの文をBEGINとCOMMITで囲むと、作り直しに失敗しても、前のビューが残ります。ビューに付けた権限は一緒に消えるので、作り直した後にもう一度付けます。',
      code: `${shortTokyoStaff}

BEGIN;
DROP VIEW tokyo_staff;
CREATE VIEW tokyo_staff AS
SELECT id, name
FROM staff
WHERE branch = '東京';
COMMIT;

SELECT * FROM tokyo_staff
ORDER BY id;`,
      resultTable: { headers: ['id', 'name'], rows: [['1', '青木'], ['3', '中央']] },
    },
    {
      heading: 'DROP VIEWで、ビューを削除する',
      id: 'drop-view',
      body: 'DROP VIEWの後ろに、消すビューの名前を書きます。消えるのは保存したSELECT文だけで、元の表の行は減りません。下の例でも、ビューを消した後のstaffは4人のままです。ビューが無いかもしれないときは、DROP VIEW IF EXISTS tokyo_staffと書くと、エラーになりません。',
      code: `${shortTokyoStaff}

DROP VIEW tokyo_staff;

SELECT COUNT(*) AS staff_count
FROM staff;`,
      resultTable: { headers: ['staff_count'], rows: [['4']] },
      failing: { code: 'SELECT * FROM tokyo_staff;', error: 'relation "tokyo_staff" does not exist' },
    },
    {
      heading: 'ビューが使っている列は、元の表から消せない',
      id: 'dependency',
      body: 'ビューが使っている列は、元の表から削除できません。データ型も変えられません。どのビューが、表のどの列を使っているかは、information_schema.view_column_usageで調べます。列を変えるときは、ビューを消し、表を変えてから、ビューを作り直します。',
      code: `${shortTokyoStaff}

SELECT view_name, column_name
FROM information_schema.view_column_usage
WHERE table_schema = 'public'
  AND table_name = 'staff'
ORDER BY view_name, column_name;`,
      resultTable: {
        headers: ['view_name', 'column_name'],
        rows: [['tokyo_staff', 'branch'], ['tokyo_staff', 'id'], ['tokyo_staff', 'name']],
      },
      failing: {
        code: 'ALTER TABLE staff DROP COLUMN branch;',
        error: 'cannot drop column branch of table staff because other objects depend on it',
      },
      links: [{ label: 'ALTER TABLEで列を削除する', href: '/sql/alter-table/#drop-column' }],
    },
    {
      heading: 'ビューを通して、元の表を更新する',
      id: 'update',
      body: '1つの表から行と列を選ぶだけのビューには、INSERT、UPDATE、DELETEも実行できます。変わるのは元の表です。下の例は、東京支店の月給を1万円上げます。UPDATEにWHEREはありませんが、ビューの条件が効くので、大阪と福岡の社員は変わりません。INSERTでは、ビューに無い列に、既定値かNULLが入ります。',
      code: `CREATE VIEW tokyo_pay AS
SELECT id, name, salary
FROM staff
WHERE branch = '東京';

UPDATE tokyo_pay
SET salary = salary + 10000;

SELECT id, name, branch, salary
FROM staff
ORDER BY id;`,
      resultTable: {
        headers: ['id', 'name', 'branch', 'salary'],
        rows: [['1', '青木', '東京', '310000'], ['2', '北野', '大阪', '280000'], ['3', '中央', '東京', '360000'], ['4', '大和', '福岡', '240000']],
      },
    },
    {
      heading: '更新できるビューの条件',
      id: 'updatable',
      body: 'どのビューも更新できるわけではありません。PostgreSQLが自動で更新できるのは、下の条件をすべて満たすビューです。作ったビューが更新できるかは、information_schema.viewsのis_updatableで分かります。更新できるビューの中でも、salary * 12のように計算で作った列は変えられません。',
      table: {
        headers: ['条件', '更新できない例'],
        rows: [
          ['FROMに書くのが、1つの表か、更新できるビュー1つだけ', 'JOINで2つの表を結ぶビュー'],
          ['いちばん外側に、WITH、DISTINCT、GROUP BY、HAVING、LIMIT、OFFSETが無い', '支店ごとの人数、上位10件'],
          ['いちばん外側に、UNION、INTERSECT、EXCEPTが無い', '2つの表を縦につないだ一覧'],
          ['SELECTの列に、集約関数、ウィンドウ関数、複数の行を返す関数が無い', 'SUM、ROW_NUMBER、generate_series'],
        ],
      },
      code: `${shortTokyoStaff}

${branchCounts}

SELECT table_name, is_updatable
FROM information_schema.views
WHERE table_schema = 'public'
ORDER BY table_name;`,
      resultTable: { headers: ['table_name', 'is_updatable'], rows: [['branch_counts', 'NO'], ['tokyo_staff', 'YES']] },
      failing: {
        code: `UPDATE branch_counts
SET staff_count = 5
WHERE branch = '東京';`,
        error: 'cannot update view "branch_counts"',
      },
    },
    {
      heading: 'WITH CHECK OPTIONで、ビューの条件から外れる更新を防ぐ',
      id: 'check-option',
      body: 'ふつうのビューでは、東京支店のビューを通して、社員の支店を大阪に変えることもできます。変えた社員は、エラーも出ずにビューから消えます。WITH CHECK OPTIONを付けると、ビューの条件に合わない行になるINSERTとUPDATEが、エラーになります。下のINSERTは、東京支店の社員なので通ります。',
      code: `CREATE VIEW tokyo_staff AS
SELECT id, name, branch, joined_on
FROM staff
WHERE branch = '東京'
WITH CHECK OPTION;

INSERT INTO tokyo_staff
VALUES (5, '恵比寿', '東京', '2027-01-04');

SELECT * FROM tokyo_staff
ORDER BY id;`,
      resultTable: {
        headers: ['id', 'name', 'branch', 'joined_on'],
        rows: [['1', '青木', '東京', '2020-04-01'], ['3', '中央', '東京', '2018-10-01'], ['5', '恵比寿', '東京', '2027-01-04']],
      },
      failing: {
        code: `UPDATE tokyo_staff
SET branch = '大阪'
WHERE id = 1;`,
        error: 'new row violates check option for view "tokyo_staff"',
      },
    },
    {
      heading: 'ビュー、WITH、サブクエリ、CREATE TABLE ASの使い分け',
      id: 'vs-with',
      body: 'どれも、SELECTの結果に名前を付けて使う書き方です。違うのは、その名前を使える範囲と、結果を保存するかどうかです。1つの文の中だけで使うならWITH、ほかの文からも使うならビューが向いています。下の例は、WITHで付けた名前が、次の文では使えないことを確かめています。',
      table: {
        headers: ['書き方', '名前を使える範囲', '結果の保存', '向いている場面'],
        rows: [
          ['サブクエリ', '書いた文の中', 'しない', '1か所でだけ使う'],
          ['WITH', '書いた文の中', 'しない', '長い文を段階に分ける'],
          ['ビュー', '消すまで', 'しない', 'いろいろな文で同じ結果を使う'],
          ['マテリアライズドビュー', '消すまで', 'する（後で入れ替えられる）', '重い集計を何度も読む'],
          ['CREATE TABLE AS', '消すまで', 'する（元の表とつながらない）', 'その時点の控えを残す'],
        ],
      },
      code: `WITH staff_sales AS (
  SELECT staff_id, SUM(amount) AS total_amount
  FROM sales
  GROUP BY staff_id
)
SELECT st.name, ss.total_amount
FROM staff_sales AS ss
JOIN staff AS st
  ON st.id = ss.staff_id
ORDER BY ss.total_amount DESC;`,
      resultTable: { headers: ['name', 'total_amount'], rows: [['北野', '25000'], ['青木', '20000'], ['中央', '9000']] },
      failing: { code: 'SELECT * FROM staff_sales;', error: 'relation "staff_sales" does not exist' },
      links: [
        { label: 'WITH（CTE）で、長い問い合わせを分ける', href: '/sql/with/' },
        { label: 'サブクエリの書き方', href: '/sql/subquery/' },
      ],
    },
    {
      heading: 'マテリアライズドビューとの違い：結果を保存する',
      id: 'materialized-view',
      body: 'マテリアライズドビューは、SELECT文だけでなく、その結果も行として保存します。読むたびに集計をやり直さないので、重い集計を何度も読む場面に向いています。その代わり、元の表が変わっても、中身は自動では変わりません。下の例でも、大和の売上を足した後の合計は、0円のままです。',
      table: {
        headers: ['比べる点', 'ビュー', 'マテリアライズドビュー'],
        rows: [
          ['保存するもの', 'SELECT文', 'SELECT文と、その結果'],
          ['読むとき', '元の表を読む', '保存した結果を読む'],
          ['元の表が変わったとき', '次に読むと反映される', 'REFRESHするまで変わらない'],
          ['インデックス', '作れない', '作れる'],
          ['INSERT・UPDATE・DELETE', '単純なビューならできる', 'できない'],
          ['一覧', 'pg_views', 'pg_matviews'],
          ['削除', 'DROP VIEW', 'DROP MATERIALIZED VIEW'],
        ],
      },
      code: `${staffTotals}

SELECT * FROM staff_totals
ORDER BY id;`,
      resultTable: {
        headers: ['id', 'name', 'total_amount'],
        rows: [['1', '青木', '20000'], ['2', '北野', '25000'], ['3', '中央', '9000'], ['4', '大和', '0']],
      },
    },
    {
      heading: 'REFRESH MATERIALIZED VIEWで、保存した結果を入れ替える',
      id: 'refresh',
      body: 'REFRESH MATERIALIZED VIEWを実行すると、保存してあるSELECT文がもう一度実行され、中身がすべて入れ替わります。大和の合計も7,000円になりました。元の表に合わせて自動で動く仕組みではないので、夜間の処理などで決まった時間に実行します。UNIQUEインデックスを作っておくと、CONCURRENTLYを付けて、ほかの人が読むのを止めずに入れ替えられます。',
      code: `${staffTotals}

REFRESH MATERIALIZED VIEW staff_totals;

SELECT * FROM staff_totals
ORDER BY id;`,
      resultTable: {
        headers: ['id', 'name', 'total_amount'],
        rows: [['1', '青木', '20000'], ['2', '北野', '25000'], ['3', '中央', '9000'], ['4', '大和', '7000']],
      },
    },
    {
      heading: 'ビューは遅いのか：実行計画で確かめる',
      id: 'performance',
      body: 'PostgreSQLは、ビューの中のSELECT文と、外側に書いた条件を、1つの問い合わせにまとめてから読み方を決めます。社員を2万人に増やしてidで1人を探すと、元の表の主キーのインデックスが使われました。ビューを使わずに書いたときと、同じ実行計画です。ビューが遅いときは、中の結合や集計に時間がかかっていないかを、EXPLAINで確かめます。ビューにはインデックスを作れないので、元の表の列に作ります。',
      code: `INSERT INTO staff
SELECT n, '社員' || n,
       CASE WHEN n % 10 = 0 THEN '東京' ELSE '大阪' END,
       DATE '2020-04-01', 250000
FROM generate_series(5, 20000) AS g(n);
ANALYZE staff;

${tokyoStaff}

EXPLAIN (COSTS OFF)
SELECT * FROM tokyo_staff
WHERE id = 420;`,
      resultTable: {
        headers: ['QUERY PLAN'],
        rows: [['Index Scan using staff_pkey on staff'], ['  Index Cond: (id = 420)'], ["  Filter: (branch = '東京'::text)"]],
      },
      failing: {
        code: 'CREATE INDEX tokyo_staff_joined_idx ON tokyo_staff (joined_on);',
        error: 'cannot create index on relation "tokyo_staff"',
      },
      links: [
        { label: 'EXPLAINの見方', href: '/sql/explain/' },
        { label: '元の表の列に、インデックスを作る', href: '/sql/create-index/' },
      ],
    },
  ],
  mistakes: [
    {
      title: '同じ名前の列が2つあるSELECT文を、そのままビューにする',
      body: 'salesにもstaffにも、idという列があります。SELECTするだけなら動きますが、ビューの列名は重ねられないので、CREATE VIEWではエラーになります。必要な列だけを書き、名前が重なる列には、ASで別の名前を付けます。',
      code: `CREATE VIEW sales_list AS
SELECT *
FROM sales AS s
JOIN staff AS st
  ON st.id = s.staff_id;`,
      error: 'column "id" specified more than once',
    },
    {
      title: 'SELECT * で作ったビューに、後から足した列が出ない',
      body: '* は、ビューを作った時点の列の並びとして保存されます。元の表にemailを足しても、ビューの列は5つのままです。CREATE OR REPLACE VIEWで同じSELECT文をもう一度保存すると、emailが最後に加わります。',
      code: `CREATE VIEW staff_all AS
SELECT * FROM staff;

ALTER TABLE staff ADD COLUMN email text;

SELECT * FROM staff_all
ORDER BY id;`,
    },
    {
      title: 'ビューを、DROP TABLEで消そうとする',
      body: 'DROP TABLEで消せるのは表だけです。ビューはDROP VIEW、マテリアライズドビューはDROP MATERIALIZED VIEWで消します。',
      code: `CREATE VIEW staff_names AS
SELECT id, name FROM staff;

DROP TABLE staff_names;`,
      error: '"staff_names" is not a table',
    },
  ],
  notes: [
    {
      title: '試すだけなら、一時ビューにする',
      body: 'CREATE TEMP VIEWで作ったビューは、データベースへの接続を切ると自動で消えます。長いSELECT文を分けて確かめるときに、消し忘れを気にせずに使えます。',
      code: `CREATE TEMP VIEW december_sales AS
SELECT * FROM sales
WHERE sold_on >= '2026-12-01';

SELECT COUNT(*) FROM december_sales;`,
    },
    {
      title: '名前だけを変えるなら、ALTER VIEW',
      body: 'ビューの名前や列の名前だけを変えるときは、作り直さずにALTER VIEWを使えます。元の表の列名は変わりません。',
      code: `CREATE VIEW staff_names AS
SELECT id, name FROM staff;

ALTER VIEW staff_names RENAME COLUMN name TO staff_name;
ALTER VIEW staff_names RENAME TO staff_directory;

SELECT * FROM staff_directory
ORDER BY id;`,
    },
  ],
  faqs: [
    {
      question: '「ビューの更新」とは、何をすることですか？',
      answer: '3つの意味で使われます。ビューのSELECT文を変えるならCREATE OR REPLACE VIEW、ビューを通して元の表のデータを変えるならUPDATE、マテリアライズドビューに保存した結果を新しくするならREFRESH MATERIALIZED VIEWです。ふつうのビューは、SELECTするたびに元の表を読むので、データを新しくする操作は要りません。',
    },
    {
      question: 'CREATE VIEWとCREATE TABLE ASの違いは何ですか？',
      answer: 'CREATE TABLE ASは、SELECTを1回だけ実行して、結果を新しい表に入れます。その後に元の表を変えても、新しい表は変わりません。ビューは、SELECTするたびに元の表を読みます。その時点の控えを残すならCREATE TABLE AS、いつも今のデータを見るならビューを使います。',
      links: [{ label: 'CREATE TABLE ASで、検索結果から表を作る', href: '/sql/create-table/#create-table-as' }],
    },
    {
      question: 'ビューの中にORDER BYを書けますか？',
      answer: '書けます。ただし、結果の順番が保証されるのは、いちばん外側のSELECTにORDER BYを書いたときだけです。順番が必要なら、ビューを使う側のSELECTに書きます。',
    },
    {
      question: 'ビューからビューを作れますか？',
      answer: '作れます。FROMに、表の代わりに別のビューを書きます。ほかのビューから使われているビューは、そのままではDROP VIEWで消せません。DROP VIEW ビュー名 CASCADEと書くと、それを使っているビューも一緒に消えるので、消えるものを確かめてから使います。',
    },
    {
      question: 'MySQLやSQL Serverでも、同じように書けますか？',
      answer: 'CREATE VIEW ビュー名 AS SELECT文、という基本の形は同じです。定義を変える書き方は、PostgreSQL、MySQL、Oracle DatabaseではCREATE OR REPLACE VIEW、SQL Server（2016 SP1以降）ではCREATE OR ALTER VIEWです。SQLiteのビューは読み取り専用で、INSERT、UPDATE、DELETEの対象にはできません。',
    },
  ],
  references: [
    { label: 'PostgreSQL公式：CREATE VIEW', url: 'https://www.postgresql.org/docs/current/sql-createview.html', description: 'ビューがデータを持たないこと、OR REPLACEで変えられる範囲、更新できるビューの条件、CHECK OPTION、一時ビュー' },
    { label: 'PostgreSQL公式：DROP VIEW', url: 'https://www.postgresql.org/docs/current/sql-dropview.html', description: 'IF EXISTSとCASCADE' },
    { label: 'PostgreSQL公式：ALTER VIEW', url: 'https://www.postgresql.org/docs/current/sql-alterview.html', description: 'ビューの名前と列の名前の変更' },
    { label: 'PostgreSQL公式：pg_views', url: 'https://www.postgresql.org/docs/current/view-pg-views.html', description: 'ビューの一覧と定義' },
    { label: 'PostgreSQL公式：システム情報関数（pg_get_viewdef）', url: 'https://www.postgresql.org/docs/current/functions-info.html', description: '組み立て直した定義が返ること' },
    { label: 'PostgreSQL公式：psql', url: 'https://www.postgresql.org/docs/current/app-psql.html', description: '\\dvと\\d+' },
    { label: 'PostgreSQL公式：information_schema.views', url: 'https://www.postgresql.org/docs/current/infoschema-views.html', description: 'is_updatableの意味' },
    { label: 'PostgreSQL公式：information_schema.view_column_usage', url: 'https://www.postgresql.org/docs/current/infoschema-view-column-usage.html', description: 'ビューが使っている列の調べ方' },
    { label: 'PostgreSQL公式：CREATE MATERIALIZED VIEW', url: 'https://www.postgresql.org/docs/current/sql-creatematerializedview.html', description: '結果を保存すること' },
    { label: 'PostgreSQL公式：REFRESH MATERIALIZED VIEW', url: 'https://www.postgresql.org/docs/current/sql-refreshmaterializedview.html', description: '中身の入れ替えと、CONCURRENTLYの条件' },
    { label: 'PostgreSQL公式：ビューとルールシステム', url: 'https://www.postgresql.org/docs/current/rules-views.html', description: 'ビューの条件と外側の条件が、1つの問い合わせとして計画されること' },
    { label: 'PostgreSQL公式：CREATE TABLE AS', url: 'https://www.postgresql.org/docs/current/sql-createtableas.html', description: 'ビューとの違い' },
    { label: 'PostgreSQL公式：行の並べ替え（ORDER BY）', url: 'https://www.postgresql.org/docs/current/queries-order.html', description: '順番が保証される条件' },
    { label: 'MySQL公式：CREATE VIEW', url: 'https://dev.mysql.com/doc/refman/8.4/en/create-view.html', description: 'CREATE OR REPLACE VIEWの構文' },
    { label: 'SQL Server公式：CREATE VIEW', url: 'https://learn.microsoft.com/en-us/sql/t-sql/statements/create-view-transact-sql', description: 'CREATE OR ALTER VIEWの構文と、使えるバージョン' },
    { label: 'Oracle Database公式：CREATE VIEW', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/CREATE-VIEW.html', description: 'CREATE OR REPLACE VIEWの構文' },
    { label: 'SQLite公式：CREATE VIEW', url: 'https://www.sqlite.org/lang_createview.html', description: 'ビューが読み取り専用であること' },
  ],
  related: ['with', 'subquery', 'create-table', 'alter-table', 'create-index', 'explain', 'inner-join', 'group-by', 'update'],
  practiceCategory: 'create-view',
};
