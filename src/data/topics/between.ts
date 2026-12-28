import type { SqlTopic } from '../sqlTopics';

// orders、campaigns、price_bands は、それぞれの節でだけ使う。冒頭の元の表には出さず、節の中の表で示す。
export const fixture = {
  setup: `CREATE TABLE products (id integer PRIMARY KEY, name text NOT NULL, price integer, released_on date NOT NULL);
INSERT INTO products VALUES
  (1, '消しゴム', 80, '2026-08-31'),
  (2, 'ペン', 100, '2026-09-01'),
  (3, '定規', 150, '2026-09-15'),
  (4, 'ノート', 200, '2026-09-30'),
  (5, 'はさみ', 480, '2026-10-01'),
  (6, '付箋', NULL, '2026-09-30');
CREATE TABLE orders (id integer PRIMARY KEY, ordered_at timestamp NOT NULL);
INSERT INTO orders VALUES
  (1, '2026-09-01 00:00:00'),
  (2, '2026-09-30 00:00:00'),
  (3, '2026-09-30 15:30:00'),
  (4, '2026-10-01 00:00:00');
CREATE TABLE campaigns (name text PRIMARY KEY, starts_on date NOT NULL, ends_on date NOT NULL);
INSERT INTO campaigns VALUES
  ('新学期セール', '2026-08-20', '2026-09-10'),
  ('秋の文具市', '2026-09-10', '2026-09-30'),
  ('年末セール', '2026-12-01', '2026-12-31');
CREATE TABLE price_bands (band text PRIMARY KEY, min_price integer NOT NULL, max_price integer NOT NULL);
INSERT INTO price_bands VALUES ('99円まで', 0, 99), ('100円台', 100, 199), ('200円以上', 200, 99999);`,
  sources: ['SELECT * FROM products ORDER BY id'],
};

export const topic: SqlTopic = {
  slug: 'between',
  label: 'BETWEEN',
  title: 'SQLのBETWEENの使い方：境界値は含む？日付の範囲とNOT BETWEEN',
  description: 'SQLのBETWEENで範囲を指定する方法を、元の表と実行結果で解説。両端の値を含むこと、以上・未満との書き分け、NOT BETWEEN、日付と日時の範囲で最終日が漏れる理由、NULLや順序の注意をPostgreSQLで確かめられます。',
  lead: 'BETWEENは、値が「AからBまで」の範囲に入っているかを調べる条件です。両端のAとBも範囲に含みます。商品の表を使って、値段と日付の範囲を指定しながら、境目の値がどう扱われるかを確かめます。',
  sampleIntro: 'productsは商品の表で、1行が1つの商品です。priceは値段（円）、released_onは発売日です。付箋は値段がまだ決まっていないので、priceがNULLです。',
  sampleTables: [
    {
      caption: 'products：商品6件',
      headers: ['id（商品ID）', 'name（商品名）', 'price（値段）', 'released_on（発売日）'],
      rows: [
        ['1', '消しゴム', '80', '2026-08-31'],
        ['2', 'ペン', '100', '2026-09-01'],
        ['3', '定規', '150', '2026-09-15'],
        ['4', 'ノート', '200', '2026-09-30'],
        ['5', 'はさみ', '480', '2026-10-01'],
        ['6', '付箋', 'NULL', '2026-09-30'],
      ],
    },
  ],
  syntaxGuide: {
    heading: 'BETWEENの基本構文と使い方',
    form: 'SELECT 列1, 列2, ...\nFROM 表の名前\nWHERE 列 BETWEEN 小さい値 AND 大きい値;',
    body: 'WHEREの後ろに、調べる列、BETWEEN、範囲の始まり、AND、範囲の終わりの順に書きます。このANDは範囲の両端を区切る記号で、条件をつなぐANDとは役割が違います。値段が100円から200円までの商品を取り出すSQLは、次のとおりです。',
  },
  syntax: 'SELECT name, price\nFROM products\nWHERE price BETWEEN 100 AND 200;',
  sections: [
    {
      id: 'inclusive',
      heading: 'BETWEENは、両端の値を含む',
      body: 'BETWEEN 100 AND 200は「100以上、200以下」です。ちょうど100円のペンと、ちょうど200円のノートも結果に入ります。80円の消しゴムと480円のはさみは範囲の外です。値段がNULLの付箋も、範囲に入っているとは判定できないので出ません。',
      code: 'SELECT name, price\nFROM products\nWHERE price BETWEEN 100 AND 200\nORDER BY price;',
      resultTable: { headers: ['name', 'price'], rows: [['ペン', '100'], ['定規', '150'], ['ノート', '200']] },
    },
    {
      id: 'comparison',
      heading: '>=と<=で書いても、同じ結果になる',
      body: 'BETWEENは、2つの比較をまとめた書き方です。price >= 100 AND price <= 200と書いても、同じ3行が返ります。列名を1回書けば済み、範囲であることがひと目で分かるのがBETWEENの良いところです。',
      code: 'SELECT name, price\nFROM products\nWHERE price >= 100\n  AND price <= 200\nORDER BY price;',
      resultTable: { headers: ['name', 'price'], rows: [['ペン', '100'], ['定規', '150'], ['ノート', '200']] },
      links: [{ label: '比較演算子（=、<>、>、<=）の使い方', href: '/sql/where/' }],
    },
    {
      id: 'exclusive',
      heading: '「以上・未満」のように、端を含めないときは比較演算子で書く',
      body: 'BETWEENには、片方の端だけを外す書き方がありません。「100円以上、200円未満」のように境目を含めたくないときは、>=と<で書きます。ちょうど200円のノートが外れ、ペンと定規の2行になりました。',
      code: 'SELECT name, price\nFROM products\nWHERE price >= 100\n  AND price < 200\nORDER BY price;',
      resultTable: { headers: ['name', 'price'], rows: [['ペン', '100'], ['定規', '150']] },
    },
    {
      id: 'not-between',
      heading: 'NOT BETWEENで、範囲の外を取り出す',
      body: 'NOT BETWEEN 100 AND 200は「100より小さいか、200より大きい」です。両端の100円と200円は範囲の中なので、結果に入りません。残るのは消しゴムとはさみです。値段がNULLの付箋は、NOTを付けても出てきません。NULLは範囲の中とも外とも判定できないためです。付箋も出したいときは、OR price IS NULLを足します。',
      code: 'SELECT name, price\nFROM products\nWHERE price NOT BETWEEN 100 AND 200\nORDER BY price;',
      resultTable: { headers: ['name', 'price'], rows: [['消しゴム', '80'], ['はさみ', '480']] },
      links: [{ label: 'NULLを比べると、どうなるか', href: '/sql/null/#unknown' }],
    },
    {
      id: 'date',
      heading: '日付（DATE型）の範囲を指定する',
      body: "日付も同じ書き方で絞り込めます。日付は'2026-09-01'のように、引用符で囲んで年-月-日の順に書きます。released_onは時刻を持たないDATE型なので、9月1日と9月30日に発売した商品も含めて、9月中の4件が正しく取り出せます。",
      code: "SELECT name, released_on\nFROM products\nWHERE released_on BETWEEN '2026-09-01' AND '2026-09-30'\nORDER BY released_on, id;",
      resultTable: { headers: ['name', 'released_on'], rows: [['ペン', '2026-09-01'], ['定規', '2026-09-15'], ['ノート', '2026-09-30'], ['付箋', '2026-09-30']] },
    },
    {
      id: 'timestamp',
      heading: '日時（TIMESTAMP型）では、最終日の途中のデータが漏れる',
      body: "次のordersは、注文の日時を時刻まで記録した表です。9月分を取り出すつもりでBETWEEN '2026-09-01' AND '2026-09-30'と書くと、idが3の注文（9月30日15時30分）が抜けます。日時と比べるとき、'2026-09-30'は9月30日の0時0分として扱われるためです。エラーにはならないので、件数が少ないことに気づきにくい間違いです。",
      table: { caption: 'orders：注文4件', headers: ['id（注文ID）', 'ordered_at（注文日時）'], rows: [['1', '2026-09-01 00:00:00'], ['2', '2026-09-30 00:00:00'], ['3', '2026-09-30 15:30:00'], ['4', '2026-10-01 00:00:00']] },
      code: "SELECT id, ordered_at\nFROM orders\nWHERE ordered_at BETWEEN '2026-09-01' AND '2026-09-30'\nORDER BY id;",
      resultTable: { headers: ['id', 'ordered_at'], rows: [['1', '2026-09-01 00:00:00'], ['2', '2026-09-30 00:00:00']] },
    },
    {
      id: 'half-open',
      heading: '日時の1か月分は、「翌月1日より前」で指定する',
      body: "日時の範囲は、始まりを>=、終わりを次の日や翌月の始まりの<で書きます。9月分なら「9月1日以上、10月1日未満」です。9月30日15時30分の注文が入り、10月1日0時ちょうどの注文は入りません。BETWEEN '2026-09-01' AND '2026-10-01'と書くと、両端を含むので、10月1日0時の注文まで入ってしまいます。",
      code: "SELECT id, ordered_at\nFROM orders\nWHERE ordered_at >= '2026-09-01'\n  AND ordered_at < '2026-10-01'\nORDER BY id;",
      resultTable: { headers: ['id', 'ordered_at'], rows: [['1', '2026-09-01 00:00:00'], ['2', '2026-09-30 00:00:00'], ['3', '2026-09-30 15:30:00']] },
      links: [{ label: '日付と日時で絞り込む方法（1日分、1か月分）', href: '/sql/date-filter/' }],
    },
    {
      id: 'and-or',
      heading: 'ほかの条件と組み合わせる（AND・OR）',
      body: 'BETWEENの後に、ANDやORで条件を続けられます。最初のANDは範囲の区切り、次のANDは条件のつなぎです。改行して書くと見分けやすくなります。ここでは100円から200円までの商品のうち、9月10日以降に発売したものだけを残したので、9月1日発売のペンが外れました。',
      code: "SELECT name, price, released_on\nFROM products\nWHERE price BETWEEN 100 AND 200\n  AND released_on >= '2026-09-10'\nORDER BY price;",
      resultTable: { headers: ['name', 'price', 'released_on'], rows: [['定規', '150', '2026-09-15'], ['ノート', '200', '2026-09-30']] },
    },
    {
      id: 'between-columns',
      heading: '指定した日が、開始日と終了日の間にあるかを調べる',
      body: "BETWEENの両端には、値のほかに列も書けます。次のcampaignsから、9月10日に開催中のセールを取り出します。調べる日を左に、開始日と終了日の列を右に書きます。両端を含むので、9月10日に終わる新学期セールも、9月10日に始まる秋の文具市も結果に入ります。今日開催中のものを調べるなら、DATE '2026-09-10'をCURRENT_DATEに変えます。",
      table: { caption: 'campaigns：セール3件', headers: ['name（セール名）', 'starts_on（開始日）', 'ends_on（終了日）'], rows: [['新学期セール', '2026-08-20', '2026-09-10'], ['秋の文具市', '2026-09-10', '2026-09-30'], ['年末セール', '2026-12-01', '2026-12-31']] },
      code: "SELECT name, starts_on, ends_on\nFROM campaigns\nWHERE DATE '2026-09-10' BETWEEN starts_on AND ends_on\nORDER BY starts_on;",
      resultTable: { headers: ['name', 'starts_on', 'ends_on'], rows: [['新学期セール', '2026-08-20', '2026-09-10'], ['秋の文具市', '2026-09-10', '2026-09-30']] },
    },
    {
      id: 'case',
      heading: 'CASEの中で使い、値段の帯に分ける',
      body: 'BETWEENはWHEREのほか、CASEの条件にも書けます。値段を3つの帯に分けて表示しました。整数の値段なら、0〜99、100〜199のように、隣の帯と重ならない数で区切ります。値段がNULLの付箋は、どのBETWEENにも当てはまらず、ELSEの「未定」になります。',
      code: "SELECT\n  name,\n  price,\n  CASE\n    WHEN price BETWEEN 0 AND 99 THEN '99円まで'\n    WHEN price BETWEEN 100 AND 199 THEN '100円台'\n    WHEN price >= 200 THEN '200円以上'\n    ELSE '未定'\n  END AS price_band\nFROM products\nORDER BY id;",
      resultTable: { headers: ['name', 'price', 'price_band'], rows: [['消しゴム', '80', '99円まで'], ['ペン', '100', '100円台'], ['定規', '150', '100円台'], ['ノート', '200', '200円以上'], ['はさみ', '480', '200円以上'], ['付箋', 'NULL', '未定']] },
      links: [{ label: 'CASEの使い方', href: '/sql/case/' }],
    },
    {
      id: 'join',
      heading: '範囲の表と結合する（JOIN … ON … BETWEEN）',
      body: '区切りの値を表に入れておくと、SQLを直さずに帯を変えられます。JOINのONにBETWEENを書くと、値段が下限と上限の間に入る帯とつながります。前の節と同じ分類になりますが、INNER JOINなので、どの帯にも入らない付箋は結果から外れます。',
      table: { caption: 'price_bands：値段の帯', headers: ['band（帯の名前）', 'min_price（下限）', 'max_price（上限）'], rows: [['99円まで', '0', '99'], ['100円台', '100', '199'], ['200円以上', '200', '99999']] },
      code: 'SELECT products.name, products.price, price_bands.band\nFROM products\nJOIN price_bands\n  ON products.price BETWEEN price_bands.min_price AND price_bands.max_price\nORDER BY products.price;',
      resultTable: { headers: ['name', 'price', 'band'], rows: [['消しゴム', '80', '99円まで'], ['ペン', '100', '100円台'], ['定規', '150', '100円台'], ['ノート', '200', '200円以上'], ['はさみ', '480', '200円以上']] },
      links: [{ label: 'INNER JOINの使い方', href: '/sql/inner-join/' }],
    },
    {
      id: 'text',
      heading: '文字列にも使えるが、終わりの文字で始まる語が漏れる',
      body: "BETWEENは、大小を比べられる型なら文字列にも使えます。ただし'a' AND 'c'は「aからcで始まる語」ではありません。catはcより後ろに並ぶので、範囲の外になります。先頭の文字で絞りたいときは、LIKE 'c%'のように書くほうが確実です。また、文字の並び順はデータベースの設定で変わります。",
      code: "SELECT word, word BETWEEN 'a' AND 'c' AS in_range\nFROM (VALUES ('apple'), ('book'), ('c'), ('cat')) AS words(word)\nORDER BY word;",
      resultTable: { headers: ['word', 'in_range'], rows: [['apple', 'true'], ['book', 'true'], ['c', 'true'], ['cat', 'false']] },
      links: [{ label: 'LIKEで、先頭の文字が一致する行を探す', href: '/sql/like/' }],
    },
  ],
  mistakes: [
    {
      title: '大きい値を先に書く',
      body: 'BETWEEN 200 AND 100は「200以上、かつ100以下」という意味になり、当てはまる値がありません。エラーにはならず、結果が0件になります。小さい値を先に書いてください。',
      code: 'SELECT name, price\nFROM products\nWHERE price BETWEEN 200 AND 100;',
    },
    {
      title: '範囲の両端をカンマで区切る',
      body: '両端の間に書くのはANDです。IN (100, 200)と混同して、カンマで区切ると構文エラーになります。INは100か200に一致する行だけを返し、間の150は含みません。',
      code: 'SELECT name, price\nFROM products\nWHERE price BETWEEN 100, 200;',
      error: 'syntax error at or near ","',
    },
  ],
  notes: [
    {
      title: '両端の大小が決まっていないときは、BETWEEN SYMMETRIC',
      body: 'PostgreSQLでは、BETWEENの後ろにSYMMETRICを付けると、2つの値を小さい順に並べ替えてから比べます。画面で入力された2つの値をそのまま渡すときのように、どちらが大きいか分からない場合に使えます。下の例は、100と200を逆に書いても、同じ3件を返します。',
      code: 'SELECT name, price\nFROM products\nWHERE price BETWEEN SYMMETRIC 200 AND 100;',
    },
  ],
  faqs: [
    {
      question: 'BETWEENは「以上・以下」と「より大きい・未満」のどちらですか？',
      answer: '以上・以下です。両端の値も範囲に含みます。端を含めたくないときは、>や<を使って書きます。',
    },
    {
      question: 'BETWEENと、>=・<=では、どちらが速いですか？',
      answer: 'PostgreSQLでは違いを気にする必要はありません。このページの表で実行計画を調べると、price BETWEEN 100 AND 200の条件は(price >= 100) AND (price <= 200)と表示され、同じ処理になっていました。',
      links: [{ label: 'EXPLAINで実行計画を見る方法', href: '/sql/explain/' }],
    },
    {
      question: 'BETWEENとINは、どう使い分けますか？',
      answer: '始まりと終わりで決まる連続した範囲ならBETWEEN、決まった値のどれかに一致すればよいならINを使います。price IN (100, 200)は100円か200円の商品だけを返し、150円の商品は返しません。',
    },
    {
      question: '範囲を2つ指定できますか？',
      answer: 'できます。price BETWEEN 0 AND 99 OR price BETWEEN 200 AND 299のように、BETWEENの条件をORでつなぎます。ほかの条件とANDで組み合わせるときは、ORの部分全体を括弧で囲みます。',
    },
    {
      question: 'ROWS BETWEENも、同じBETWEENですか？',
      answer: '別の機能です。ROWS BETWEENはウィンドウ関数の中で、何行前から何行後までを集計するかを決める書き方です。WHEREで行を絞り込むBETWEENとは役割が違います。',
      links: [{ label: 'ROWS BETWEENで移動平均を計算する', href: '/sql/window-frame/' }],
    },
  ],
  references: [
    { label: 'PostgreSQL公式：比較関数と演算子', url: 'https://www.postgresql.org/docs/current/functions-comparison.html', description: 'BETWEENが両端を含むこと、NOT BETWEENとBETWEEN SYMMETRICの意味' },
    { label: 'PostgreSQL公式：日付/時刻データ型', url: 'https://www.postgresql.org/docs/current/datatype-datetime.html', description: 'DATE型とTIMESTAMP型の違い、日付と時刻の書き方' },
    { label: 'PostgreSQL公式：照合順序のサポート', url: 'https://www.postgresql.org/docs/current/collation.html', description: '文字列の並び順が設定で変わること' },
  ],
  related: ['where', 'date-filter', 'like', 'case', 'null', 'inner-join', 'window-frame'],
  practiceCategory: 'where',
  practiceQuestionId: 'where-03',
};
