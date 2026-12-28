import type { SqlTopic } from '../sqlTopics';

export const fixture = {
  setup: `CREATE TABLE items (id integer PRIMARY KEY, name text NOT NULL, price integer NOT NULL, weight numeric(7,3) NOT NULL, change_rate numeric(4,1) NOT NULL);
INSERT INTO items VALUES
  (1, 'ノート', 198, 120.456, 2.5),
  (2, 'ペン', 125, 8.250, -2.5),
  (3, 'はさみ', 555, 64.995, 0.4),
  (4, '付箋', 84, 15.040, -0.6);`,
  sources: ['SELECT * FROM items ORDER BY id'],
};

export const topic: SqlTopic = {
  slug: 'round',
  label: 'ROUND・TRUNC（四捨五入・切り捨て）',
  title: 'SQLの四捨五入・切り捨て・切り上げ：ROUND・TRUNC・CEIL・FLOORの違い',
  description: 'SQLで小数点以下を四捨五入・切り捨て・切り上げする方法を、ROUND、TRUNC、CEIL、FLOORの実行結果で比較。桁数の指定、100円単位の丸め、消費税の計算、負の数の扱い、整数の割り算の注意をPostgreSQLで確かめられます。',
  lead: 'SQLで数値を丸めるときは、四捨五入ならROUND、切り捨てならTRUNC、切り上げならCEILを使います。FLOORも切り捨てに使えますが、負の数で結果が変わります。商品の表を使って、それぞれの結果と、桁数の指定のしかたを確かめます。',
  sampleIntro: 'itemsは商品の表で、1行が1つの商品です。priceは税抜きの値段（円）、weightは重さ（グラム）、change_rateは前の月と比べた売上の増減（％）です。change_rateは、売上が減った商品では負の数になります。weightとchange_rateは、小数を正確に扱えるnumeric型です。',
  sampleTables: [
    {
      caption: 'items：商品4件',
      headers: ['id（商品ID）', 'name（商品名）', 'price（税抜き・円）', 'weight（重さ・g）', 'change_rate（増減・％）'],
      rows: [
        ['1', 'ノート', '198', '120.456', '2.5'],
        ['2', 'ペン', '125', '8.250', '-2.5'],
        ['3', 'はさみ', '555', '64.995', '0.4'],
        ['4', '付箋', '84', '15.040', '-0.6'],
      ],
    },
  ],
  syntaxGuide: {
    heading: 'ROUND・TRUNC・CEIL・FLOORの基本構文',
    form: 'ROUND(数値, 桁数)  -- 四捨五入\nTRUNC(数値, 桁数)  -- 切り捨て\nCEIL(数値)         -- 切り上げ\nFLOOR(数値)        -- 小さいほうの整数へ',
    body: '括弧の中に、丸めたい数値や列を書きます。ROUNDとTRUNCは、2つ目に小数点以下を何桁残すかを指定でき、省略すると整数になります。CEILとFLOORに桁数は指定できません。重さを小数点以下1桁に四捨五入するSQLは、次のとおりです。',
  },
  syntax: 'SELECT name, ROUND(weight, 1) AS rounded\nFROM items;',
  sections: [
    {
      id: 'round',
      heading: 'ROUNDで、小数点以下を四捨五入する',
      body: 'ROUND(weight)のように桁数を省略すると、一番近い整数に四捨五入します。8.250は小数第1位が2なので8に、64.995は9なので65になります。numeric型では、ちょうど真ん中の.5は0から遠いほうへ丸めます。',
      code: 'SELECT name, weight, ROUND(weight) AS rounded\nFROM items\nORDER BY id;',
      resultTable: { headers: ['name', 'weight', 'rounded'], rows: [['ノート', '120.456', '120'], ['ペン', '8.250', '8'], ['はさみ', '64.995', '65'], ['付箋', '15.040', '15']] },
    },
    {
      id: 'digits',
      heading: '小数点以下の桁数を指定して四捨五入する',
      body: 'ROUND(weight, 1)は小数点以下1桁、ROUND(weight, 2)は2桁を残します。見るのは、残す桁の1つ右の数字です。2桁なら小数第3位を見るので、120.456は120.46に、64.995は繰り上がって65.00になります。',
      code: 'SELECT\n  name,\n  weight,\n  ROUND(weight, 1) AS one_digit,\n  ROUND(weight, 2) AS two_digits\nFROM items\nORDER BY id;',
      resultTable: { headers: ['name', 'weight', 'one_digit', 'two_digits'], rows: [['ノート', '120.456', '120.5', '120.46'], ['ペン', '8.250', '8.3', '8.25'], ['はさみ', '64.995', '65.0', '65.00'], ['付箋', '15.040', '15.0', '15.04']] },
    },
    {
      id: 'negative-digits',
      heading: '10円単位・100円単位に丸める（桁数に負の数）',
      body: '桁数を負の数にすると、小数点より左を丸めます。-1は10の単位、-2は100の単位です。ノートの198円は、どちらの単位でも200円になります。付箋の84円は、10円単位なら80円、100円単位なら100円です。',
      code: 'SELECT\n  name,\n  price,\n  ROUND(price, -1) AS by_10,\n  ROUND(price, -2) AS by_100\nFROM items\nORDER BY id;',
      resultTable: { headers: ['name', 'price', 'by_10', 'by_100'], rows: [['ノート', '198', '200', '200'], ['ペン', '125', '130', '100'], ['はさみ', '555', '560', '600'], ['付箋', '84', '80', '100']] },
    },
    {
      id: 'trunc',
      heading: 'TRUNCで、小数点以下を切り捨てる',
      body: 'TRUNCは、指定した桁より右を捨てます。桁数を省略すると整数部分だけが残ります。64.995は、ROUNDでは65になりましたが、TRUNCでは64です。TRUNC(weight, 1)のように桁数も指定できます。',
      code: 'SELECT\n  name,\n  weight,\n  TRUNC(weight) AS truncated,\n  TRUNC(weight, 1) AS one_digit\nFROM items\nORDER BY id;',
      resultTable: { headers: ['name', 'weight', 'truncated', 'one_digit'], rows: [['ノート', '120.456', '120', '120.4'], ['ペン', '8.250', '8', '8.2'], ['はさみ', '64.995', '64', '64.9'], ['付箋', '15.040', '15', '15.0']] },
    },
    {
      id: 'ceil',
      heading: 'CEILで、小数点以下を切り上げる',
      body: 'CEILは、元の数以上で一番小さい整数を返します。少しでも小数があれば1つ上の整数になるので、15.040も16です。必要な箱の数や、ページ数を求めるときに使います。CEILINGと書いても同じです。',
      code: 'SELECT name, weight, CEIL(weight) AS rounded_up\nFROM items\nORDER BY id;',
      resultTable: { headers: ['name', 'weight', 'rounded_up'], rows: [['ノート', '120.456', '121'], ['ペン', '8.250', '9'], ['はさみ', '64.995', '65'], ['付箋', '15.040', '16']] },
      links: [{ label: '件数からページ数を求め、1ページ分だけを取り出す', href: '/sql/limit-offset/' }],
    },
    {
      id: 'ceil-digits',
      heading: '小数第1位までの切り上げは、10倍してから割る',
      body: 'CEILには桁数を指定できません。小数点以下1桁を残して切り上げるには、10倍してCEILで整数にし、10で割って戻します。2桁を残すなら100倍と100です。割る数を10.0のような小数にしておくと、元が整数の列でも小数点以下が消えません。外側のROUNDは、表示する桁数をそろえるために付けています。',
      code: 'SELECT\n  name,\n  weight,\n  ROUND(CEIL(weight * 10) / 10.0, 1) AS rounded_up\nFROM items\nORDER BY id;',
      resultTable: { headers: ['name', 'weight', 'rounded_up'], rows: [['ノート', '120.456', '120.5'], ['ペン', '8.250', '8.3'], ['はさみ', '64.995', '65.0'], ['付箋', '15.040', '15.1']] },
    },
    {
      id: 'negative-numbers',
      heading: '負の数では、TRUNCとFLOORの結果が違う',
      body: '正の数では、TRUNCとFLOORは同じ結果です。負の数では違います。TRUNCは小数点以下を捨てて0に近づけるので、-2.5は-2です。FLOORは元の数以下で一番大きい整数を返すので、-2.5は-3になります。CEILの-2.5は、大きいほうの-2です。ROUNDは、2.5も-2.5も0から遠いほうへ丸め、3と-3にします。',
      code: 'SELECT\n  change_rate,\n  ROUND(change_rate) AS round,\n  TRUNC(change_rate) AS trunc,\n  CEIL(change_rate) AS ceil,\n  FLOOR(change_rate) AS floor\nFROM items\nORDER BY change_rate DESC;',
      resultTable: { headers: ['change_rate', 'round', 'trunc', 'ceil', 'floor'], rows: [['2.5', '3', '2', '3', '2'], ['0.4', '0', '0', '1', '0'], ['-0.6', '-1', '0', '0', '-1'], ['-2.5', '-3', '-2', '-2', '-3']] },
    },
    {
      id: 'tax',
      heading: '消費税を計算し、1円未満を切り捨てる',
      body: '税率10％の消費税は、price * 0.10で求めます。198円なら19.8円です。1円未満を切り捨てるならTRUNC、四捨五入ならROUNDで囲みます。ノートでは19円と20円、ペンでは12円と13円で、1円の差が出ます。どの方法で丸めるかは、会社や取引先との決まりに合わせてください。',
      code: 'SELECT\n  name,\n  price,\n  price * 0.10 AS tax,\n  TRUNC(price * 0.10) AS tax_down,\n  ROUND(price * 0.10) AS tax_round\nFROM items\nORDER BY id;',
      resultTable: { headers: ['name', 'price', 'tax', 'tax_down', 'tax_round'], rows: [['ノート', '198', '19.80', '19', '20'], ['ペン', '125', '12.50', '12', '13'], ['はさみ', '555', '55.50', '55', '56'], ['付箋', '84', '8.40', '8', '8']] },
    },
    {
      id: 'round-then-sum',
      heading: '丸めてから合計するか、合計してから丸めるか',
      body: '行ごとに切り捨ててから合計すると94円、合計してから切り捨てると96円になります。捨てた端数が行の数だけ積み重なるためです。明細の合計と請求額が1〜2円合わないときは、丸める順番を確かめてください。',
      code: 'SELECT\n  SUM(TRUNC(price * 0.10)) AS trunc_each,\n  TRUNC(SUM(price * 0.10)) AS trunc_total\nFROM items;',
      resultTable: { headers: ['trunc_each', 'trunc_total'], rows: [['94', '96']] },
    },
    {
      id: 'average',
      heading: '平均（AVG）の小数点以下の桁をそろえる',
      body: 'AVGの結果は、小数点以下が長くなることがあります。ROUNDで囲むと、読みやすい桁数にそろえられます。AVG(price)の外側にROUNDを書くのがポイントです。ROUNDの中に入れるのは、平均を計算した後の値です。',
      code: 'SELECT ROUND(AVG(price), 1) AS average_price\nFROM items;',
      resultTable: { headers: ['average_price'], rows: [['240.5']] },
      links: [{ label: 'グループごとの平均を出す（GROUP BY）', href: '/sql/group-by/' }],
    },
    {
      id: 'integer-division',
      heading: '整数どうしの割り算は、丸める前に小数が消える',
      body: 'priceは整数の列です。整数どうしを割ると、結果も整数になり、小数点以下が捨てられます。198 / 4は49.5ですが、49になります。そのあとでROUNDを使っても、消えた小数は戻りません。4.0のように割る数を小数にするか、price::numericのように型を変えてから割ります。',
      code: 'SELECT\n  name,\n  price / 4 AS integer_result,\n  ROUND(price / 4, 1) AS too_late,\n  ROUND(price / 4.0, 1) AS correct\nFROM items\nORDER BY id;',
      resultTable: { headers: ['name', 'integer_result', 'too_late', 'correct'], rows: [['ノート', '49', '49.0', '49.5'], ['ペン', '31', '31.0', '31.3'], ['はさみ', '138', '138.0', '138.8'], ['付箋', '21', '21.0', '21.0']] },
      links: [{ label: 'CASTと::で型を変える方法', href: '/sql/cast/' }],
    },
    {
      id: 'format',
      heading: '桁をそろえて、カンマ区切りで表示する（TO_CHAR）',
      body: '計算ではなく見た目を整えたいときは、TO_CHARで文字列にします。9は数字があれば表示する桁、0は数字がなくても0を表示する桁で、FMは余分な空白を取る指定です。TO_CHARも表示する桁に合わせて四捨五入します。結果は文字列なので、足し算や大小の比較をする前の値には使いません。',
      code: "SELECT\n  name,\n  TO_CHAR(price * 100, 'FM999,999') AS with_comma,\n  TO_CHAR(weight, 'FM990.00') AS two_digits\nFROM items\nORDER BY id;",
      resultTable: { headers: ['name', 'with_comma', 'two_digits'], rows: [['ノート', '19,800', '120.46'], ['ペン', '12,500', '8.25'], ['はさみ', '55,500', '65.00'], ['付箋', '8,400', '15.04']] },
    },
  ],
  mistakes: [
    {
      title: 'double precision型の値に、桁数を指定してROUNDを使う',
      body: '桁数を指定できるROUNDは、numeric型だけに用意されています。double precision（浮動小数点数）の値に使うと、関数が見つからないというエラーになります。ROUND(値::numeric, 1)のように、numericに変えてから丸めてください。',
      code: 'SELECT ROUND(weight::double precision, 1)\nFROM items;',
      error: 'function round(double precision, integer) does not exist',
    },
    {
      title: 'ほかのデータベースのTRUNCATEをそのまま使う',
      body: 'MySQLでは、切り捨てにTRUNCATE(数値, 桁数)を使います。PostgreSQLでは名前がTRUNCです。PostgreSQLのTRUNCATEは、表の行をすべて消す別の命令です。',
      code: 'SELECT TRUNCATE(weight, 1)\nFROM items;',
      error: 'function truncate(numeric, integer) does not exist',
    },
  ],
  notes: [
    {
      title: '.5の丸め方は、型によって変わることがある',
      body: 'numeric型のROUNDは、.5を0から遠いほうへ丸めます。double precision型では実行する環境によって決まり、近い偶数へ丸めるのが一般的です。下の例では、同じ2.5がnumericでは3、double precisionでは2になります。金額のように決まった丸め方が必要な値は、numeric型で扱ってください。',
      code: 'SELECT\n  ROUND(2.5::numeric) AS numeric_result,\n  ROUND(2.5::double precision) AS double_result;',
    },
    {
      title: '割り算の余りはMOD、符号を外すにはABS',
      body: 'MOD(price, 100)は100で割った余りで、price % 100と書いても同じです。ABS(change_rate)は、負の数の符号を外した大きさを返します。下の例は、100円未満の端数と、増減の大きさを並べています。',
      code: 'SELECT\n  name,\n  MOD(price, 100) AS under_100,\n  ABS(change_rate) AS size_of_change\nFROM items;',
    },
  ],
  faqs: [
    {
      question: 'ROUNDとTRUNCは何が違いますか？',
      answer: 'ROUNDは残す桁の1つ右の数字を見て四捨五入し、TRUNCは右側をそのまま捨てます。64.995を整数にすると、ROUNDは65、TRUNCは64です。',
    },
    {
      question: '小数点以下を切り捨てるのは、TRUNCとFLOORのどちらですか？',
      answer: '正の数だけなら、どちらでも同じ結果です。負の数も含む列で、小数点以下を取り除きたいならTRUNCを使います。FLOORは-2.5を-3にします。',
    },
    {
      question: 'CASTで整数に変えると、切り捨てになりますか？',
      answer: 'PostgreSQLでは切り捨てではなく、一番近い整数に丸められます。64.995::integerは65です。切り捨てたいときは、TRUNC(値)::integerと書きます。',
      links: [{ label: 'CASTの使い方', href: '/sql/cast/' }],
    },
    {
      question: 'ROUNDDOWNやROUNDUPは使えますか？',
      answer: '表計算ソフトにあるROUNDDOWNとROUNDUPは、PostgreSQLにはありません。切り捨てはTRUNCで、切り上げはCEILで書きます。ROUNDUPは負の数を0から遠いほうへ丸めますが、CEILは大きいほうへ丸めるので、負の数では結果が違います。',
    },
    {
      question: 'NULLをROUNDに渡すと、どうなりますか？',
      answer: '結果はNULLです。0として表示したいときは、ROUND(COALESCE(値, 0), 1)のように、先にCOALESCEで置き換えます。',
      links: [{ label: 'COALESCEでNULLを置き換える', href: '/sql/coalesce/' }],
    },
  ],
  references: [
    { label: 'PostgreSQL公式：算術関数と演算子', url: 'https://www.postgresql.org/docs/current/functions-math.html', description: 'ROUND、TRUNC、CEIL、FLOOR、MOD、ABSの仕様と、整数の割り算' },
    { label: 'PostgreSQL公式：数値データ型', url: 'https://www.postgresql.org/docs/current/datatype-numeric.html', description: 'numeric型と浮動小数点数の違い、.5の丸め方' },
    { label: 'PostgreSQL公式：データ型書式設定関数', url: 'https://www.postgresql.org/docs/current/functions-formatting.html', description: 'TO_CHARの書式（9、0、FM）' },
  ],
  related: ['cast', 'group-by', 'coalesce', 'nullif', 'count', 'string-functions'],
};
