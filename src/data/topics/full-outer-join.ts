import type { SqlTopic } from '../sqlTopics';

export const fixture = {
  setup: `CREATE TABLE april_members (id integer PRIMARY KEY, name text NOT NULL);
CREATE TABLE may_members (id integer PRIMARY KEY, name text NOT NULL);
CREATE TABLE june_members (id integer PRIMARY KEY, name text NOT NULL);
INSERT INTO april_members VALUES (1,'青木'),(2,'北野'),(3,'中央'),(4,'大和');
INSERT INTO may_members VALUES (2,'北野'),(3,'中央'),(5,'村上'),(6,'白石');
INSERT INTO june_members VALUES (1,'青木'),(3,'中央'),(5,'村上'),(7,'林');`,
  sources: ['SELECT * FROM april_members ORDER BY id', 'SELECT * FROM may_members ORDER BY id'],
};

export const topic: SqlTopic = {
  slug: 'full-outer-join',
  label: 'FULL OUTER JOIN',
  title: 'SQLのFULL OUTER JOINとは？両方の未一致を残す方法と差分の見つけ方',
  description: 'SQLのFULL OUTER JOIN（完全外部結合）をPostgreSQLの元の表・SQL・結果表で解説。LEFT JOIN・RIGHT JOINとの違い、COALESCEでキーをまとめる方法、IS NULLで片方にしかない行を抜く差分検出を学べます。',
  lead: 'FULL OUTER JOIN（完全外部結合）は、左右どちらの表にしかない行も残す結合です。一致した行は1行にまとまり、一致しない行はもう一方の列がNULLになります。4月と5月の会員名簿を突き合わせ、継続・退会・新規を見分けながら、LEFT JOIN・RIGHT JOINとの違いを確認しましょう。',
  sampleIntro: 'april_membersは4月の会員、may_membersは5月の会員で、1行が会員1人、idは会員番号です。青木（1）と大和（4）は4月だけ、村上（5）と白石（6）は5月だけにいます。北野（2）と中央（3）は両方にいます。ORDER BYのない結果の行順は一例で、保証されません。',
  sampleTables: [
    { caption: 'april_members：4月の会員4人', headers: ['id', 'name'], rows: [['1', '青木'], ['2', '北野'], ['3', '中央'], ['4', '大和']] },
    { caption: 'may_members：5月の会員4人', headers: ['id', 'name'], rows: [['2', '北野'], ['3', '中央'], ['5', '村上'], ['6', '白石']] },
  ],
  syntaxGuide: {
    heading: 'FULL OUTER JOINの書き方',
    form: 'SELECT 列1, 列2, ...\nFROM 左の表\nFULL OUTER JOIN 右の表\n  ON 左の表.列 = 右の表.列;',
    body: 'FROMに左の表、FULL OUTER JOINに右の表を書き、ONで、同じものを表す列どうしを=で比べます。左右を入れ替えても、残る行は変わりません。OUTERは省略できるので、FULL JOINと書いても同じです。4月と5月の会員番号を並べるSQLは、次のとおりです。',
  },
  syntax: 'SELECT a.id AS april_id, m.id AS may_id\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m\n  ON a.id = m.id;',
  sections: [
    {
      heading: 'FULL OUTER JOINで両方の表の全行を並べる',
      body: 'FULL OUTER JOINは、ONで一致する行を1行にまとめたうえで、一致しない行を左右どちらも残します。北野と中央は両方に入り、青木と大和は5月側がNULL、村上と白石は4月側がNULLになります。4月と5月の会員を合わせた6人が1行ずつ並びます。',
      code: 'SELECT a.id AS april_id, a.name AS april_name, m.id AS may_id, m.name AS may_name\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m\n  ON a.id = m.id\nORDER BY COALESCE(a.id, m.id);',
      resultTable: {
        headers: ['april_id', 'april_name', 'may_id', 'may_name'],
        rows: [['1', '青木', 'NULL', 'NULL'], ['2', '北野', '2', '北野'], ['3', '中央', '3', '中央'], ['4', '大和', 'NULL', 'NULL'], ['NULL', 'NULL', '5', '村上'], ['NULL', 'NULL', '6', '白石']],
      },
    },
    {
      heading: 'COALESCEで左右のキーを1列にまとめる',
      body: 'FULL OUTER JOINの結果では、会員番号が4月側と5月側の2列に分かれ、どちらかがNULLの行があります。COALESCE(a.id, m.id)は、左の値があれば左、なければ右を返すので、全員の会員番号を1列にまとめられます。名前も同じように書くと、6人の一覧になります。',
      code: 'SELECT COALESCE(a.id, m.id) AS id, COALESCE(a.name, m.name) AS name\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m\n  ON a.id = m.id\nORDER BY id;',
      resultTable: { headers: ['id', 'name'], rows: [['1', '青木'], ['2', '北野'], ['3', '中央'], ['4', '大和'], ['5', '村上'], ['6', '白石']] },
    },
    {
      heading: '片方にしかない行をIS NULLで抜き出す',
      body: '結合後に5月側のidがNULLの行だけを残すと、4月にいて5月にいない会員が分かります。青木と大和の2人です。判定には、結合キーのように必ず値が入る列を使います。5月側の列がNULLなのは、結合で一致する行が見つからなかったためです。逆にa.id IS NULLなら、5月だけの会員です。',
      code: 'SELECT a.id, a.name\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m\n  ON a.id = m.id\nWHERE m.id IS NULL\nORDER BY a.id;',
      resultTable: { headers: ['id', 'name'], rows: [['1', '青木'], ['4', '大和']] },
    },
    {
      heading: 'どちらか一方にしかない行を1回で取り出す',
      id: 'one-side-only',
      body: '4月だけと5月だけを一度に調べるには、WHEREでa.id IS NULL OR m.id IS NULLと書きます。両方にいる北野と中央は除かれ、青木、大和、村上、白石の4人が残ります。CASEで、どちらにいたかの区分を付けると、結果が読みやすくなります。FULL OUTER JOINだけで、2つの表の差分を両方向で検出できます。',
      code: 'SELECT COALESCE(a.id, m.id) AS id,\n       COALESCE(a.name, m.name) AS name,\n       CASE WHEN m.id IS NULL THEN \'4月のみ\' ELSE \'5月のみ\' END AS status\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m\n  ON a.id = m.id\nWHERE a.id IS NULL OR m.id IS NULL\nORDER BY id;',
      resultTable: { headers: ['id', 'name', 'status'], rows: [['1', '青木', '4月のみ'], ['4', '大和', '4月のみ'], ['5', '村上', '5月のみ'], ['6', '白石', '5月のみ']] },
    },
    {
      heading: 'LEFT JOIN・RIGHT JOINとの行数の違い',
      body: 'LEFT JOINは左の表の全行、RIGHT JOINは右の表の全行を残し、FULL OUTER JOINは両方を残します。この例では、LEFT JOINが4月の4人で4行、RIGHT JOINが5月の4人で4行、FULL OUTER JOINが6行です。LEFT JOINだと5月だけの村上と白石が、RIGHT JOINだと4月だけの青木と大和が見えません。片側だけ見ると、反対側の差分を見落とします。',
      code: 'SELECT\n  (SELECT COUNT(*) FROM april_members AS a LEFT JOIN may_members AS m ON a.id = m.id) AS left_rows,\n  (SELECT COUNT(*) FROM april_members AS a RIGHT JOIN may_members AS m ON a.id = m.id) AS right_rows,\n  (SELECT COUNT(*) FROM april_members AS a FULL OUTER JOIN may_members AS m ON a.id = m.id) AS full_rows;',
      resultTable: { headers: ['left_rows', 'right_rows', 'full_rows'], rows: [['4', '4', '6']] },
      links: [{ label: 'LEFT JOINの使い方（ONとWHEREの違いも）', href: '/sql/left-join/' }],
    },
    {
      heading: 'FULL OUTER JOINの使い道：予定と実績を突き合わせる',
      id: 'use-cases',
      body: 'どちらの表にも、相手のいない行があるかもしれないときに使います。よくあるのは下の3つの場面です。例のSQLでは、仕入れの予定（plans）と、実際に届いた数（arrivals）を品物ごとに比べます。WITHの部分は、例のための小さな表を2つ用意しているだけです。砂糖は予定したのに届かず、牛乳は予定に無いのに届きました。LEFT JOINでは、この牛乳の行が出ません。差の計算では、NULLをCOALESCEで0に置き換えます。NULLのまま引き算すると、差もNULLになるためです。',
      table: {
        headers: ['場面', '左の表と右の表', '片方にしかない行から分かること'],
        rows: [['名簿を比べる', '4月の会員と5月の会員', '退会した人と、新しく入った人'], ['予定と実績を比べる', '仕入れの予定と届いた数', '届いていない品と、予定に無い品'], ['データの移し替えを確かめる', '古い表と新しい表', '移し忘れた行と、余分な行']],
      },
      code: 'WITH plans (item, planned) AS (\n  VALUES (\'コーヒー豆\', 20), (\'紙コップ\', 50), (\'砂糖\', 10)\n),\narrivals (item, arrived) AS (\n  VALUES (\'コーヒー豆\', 20), (\'紙コップ\', 30), (\'牛乳\', 15)\n)\nSELECT COALESCE(p.item, r.item) AS item,\n       p.planned,\n       r.arrived,\n       COALESCE(r.arrived, 0) - COALESCE(p.planned, 0) AS diff\nFROM plans AS p\nFULL OUTER JOIN arrivals AS r\n  ON p.item = r.item\nORDER BY diff;',
      resultTable: { headers: ['item', 'planned', 'arrived', 'diff'], rows: [['紙コップ', '50', '30', '-20'], ['砂糖', '10', 'NULL', '-10'], ['コーヒー豆', '20', '20', '0'], ['牛乳', 'NULL', '15', '15']] },
      links: [{ label: 'NULLを0に置き換えるCOALESCEの使い方', href: '/sql/coalesce/' }],
    },
    {
      heading: 'USINGで書くと、キーの列が1つにまとまる',
      id: 'using',
      body: '左右で同じ名前の列を比べるなら、ONの代わりにUSING (id)と書けます。結果のidは1列にまとまり、FULL OUTER JOINでは、左右のうちNULLではない方の値が入ります。COALESCE(a.id, m.id)と同じ値なので、SELECTにもORDER BYにもidとだけ書けば足ります。どちらの表にいたかを調べたいときは、USINGで結んだ後でも、a.idやm.idと書けば左右それぞれの値を見られます。一方、ONで結んだときにidとだけ書くと、どちらの表の列か決まらず、エラーになります。',
      code: 'SELECT id, a.name AS april_name, m.name AS may_name\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m\n  USING (id)\nORDER BY id;',
      resultTable: { headers: ['id', 'april_name', 'may_name'], rows: [['1', '青木', 'NULL'], ['2', '北野', '北野'], ['3', '中央', '中央'], ['4', '大和', 'NULL'], ['5', 'NULL', '村上'], ['6', 'NULL', '白石']] },
      failing: { code: 'SELECT id\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m\n  ON a.id = m.id;', error: 'column reference "id" is ambiguous' },
    },
    {
      heading: 'MySQLなどで使えないときは、LEFT JOINとUNION ALLで同じ結果を作る',
      id: 'left-join-union',
      body: 'MySQLにはFULL OUTER JOINがありません。その場合は、LEFT JOINを2つ、UNION ALLでつなぎます。前半は、4月の全員に5月の会員を結びます。後半は左右を入れ替えて、5月の全員に4月の会員を結び、WHEREで4月にいない人だけを残します。両方にいる人は前半だけに出るので、重なりません。結果は、最初の例と同じ6行です。なお、NULLの並ぶ位置はデータベースで違い、MySQLの昇順ではNULLが先に来ます。',
      code: 'SELECT a.id AS april_id, a.name AS april_name,\n       m.id AS may_id, m.name AS may_name\nFROM april_members AS a\nLEFT JOIN may_members AS m\n  ON a.id = m.id\nUNION ALL\nSELECT a.id, a.name, m.id, m.name\nFROM may_members AS m\nLEFT JOIN april_members AS a\n  ON a.id = m.id\nWHERE a.id IS NULL\nORDER BY april_id, may_id;',
      resultTable: {
        headers: ['april_id', 'april_name', 'may_id', 'may_name'],
        rows: [['1', '青木', 'NULL', 'NULL'], ['2', '北野', '2', '北野'], ['3', '中央', '3', '中央'], ['4', '大和', 'NULL', 'NULL'], ['NULL', 'NULL', '5', '村上'], ['NULL', 'NULL', '6', '白石']],
      },
    },
    {
      heading: 'UNION ALLではなくUNIONでつなぐと、行が減ることがある',
      id: 'union-removes-rows',
      body: 'LEFT JOINとRIGHT JOINの結果を、WHEREを付けずにUNIONでつなぐ書き方もあります。両方にいる人は2回出ますが、UNIONが同じ内容の行を1行にまとめるので、会員番号を出していれば6行になります。ただし、まとめられるのは同じ人の行だけではありません。下のように、4月と5月のどちらにいたかだけを出すと、別の人どうしでも行の内容が同じになり、6人分あるはずの結果が3行に減ります。前の節の、WHEREで絞ってからUNION ALLでつなぐ書き方なら、6行のままです。',
      code: 'SELECT a.id IS NOT NULL AS in_april,\n       m.id IS NOT NULL AS in_may\nFROM april_members AS a\nLEFT JOIN may_members AS m\n  ON a.id = m.id\nUNION\nSELECT a.id IS NOT NULL, m.id IS NOT NULL\nFROM april_members AS a\nRIGHT JOIN may_members AS m\n  ON a.id = m.id\nORDER BY in_april DESC, in_may DESC;',
      resultTable: { headers: ['in_april', 'in_may'], rows: [['true', 'true'], ['true', 'false'], ['false', 'true']] },
      links: [{ label: 'UNIONとUNION ALLの違い（重複した行の扱い）', href: '/sql/union/' }],
    },
    {
      heading: 'UNIONとの違い：縦につなぐか、横に並べるか',
      id: 'union',
      body: 'UNIONとUNION ALLは、2つの結果の行を縦につなぎます。下の結果では、両方の月にいる北野と中央が2行ずつ出ます。FULL OUTER JOINは、同じ人の4月と5月を1行の左右に並べるので、6行です。全員の名前の一覧だけが要るなら、month列を外してUNIONでつなぐと、重複が除かれて6人になります。左右の値を見比べるときや、片方にしかいない人を探すときは、FULL OUTER JOINが向いています。',
      code: 'SELECT id, name, \'4月\' AS month\nFROM april_members\nUNION ALL\nSELECT id, name, \'5月\'\nFROM may_members\nORDER BY id, month;',
      resultTable: { headers: ['id', 'name', 'month'], rows: [['1', '青木', '4月'], ['2', '北野', '4月'], ['2', '北野', '5月'], ['3', '中央', '4月'], ['3', '中央', '5月'], ['4', '大和', '4月'], ['5', '村上', '5月'], ['6', '白石', '5月']] },
    },
    {
      heading: 'CROSS JOIN・INNER JOINとの違い',
      id: 'cross-join',
      body: 'どの結合も2つの表を横につなぎますが、残る行が違います。CROSS JOINは、ONを書かずに、4人と4人の組み合わせを全部作るので16行です。会員番号が違う人どうしの組も入ります。FULL OUTER JOINは、会員番号が一致した2組に、相手のいない4人を足した6行です。INNER JOINは、一致した2組だけを残します。',
      table: {
        headers: ['結合', '残る行', 'この例の行数'],
        rows: [['INNER JOIN', '一致した組だけ', '2'], ['LEFT JOIN', '一致した組と、左の表だけの行', '4'], ['RIGHT JOIN', '一致した組と、右の表だけの行', '4'], ['FULL OUTER JOIN', '一致した組と、左右それぞれだけの行', '6'], ['CROSS JOIN', '条件なしの、すべての組み合わせ', '16']],
      },
      code: 'SELECT\n  (SELECT COUNT(*)\n   FROM april_members AS a\n   INNER JOIN may_members AS m ON a.id = m.id) AS inner_rows,\n  (SELECT COUNT(*)\n   FROM april_members AS a\n   FULL OUTER JOIN may_members AS m ON a.id = m.id) AS full_rows,\n  (SELECT COUNT(*)\n   FROM april_members\n   CROSS JOIN may_members) AS cross_rows;',
      resultTable: { headers: ['inner_rows', 'full_rows', 'cross_rows'], rows: [['2', '6', '16']] },
      links: [{ label: 'すべての組み合わせを作るCROSS JOINの使い方', href: '/sql/cross-join/' }, { label: '一致した行だけを残すINNER JOINの使い方', href: '/sql/inner-join/' }],
    },
    {
      heading: '3つ以上の表を、FULL OUTER JOINでつなぐ',
      id: 'three-tables',
      body: '6月の会員（june_members、下の表）も足して、3か月分を並べます。3つ目の表は、FULL OUTER JOINとONをもう1組続けて書きます。大事なのはONの左側です。4月と5月をつないだ時点で、会員番号は2列に分かれ、片方がNULLの行があります。そこで、COALESCE(a.id, m.id)でまとめた番号と、6月の番号を比べます。これで、4月にいなかった村上も、5月と6月が同じ行に並びます。',
      table: { caption: 'june_members：6月の会員4人', headers: ['id', 'name'], rows: [['1', '青木'], ['3', '中央'], ['5', '村上'], ['7', '林']] },
      code: 'SELECT COALESCE(a.id, m.id, j.id) AS id,\n       a.name AS april, m.name AS may, j.name AS june\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m\n  ON a.id = m.id\nFULL OUTER JOIN june_members AS j\n  ON COALESCE(a.id, m.id) = j.id\nORDER BY id;',
      resultTable: { headers: ['id', 'april', 'may', 'june'], rows: [['1', '青木', 'NULL', '青木'], ['2', '北野', '北野', 'NULL'], ['3', '中央', '中央', '中央'], ['4', '大和', 'NULL', 'NULL'], ['5', 'NULL', '村上', '村上'], ['6', 'NULL', '白石', 'NULL'], ['7', 'NULL', 'NULL', '林']] },
    },
    {
      heading: '3つ目の表を片方のキーだけで結ぶと、同じ人が2行に分かれる',
      body: '前の節のONを、a.id = j.idに変えた結果です。7人のはずが8行になり、会員番号5の村上が、5月の行と6月の行に分かれています。村上は4月にいないのでa.idがNULLになり、6月の5と一致しないためです。m.id = j.idに変えても、今度は5月にいない青木が2行に分かれます。エラーにはならないので、結果の行数を人数と比べて確かめてください。',
      code: 'SELECT COALESCE(a.id, m.id, j.id) AS id,\n       a.name AS april, m.name AS may, j.name AS june\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m\n  ON a.id = m.id\nFULL OUTER JOIN june_members AS j\n  ON a.id = j.id\nORDER BY id, may;',
      resultTable: { headers: ['id', 'april', 'may', 'june'], rows: [['1', '青木', 'NULL', '青木'], ['2', '北野', '北野', 'NULL'], ['3', '中央', '中央', '中央'], ['4', '大和', 'NULL', 'NULL'], ['5', 'NULL', '村上', 'NULL'], ['5', 'NULL', 'NULL', '村上'], ['6', 'NULL', '白石', 'NULL'], ['7', 'NULL', 'NULL', '林']] },
    },
  ],
  mistakes: [
    {
      title: '片方の表の列でWHERE条件を書くと、未一致の行が消える',
      body: 'FULL OUTER JOINの後に、WHERE m.id >= 2のように片方の表の列で絞ると、NULLの行は条件を通りません。4月だけの青木と大和が消え、残るのは5月側に会員番号がある4人だけです。実質的にRIGHT JOINのような結果になり、差分を見失います。未一致を残したいときは、IS NULLも許す条件にするか、絞り込みを結合前に行います。',
      code: 'SELECT a.name AS april_name, m.name AS may_name\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m\n  ON a.id = m.id\nWHERE m.id >= 2;',
    },
    {
      title: 'ONにORや不等号だけを書くと、エラーになる',
      body: 'PostgreSQLのFULL OUTER JOINは、左右の列を=で比べる条件で結びます。ORでつないだ条件や、不等号だけの条件は実行できません。下は、会員番号か名前のどちらかが同じ人を、ORで結ぼうとした例です。=の条件にANDで別の条件を足すのは、問題ありません。ORや不等号で結びたいときは、LEFT JOINを2つUNION ALLでつなぐ書き方にすれば、同じ形の結果を作れます。',
      code: 'SELECT a.id AS april_id, m.id AS may_id\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m\n  ON a.id = m.id OR a.name = m.name;',
      error: 'FULL JOIN is only supported with merge-joinable or hash-joinable join conditions',
    },
  ],
  notes: [
    {
      title: 'ON条件のNULLは一致しない',
      body: 'ONのa.id = m.idは、どちらかがNULLのとき真になりません。そのためキー列にNULLがある行は、必ず相手のない行として左右に別々に残ります。NULLどうしを同じと見なして結合したい場合は、COALESCEなどで同じ値に置き換えて比べます（本当にその値の行と混ざらないことが前提です）。なお、FULL OUTER JOINのONにIS NOT DISTINCT FROMは使えません。PostgreSQLが「FULL JOIN is only supported with merge-joinable or hash-joinable join conditions」というエラーにするためです。',
    },
    {
      title: 'FULL OUTER JOINのOUTERは省略できる',
      body: 'PostgreSQLの公式ドキュメントでは、{ LEFT | RIGHT | FULL } [OUTER] JOINとされ、OUTERは省略できます。FULL JOINとFULL OUTER JOINは同じです。このページでは、意図が分かりやすいFULL OUTER JOINと書いています。',
      code: 'SELECT COUNT(*)\nFROM april_members AS a\nFULL JOIN may_members AS m\n  ON a.id = m.id;',
    },
    {
      title: 'USINGなら、3つ目の表もそのままつなげる',
      body: 'USINGで結ぶと、まとまったidが次の結合の左側に使われます。そのため、3つ以上の表でも、COALESCEを書かずにUSING (id)を続けるだけで、同じ人が1行に並びます。下のSQLの結果は、ONとCOALESCEで書いた3か月分の一覧と同じ7行です。',
      code: 'SELECT id, a.name AS april, m.name AS may, j.name AS june\nFROM april_members AS a\nFULL OUTER JOIN may_members AS m USING (id)\nFULL OUTER JOIN june_members AS j USING (id)\nORDER BY id;',
    },
  ],
  faqs: [
    {
      question: 'FULL OUTER JOINはどんなときに使いますか？',
      answer: '2つの表を突き合わせて、どちらかにしかない行も含めて一覧したいときに使います。月ごとの名簿、旧システムと新システムのデータ、予算と実績の比較などです。',
    },
    {
      question: 'LEFT JOINとRIGHT JOINのどちらかで足りますか？',
      answer: '片方の向きの差分だけなら足ります。4月にいて5月にいない会員だけならLEFT JOINとIS NULLで足ります。ただし両方向を一度に調べるなら、FULL OUTER JOINの方が簡単です。',
    },
    {
      question: '結合キーを1列にまとめるにはどうしますか？',
      answer: 'COALESCE(a.id, m.id)のように、左右の列を並べて、NULLでない方を使います。一致した行は両方の値が同じなので、どちらを取っても同じ値になります。',
    },
    {
      question: 'FULL OUTER JOINの結果の行数はどう決まりますか？',
      answer: '一致した行の組と、左だけの行、右だけの行の合計です。この例では、一致が2組（北野・中央）、4月だけが2人、5月だけが2人で6行です。1対多の関係で1つの行が複数に一致するときは、その分だけ行が増えます。',
    },
    {
      question: 'MySQLでFULL OUTER JOINは使えますか？',
      answer: '使えません。MySQL 8.4の公式の構文にあるのは、INNER JOIN、CROSS JOIN、LEFT JOIN、RIGHT JOINなどで、FULL OUTER JOINはありません。このページの「MySQLなどで使えないときは」の節のように、LEFT JOINを2つUNION ALLでつなぐと、同じ結果を作れます。PostgreSQLのほか、Oracle DatabaseとSQL Serverでは使えます。SQLiteでは、2022年6月に公開された3.39.0から使えます。',
    },
  ],
  references: [
    {
      label: 'PostgreSQL公式：結合テーブル（FULL OUTER JOIN）',
      url: 'https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-JOIN',
      description: 'FULL OUTER JOINの定義、OUTERの省略、ON条件',
    },
    {
      label: 'PostgreSQL公式：SELECT（FROM句）',
      url: 'https://www.postgresql.org/docs/current/sql-select.html#SQL-FROM',
      description: 'JOINの種類とON・USINGの指定',
    },
    {
      label: 'PostgreSQL公式：問い合わせの結合（UNION）',
      url: 'https://www.postgresql.org/docs/current/queries-union.html',
      description: 'UNIONが重複した行を除き、UNION ALLが残すこと',
    },
    {
      label: 'MySQL公式：JOIN Clause（英語）',
      url: 'https://dev.mysql.com/doc/refman/8.4/en/join.html',
      description: 'MySQL 8.4で使える結合の種類',
    },
    {
      label: 'MySQL公式：Working with NULL Values（英語）',
      url: 'https://dev.mysql.com/doc/refman/8.4/en/working-with-null.html',
      description: '昇順ではNULLが先に並ぶこと',
    },
    {
      label: 'Oracle公式：SELECT（英語）',
      url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/SELECT.html',
      description: 'FULL [OUTER] JOINの構文',
    },
    {
      label: 'SQL Server公式：FROM句とJOIN（英語）',
      url: 'https://learn.microsoft.com/en-us/sql/t-sql/queries/from-transact-sql',
      description: 'FULL [OUTER] JOINの構文',
    },
    {
      label: 'SQLite公式：Release 3.39.0（英語）',
      url: 'https://www.sqlite.org/releaselog/3_39_0.html',
      description: 'RIGHT JOINとFULL OUTER JOINに対応した版と公開日',
    },
  ],
  related: ['left-join', 'inner-join', 'cross-join', 'union', 'coalesce', 'null', 'intersect-except', 'is-distinct-from', 'case'],
  practiceCategory: 'full-outer-join',
};
