import type { SqlTopic } from '../sqlTopics';

export const fixture = {
  setup: `CREATE TABLE answers (id integer PRIMARY KEY, name text NOT NULL, score integer, feedback text, wants_reply boolean);
INSERT INTO answers VALUES
  (1, '青木', 5, 'また使います', true),
  (2, '北野', 0, '', false),
  (3, '中央', NULL, NULL, NULL),
  (4, '千葉', 3, NULL, false),
  (5, '恵比寿', NULL, '使い方が難しい', true);`,
  sources: ['SELECT * FROM answers ORDER BY id'],
};

// NULL の振る舞いの全体図。置き換えや関数の詳しい使い方は、COALESCE、NULLIF、IS DISTINCT FROM、NOT IN の各ガイドに任せる。
export const topic: SqlTopic = {
  slug: 'null',
  label: 'NULL',
  title: 'SQLのNULLとは？IS NULLの判定・NULL以外の抽出・比較の注意点',
  description: 'SQLのNULLをPostgreSQLの元の表・SQL・結果表で解説。IS NULLとIS NOT NULLでの判定、= NULLや<>で行が落ちる理由、AND・ORの真理値表、計算・集計・並び順での扱い、空文字との違い、NOT NULL制約を演習付きで学べます。',
  lead: 'NULLは、値が無いことを表す印です。0や空文字とは違い、=では見つけられず、計算に混ざると結果までNULLになります。アンケートの回答5件を使って、NULLかどうかの判定、NULL以外の取り出し、比較や集計での扱いを、結果を見ながら順に確かめます。',
  sampleIntro: 'answersはアンケートの回答で、1行が1人分です。scoreは満足度（0〜5点）、feedbackは感想、wants_replyは返信を希望するかどうかで、NULLは「答えていない」ことを表します。北野さんは、0点を付け、感想の欄を空のまま送り、返信は要らないと答えました。中央さんは、名前のほかは何も答えていません。',
  sampleTables: [
    {
      caption: 'answers：回答5件',
      headers: ['id', 'name（名前）', 'score（満足度）', 'feedback（感想）', 'wants_reply（返信の希望）'],
      rows: [
        ['1', '青木', '5', 'また使います', 'true'],
        ['2', '北野', '0', '', 'false'],
        ['3', '中央', 'NULL', 'NULL', 'NULL'],
        ['4', '千葉', '3', 'NULL', 'false'],
        ['5', '恵比寿', 'NULL', '使い方が難しい', 'true'],
      ],
    },
  ],
  syntaxGuide: {
    heading: 'IS NULLとIS NOT NULLの書き方',
    form: 'SELECT 列1, 列2, ...\nFROM 表の名前\nWHERE 列 IS NULL;',
    body: 'NULLかどうかは、列の名前の後ろにIS NULLと書いて調べます。NULLではない行を取り出すときは、IS NOT NULLと書きます。=や<>では、エラーは出ませんが、NULLの行が見つかりません。たとえば、満足度に答えていない人を出すSQLは、次のとおりです。',
  },
  syntax: 'SELECT id, name, score\nFROM answers\nWHERE score IS NULL\nORDER BY id;',
  sections: [
    {
      heading: 'NULLは、0でも空文字でもfalseでもない',
      body: 'NULLは「値が無い」ことを表す印で、値そのものではありません。列ごとにIS NULLを付けて、NULLならtrue、そうでなければfalseと表示させます。北野さんの行はすべてfalseです。0点、空文字、falseは「そう答えた」という値なので、NULLではありません。中央さんは3つとも答えていないので、すべてtrueです。千葉さんは感想だけ、恵比寿さんは満足度だけが未回答だと分かります。',
      code: 'SELECT\n  id,\n  score IS NULL AS score_null,\n  feedback IS NULL AS feedback_null,\n  wants_reply IS NULL AS reply_null\nFROM answers\nORDER BY id;',
      resultTable: {
        headers: ['id', 'score_null', 'feedback_null', 'reply_null'],
        rows: [
          ['1', 'false', 'false', 'false'],
          ['2', 'false', 'false', 'false'],
          ['3', 'true', 'true', 'true'],
          ['4', 'false', 'true', 'false'],
          ['5', 'true', 'false', 'false'],
        ],
      },
      links: [{ label: '結合する相手の行が無いときに、結果にできるNULL（LEFT JOIN）', href: '/sql/left-join/' }],
    },
    {
      id: 'equals-null',
      heading: '= NULLと書いても、NULLの行は見つからない',
      body: '満足度が未回答の人を探すつもりで、WHERE score = NULLと書きました。エラーは出ませんが、結果は0行です。中央さんと恵比寿さんのscoreはNULLなのに、どちらも出てきません。NULLの行があるはずなのに検索できないときは、まずこの書き方を疑います。理由は次の節で確かめます。',
      code: 'SELECT id, name, score\nFROM answers\nWHERE score = NULL;',
      resultTable: { headers: ['id', 'name', 'score'], rows: [] },
    },
    {
      id: 'unknown',
      heading: 'NULLとの比較は、trueでもfalseでもなくNULLになる',
      body: 'NULLは値が無いので、5と等しいかどうかも決められません。そのため、NULLが入った比較の結果は、trueでもfalseでもなくNULLになります。「分からない（unknown）」という意味です。中央さんのscore = 5はNULLです。score = NULLは、scoreに値がある人も含めて、全員がNULLになります。WHEREは条件がtrueになった行だけを残すので、= NULLでは1行も残りません。IS NULLは、値があってもなくても、必ずtrueかfalseを返します。',
      code: 'SELECT\n  id,\n  score,\n  score = 5 AS equals_5,\n  score = NULL AS equals_null,\n  score IS NULL AS is_null\nFROM answers\nORDER BY id;',
      resultTable: {
        headers: ['id', 'score', 'equals_5', 'equals_null', 'is_null'],
        rows: [
          ['1', '5', 'true', 'NULL', 'false'],
          ['2', '0', 'false', 'NULL', 'false'],
          ['3', 'NULL', 'NULL', 'NULL', 'true'],
          ['4', '3', 'false', 'NULL', 'false'],
          ['5', 'NULL', 'NULL', 'NULL', 'true'],
        ],
      },
    },
    {
      id: 'is-null',
      heading: 'IS NULLで、NULLの行だけを取り出す',
      body: 'NULLかどうかの判定には、IS NULLを使います。満足度を答えていない中央さんと恵比寿さんの2行が残ります。0点の北野さんは、答えているので入りません。数値、文字列、日付、真偽値のどの型の列でも、書き方は同じです。',
      code: 'SELECT id, name, score\nFROM answers\nWHERE score IS NULL\nORDER BY id;',
      resultTable: { headers: ['id', 'name', 'score'], rows: [['3', '中央', 'NULL'], ['5', '恵比寿', 'NULL']] },
    },
    {
      id: 'is-not-null',
      heading: 'IS NOT NULLで、NULL以外の行を取り出す',
      body: 'NULL以外、つまり値が入っている行を取り出すときは、IS NOT NULLと書きます。満足度に答えた3人が残り、0点の北野さんも含まれます。NULLの行を除外したいときも、同じ書き方です。複数の列がどれもNULLでない行を探すなら、WHERE score IS NOT NULL AND feedback IS NOT NULLのように、列ごとに書いてANDでつなぎます。',
      code: 'SELECT id, name, score\nFROM answers\nWHERE score IS NOT NULL\nORDER BY id;',
      resultTable: { headers: ['id', 'name', 'score'], rows: [['1', '青木', '5'], ['2', '北野', '0'], ['4', '千葉', '3']] },
    },
    {
      id: 'not-equal',
      heading: '<>で「5点以外」を探すと、NULLの行も落ちる',
      body: '満足度が5点ではない人を探します。5点を付けたのは青木さんだけなので、残りの4人が出そうですが、結果は北野さんと千葉さんの2行です。中央さんと恵比寿さんは、score <> 5の結果がNULLになるため、WHEREで落ちます。NOT (score = 5)と書き換えても、同じ2行です。',
      code: 'SELECT id, name, score\nFROM answers\nWHERE score <> 5\nORDER BY id;',
      resultTable: { headers: ['id', 'name', 'score'], rows: [['2', '北野', '0'], ['4', '千葉', '3']] },
    },
    {
      heading: 'NULLの行も含めるなら、OR … IS NULLを足す',
      body: '未回答の人も「5点以外」に含めたいときは、OR score IS NULLを足します。結果は4行になりました。PostgreSQLでは、WHERE score IS DISTINCT FROM 5と書いても同じ結果です。IS DISTINCT FROMは、NULLも1つの値と見なして、異なるかどうかを調べる比較です。',
      code: 'SELECT id, name, score\nFROM answers\nWHERE score <> 5 OR score IS NULL\nORDER BY id;',
      resultTable: { headers: ['id', 'name', 'score'], rows: [['2', '北野', '0'], ['3', '中央', 'NULL'], ['4', '千葉', '3'], ['5', '恵比寿', 'NULL']] },
      links: [{ label: 'NULLを1つの値として比べる（IS DISTINCT FROM）', href: '/sql/is-distinct-from/' }],
    },
    {
      id: 'truth-table',
      heading: 'AND・OR・NOTとNULLの真理値表',
      body: '条件を組み合わせたときのNULLの働きを、true・false・NULLの全部の組み合わせで確かめます。VALUESで3つの値を並べた表を2つ作り、CROSS JOINで9通りにしました。ANDは、片方がfalseなら、もう片方が分からなくてもfalseです。ORは、片方がtrueなら、もう片方が分からなくてもtrueです。それ以外でNULLが混ざると、結果はNULLになります。NULLにNOTを付けても、NULLのままです。WHEREに残るのはtrueの行だけなので、falseになった行とNULLになった行は、どちらも落ちます。',
      code: 'SELECT\n  a,\n  b,\n  a AND b AS a_and_b,\n  a OR b AS a_or_b,\n  NOT a AS not_a\nFROM (VALUES (true), (false), (NULL)) AS x (a)\nCROSS JOIN (VALUES (true), (false), (NULL)) AS y (b)\nORDER BY a DESC NULLS LAST, b DESC NULLS LAST;',
      resultTable: {
        headers: ['a', 'b', 'a_and_b', 'a_or_b', 'not_a'],
        rows: [
          ['true', 'true', 'true', 'true', 'false'],
          ['true', 'false', 'false', 'true', 'false'],
          ['true', 'NULL', 'NULL', 'true', 'false'],
          ['false', 'true', 'false', 'true', 'true'],
          ['false', 'false', 'false', 'false', 'true'],
          ['false', 'NULL', 'false', 'NULL', 'true'],
          ['NULL', 'true', 'NULL', 'true', 'NULL'],
          ['NULL', 'false', 'false', 'NULL', 'NULL'],
          ['NULL', 'NULL', 'NULL', 'NULL', 'NULL'],
        ],
      },
      links: [{ label: 'すべての組み合わせを作るCROSS JOINの使い方', href: '/sql/cross-join/' }],
    },
    {
      id: 'calculation',
      heading: 'NULLを足したり、つないだりすると、結果もNULLになる',
      body: 'score + 1は、scoreがNULLの2人ではNULLになります。足す前の値が分からなければ、答えも分からないためです。引き算、掛け算、割り算でも同じです。文字列を||でつなぐときも、feedbackがNULLの中央さんと千葉さんは、名前まで含めて全体がNULLになります。concat関数はNULLを読み飛ばすので、名前と「：」が残ります。空文字の北野さんは、どちらの書き方でも同じ結果です。',
      code: "SELECT\n  id,\n  score + 1 AS plus_one,\n  name || '：' || feedback AS joined,\n  concat(name, '：', feedback) AS with_concat\nFROM answers\nORDER BY id;",
      resultTable: {
        headers: ['id', 'plus_one', 'joined', 'with_concat'],
        rows: [
          ['1', '6', '青木：また使います', '青木：また使います'],
          ['2', '1', '北野：', '北野：'],
          ['3', 'NULL', 'NULL', '中央：'],
          ['4', '4', 'NULL', '千葉：'],
          ['5', 'NULL', '恵比寿：使い方が難しい', '恵比寿：使い方が難しい'],
        ],
      },
      links: [{ label: '文字列をつなぐ、切り出す（||、CONCAT、SUBSTRING）', href: '/sql/string-functions/' }],
    },
    {
      id: 'coalesce',
      heading: 'COALESCEで、NULLを0や別の文字に置き換える',
      body: 'COALESCEは、カッコの中を左から順に見て、最初のNULLではない値を返します。scoreがNULLなら0、feedbackがNULLなら「（未回答）」と表示されます。北野さんの空文字はNULLではないので、置き換わりません。0に置き換えると、未回答の2人と、本当に0点を付けた北野さんの見分けが付かなくなる点に注意してください。変わるのは表示だけで、元の表の値はそのままです。',
      code: "SELECT\n  id,\n  name,\n  COALESCE(score, 0) AS score,\n  COALESCE(feedback, '（未回答）') AS feedback\nFROM answers\nORDER BY id;",
      resultTable: {
        headers: ['id', 'name', 'score', 'feedback'],
        rows: [
          ['1', '青木', '5', 'また使います'],
          ['2', '北野', '0', ''],
          ['3', '中央', '0', '（未回答）'],
          ['4', '千葉', '3', '（未回答）'],
          ['5', '恵比寿', '0', '使い方が難しい'],
        ],
      },
      links: [
        { label: 'COALESCEの使い方（複数の候補、平均への影響）', href: '/sql/coalesce/' },
        { label: 'NULLの場合だけ、別の処理や表示に分ける（CASE）', href: '/sql/case/' },
      ],
    },
    {
      id: 'null-or-empty',
      heading: 'NULLと空文字を、まとめて探す',
      body: "「感想を書いていない人」には、NULLの中央さんと千葉さんのほかに、空文字の北野さんも入れたいところです。NULLIF(feedback, '')は、feedbackが空文字のときだけNULLを返します。その結果をIS NULLで調べれば、NULLと空文字が一度に見つかります。WHERE feedback IS NULL OR feedback = ''と書いても、同じ3行です。",
      code: "SELECT id, name, feedback\nFROM answers\nWHERE NULLIF(feedback, '') IS NULL\nORDER BY id;",
      resultTable: { headers: ['id', 'name', 'feedback'], rows: [['2', '北野', ''], ['3', '中央', 'NULL'], ['4', '千葉', 'NULL']] },
      links: [{ label: '特定の値をNULLに変えるNULLIFの使い方', href: '/sql/nullif/' }],
    },
    {
      id: 'aggregate',
      heading: 'COUNT・SUM・AVGは、NULLを除いて計算する',
      body: 'COUNT(*)は行の数なので5、COUNT(score)はscoreがNULLではない行の数なので3です。差の2が、未回答の人数になります。SUMとAVGも、NULLを除いて計算します。合計は5＋0＋3の8点です。平均は、5人ではなく答えた3人で割るので、約2.67点です。',
      code: 'SELECT\n  COUNT(*) AS people,\n  COUNT(score) AS answered,\n  COUNT(*) - COUNT(score) AS unanswered,\n  SUM(score) AS total,\n  ROUND(AVG(score), 2) AS average\nFROM answers;',
      resultTable: { headers: ['people', 'answered', 'unanswered', 'total', 'average'], rows: [['5', '3', '2', '8', '2.67']] },
      links: [{ label: '条件に合う行だけを数える（FILTER）', href: '/postgresql/filter/' }],
    },
    {
      heading: 'NULLしか無い列を合計すると、0ではなくNULLになる',
      body: '未回答の人だけに絞ると、合計する値が1つもありません。このときSUMは、0ではなくNULLを返します。AVG、MAX、MINも同じです。件数を数えるCOUNTだけは0になります。合計を0と表示したいときは、SUMの外側をCOALESCEで囲みます。',
      code: 'SELECT\n  COUNT(score) AS answered,\n  SUM(score) AS total,\n  COALESCE(SUM(score), 0) AS total_or_zero\nFROM answers\nWHERE score IS NULL;',
      resultTable: { headers: ['answered', 'total', 'total_or_zero'], rows: [['0', 'NULL', '0']] },
    },
    {
      id: 'order-by',
      heading: 'ORDER BYでは、NULLは昇順の最後、降順の先頭に並ぶ',
      body: 'PostgreSQLは、並べ替えのとき、NULLをどの値よりも大きいものとして扱います。そのため、昇順（ASC）ではNULLが最後に、降順（DESC）では先頭に来ます。満足度の高い順に並べたいのに、未回答の人が先頭に来ては困ります。DESCの後ろにNULLS LASTを付けると、NULLが最後に回ります。先頭に置きたいときは、NULLS FIRSTと書きます。',
      code: 'SELECT id, name, score\nFROM answers\nORDER BY score DESC NULLS LAST, id;',
      resultTable: { headers: ['id', 'name', 'score'], rows: [['1', '青木', '5'], ['4', '千葉', '3'], ['2', '北野', '0'], ['3', '中央', 'NULL'], ['5', '恵比寿', 'NULL']] },
      links: [{ label: 'ORDER BYの使い方（複数の列、LIMIT）', href: '/sql/order-by/' }],
    },
    {
      id: 'group-by',
      heading: 'GROUP BYとDISTINCTでは、NULLどうしが1つにまとまる',
      body: '=で比べると「等しいか分からない」NULLどうしも、GROUP BYでは同じグループになります。満足度ごとに人数を数えると、未回答の2人は、scoreがNULLの1行にまとまりました。SELECT DISTINCT scoreでも、NULLは1行だけ残ります。未回答の行が要らないときは、GROUP BYの前にWHERE score IS NOT NULLを書いて除きます。',
      code: 'SELECT score, COUNT(*) AS people\nFROM answers\nGROUP BY score\nORDER BY score;',
      resultTable: { headers: ['score', 'people'], rows: [['0', '1'], ['3', '1'], ['5', '1'], ['NULL', '2']] },
      links: [{ label: 'DISTINCTの使い方（値の種類を数える、重複した行を消す）', href: '/sql/distinct/' }],
    },
    {
      id: 'not-in',
      heading: 'NOT INの候補にNULLを入れると、1行も返らない',
      body: '0点の人と未回答の人を除くつもりで、score NOT IN (0, NULL)と書きました。結果は0行で、5点の青木さんも3点の千葉さんも消えています。この条件は、score <> 0 AND score <> NULLと同じ意味です。score <> NULLは必ずNULLになるので、全体がtrueになる行はありません。この表では、WHERE score <> 0とだけ書けば、0点の人も未回答の人も除けます。NOT INの中に副問い合わせを書いたときも、その結果にNULLが1つでもあると、同じことが起こります。',
      code: 'SELECT id, name, score\nFROM answers\nWHERE score NOT IN (0, NULL);',
      resultTable: { headers: ['id', 'name', 'score'], rows: [] },
      links: [
        { label: 'NOT INの副問い合わせからNULLを除く', href: '/sql/not-in/' },
        { label: 'NOT EXISTS・NOT IN・LEFT JOIN … IS NULLの違い', href: '/sql/exists/#vs-not-in' },
      ],
    },
    {
      id: 'set-null',
      heading: 'INSERTとUPDATEで、NULLを入れる',
      body: 'INSERTでは、VALUESの値の場所にNULLと書きます。列の名前ごと省いたときも、DEFAULTを決めていない列はNULLになります。UPDATEでは、SET 列 = NULLと書きます。SETの=は比較ではなく「この値にする」という意味なので、ここでは=を使います。下のSQLは、満足度が未回答の大和さんを追加し、続けて、空文字の感想をNULLに直しています。',
      code: "INSERT INTO answers (id, name, score)\nVALUES (6, '大和', NULL);\n\nUPDATE answers\nSET feedback = NULL\nWHERE feedback = '';\n\nSELECT *\nFROM answers\nORDER BY id;",
      resultTable: {
        headers: ['id', 'name', 'score', 'feedback', 'wants_reply'],
        rows: [
          ['1', '青木', '5', 'また使います', 'true'],
          ['2', '北野', '0', 'NULL', 'false'],
          ['3', '中央', 'NULL', 'NULL', 'NULL'],
          ['4', '千葉', '3', 'NULL', 'false'],
          ['5', '恵比寿', 'NULL', '使い方が難しい', 'true'],
          ['6', '大和', 'NULL', 'NULL', 'NULL'],
        ],
      },
      links: [
        { label: 'INSERTの使い方（列の省略、DEFAULT、複数行）', href: '/sql/insert/' },
        { label: 'UPDATEの使い方（条件、複数の列、別の表の値）', href: '/sql/update/' },
      ],
    },
    {
      id: 'not-null',
      heading: 'NOT NULL制約で、NULLが入らないようにする',
      body: '必ず値を入れてほしい列には、表を作るときにNOT NULLを付けます。どの列に付いているかは、information_schema.columnsで調べられます。is_nullableがNOの列には、NULLを入れられません。nameはNOT NULLを付けた列、idは主キーなので、どちらもNOです。続けて、名前をNULLにして追加しようとするとエラーになり、その行は入りません。',
      code: "SELECT column_name, is_nullable\nFROM information_schema.columns\nWHERE table_name = 'answers'\nORDER BY ordinal_position;",
      failing: {
        code: 'INSERT INTO answers (id, name)\nVALUES (7, NULL);',
        error: 'null value in column "name" of relation "answers" violates not-null constraint',
      },
      resultTable: { headers: ['column_name', 'is_nullable'], rows: [['id', 'NO'], ['name', 'NO'], ['score', 'YES'], ['feedback', 'YES'], ['wants_reply', 'YES']] },
      links: [
        { label: '表を作るときに、NOT NULLとDEFAULTを付ける', href: '/sql/create-table/#not-null' },
        { label: 'すでにある列に、NOT NULLを付ける、外す', href: '/sql/alter-table/#set-not-null' },
      ],
    },
  ],
  mistakes: [
    {
      title: "'NULL'と引用符で囲むと、NULLではなく文字列になる",
      body: "NULLには引用符を付けません。引用符で囲んだ'NULL'は、N・U・L・Lの4文字が並んだ、ただの文字列です。画面では見分けにくいのですが、IS NULLで調べるとfalseになります。CSVを取り込んだ表で、NULLのはずの行がIS NULLで見つからないときは、文字列の'NULL'が入っていないかを確かめます。",
      code: "UPDATE answers\nSET feedback = 'NULL'\nWHERE id = 3;\n\nSELECT id, feedback, feedback IS NULL AS is_null\nFROM answers\nWHERE id = 3;",
    },
  ],
  notes: [
    {
      title: 'IS NOT TRUEなら、falseとNULLをまとめて取り出せる',
      body: '真偽値の列にWHERE NOT wants_replyと書くと、falseの人だけが残り、未回答の人は落ちます。「返信を希望した人以外」を全員出したいときは、IS NOT TRUEを使います。IS TRUE、IS NOT TRUE、IS FALSE、IS NOT FALSEは、NULLに対しても必ずtrueかfalseを返します。下のSQLの結果は、falseの北野さんと千葉さんに、未回答の中央さんを加えた3行です。',
      code: 'SELECT id, name, wants_reply\nFROM answers\nWHERE wants_reply IS NOT TRUE\nORDER BY id;',
    },
    {
      title: '1行の中にNULLがいくつあるかは、num_nullsで数える',
      body: 'PostgreSQLのnum_nullsは、渡した値のうち、NULLの数を返します。下のSQLは、どれか1つでも答えていない人を、未回答の数と一緒に出します。結果は、3つとも未回答の中央さん、1つずつ未回答の千葉さんと恵比寿さんの3行です。条件を= 0にすれば、全部に答えた人だけが残ります。列が多いときに、IS NULLをいくつも並べずに済みます。',
      code: 'SELECT id, name, num_nulls(score, feedback, wants_reply) AS unanswered\nFROM answers\nWHERE num_nulls(score, feedback, wants_reply) > 0\nORDER BY id;',
    },
    {
      title: 'CHECK制約は、条件の結果がNULLになる値を通す',
      body: 'WHEREは条件がtrueの行だけを残しますが、CHECK制約が断るのは、条件がfalseになる値だけです。そのため、CHECK (score >= 0)を付けた列にも、NULLは入ります。下のSQLでは、5とNULLの2行がどちらも追加されます。NULLも防ぎたい列には、NOT NULLを一緒に付けます。',
      code: 'CREATE TABLE checked_scores (\n  score integer CHECK (score >= 0)\n);\n\nINSERT INTO checked_scores\nVALUES (5), (NULL);\n\nSELECT *\nFROM checked_scores;',
    },
  ],
  faqs: [
    {
      question: 'NULLと空文字は、どのデータベースでも別のものですか？',
      answer: 'PostgreSQLとMySQLでは別のものです。空文字は「文字が0個」という値なので、IS NULLでは見つかりません。Oracle Databaseは、長さ0の文字列をNULLとして扱います。ただし、Oracleの公式ドキュメントは、この扱いが将来変わる可能性があるとして、空文字とNULLを同じものとして扱わないように勧めています。',
    },
    {
      question: 'NULLどうしを、等しいものとして比べるには？',
      answer: '=の代わりに、IS NOT DISTINCT FROMを使います。両方がNULLならtrue、片方だけがNULLならfalseになり、結果がNULLになることはありません。2つの列を比べるときや、NULLのある列どうしで結合するときに使えます。',
      links: [{ label: '結合条件でNULLどうしを対応させる例', href: '/sql/is-distinct-from/#join' }],
    },
    {
      question: 'NULLの大小比較はどうなりますか？',
      answer: '>、<、>=、<=、BETWEENでも、NULLが入ると結果はNULLになり、WHEREでは落ちます。このページの表では、score >= 3の人が2人、score < 3の人が1人で、合わせても3人です。残りの2人は未回答なので、どちらの条件にも入りません。',
    },
    {
      question: 'NULLの件数だけを数えるには？',
      answer: 'SELECT COUNT(*) FROM answers WHERE score IS NULLのように、IS NULLで絞った行をCOUNT(*)で数えます。COUNT(score)はNULLを数えないので、この条件と一緒に使うと必ず0になります。ほかの集計と並べて出すときは、COUNT(*) - COUNT(score)で求められます。',
    },
    {
      question: 'ISNULLやNVL、IFNULLは使えますか？',
      answer: 'PostgreSQLには、NVL、IFNULL、ISNULLという関数はありません。どれもCOALESCEに書き換えられます。関数ではなく、score ISNULLやscore NOTNULLという条件の形なら、IS NULLとIS NOT NULLの別の書き方としてPostgreSQLで動きます。ただし標準SQLの書き方ではないので、IS NULLとIS NOT NULLを使うほうが無難です。',
    },
    {
      question: 'UNIQUEを付けた列に、NULLは何行入りますか？',
      answer: 'PostgreSQLの既定では、何行でも入ります。UNIQUEは、NULLどうしを同じ値と見なさないためです。PostgreSQL 15からは、UNIQUE NULLS NOT DISTINCTと書くと、NULLも1行しか入らないようにできます。',
      links: [{ label: 'UNIQUEで同じ値の重複を防ぐ', href: '/sql/create-table/#unique' }],
    },
    {
      question: 'NULLの並び順は、ほかのデータベースでも同じですか？',
      answer: '同じではありません。PostgreSQLとOracle Databaseは、昇順でNULLが最後、降順で先頭に来ます。MySQLとSQL Serverは、NULLをいちばん小さい値のように扱うので、昇順で先頭に来ます。別のデータベースへ移すSQLでは、NULLの位置を確かめてください。',
    },
  ],
  references: [
    { label: 'PostgreSQL公式：比較関数と演算子', url: 'https://www.postgresql.org/docs/current/functions-comparison.html', description: 'NULLとの比較の結果、IS NULL、IS DISTINCT FROM、IS NOT TRUE、num_nulls' },
    { label: 'PostgreSQL公式：論理演算子', url: 'https://www.postgresql.org/docs/current/functions-logical.html', description: 'AND・OR・NOTの真理値表' },
    { label: 'PostgreSQL公式：WHERE句', url: 'https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-WHERE', description: '条件がtrueの行だけが残り、falseとNULLの行が除かれること' },
    { label: 'PostgreSQL公式：条件式（COALESCE・NULLIF）', url: 'https://www.postgresql.org/docs/current/functions-conditional.html', description: 'NULLの置き換えと、値からNULLへの変換' },
    { label: 'PostgreSQL公式：集約関数', url: 'https://www.postgresql.org/docs/current/functions-aggregate.html', description: 'COUNT(*)とCOUNT(列)の違い、合計する行が無いときのSUM' },
    { label: 'PostgreSQL公式：行の並べ替え（ORDER BY）', url: 'https://www.postgresql.org/docs/current/queries-order.html', description: 'NULLの並ぶ位置と、NULLS FIRST・NULLS LAST' },
    { label: 'PostgreSQL公式：DISTINCT', url: 'https://www.postgresql.org/docs/current/queries-select-lists.html#QUERIES-DISTINCT', description: '重複の判定で、NULLどうしを等しいものとして扱うこと' },
    { label: 'PostgreSQL公式：NOT IN', url: 'https://www.postgresql.org/docs/current/functions-comparisons.html#FUNCTIONS-COMPARISONS-NOT-IN', description: '候補にNULLがあるときの結果' },
    { label: 'PostgreSQL公式：制約', url: 'https://www.postgresql.org/docs/current/ddl-constraints.html', description: 'NOT NULL、UNIQUE、CHECKでのNULLの扱い' },
    { label: 'PostgreSQL公式：バージョン15の変更点', url: 'https://www.postgresql.org/docs/release/15.0/', description: 'UNIQUE NULLS NOT DISTINCTの追加' },
    { label: 'Oracle公式：Nulls（英語）', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/Nulls.html', description: '長さ0の文字列の扱い' },
    { label: 'Oracle公式：SELECT（英語）', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/SELECT.html', description: 'ORDER BYでのNULLの位置' },
    { label: 'MySQL公式：Working with NULL Values（英語）', url: 'https://dev.mysql.com/doc/refman/8.4/en/working-with-null.html', description: '空文字との違いと、ORDER BYでのNULLの位置' },
    { label: 'SQL Server公式：ORDER BY句（英語）', url: 'https://learn.microsoft.com/en-us/sql/t-sql/queries/select-order-by-clause-transact-sql', description: '並べ替えで、NULLをいちばん小さい値として扱うこと' },
  ],
  related: ['coalesce', 'nullif', 'is-distinct-from', 'not-in', 'where', 'case', 'order-by', 'group-by', 'left-join', 'create-table', 'count'],
  practiceCategory: 'null',
};
