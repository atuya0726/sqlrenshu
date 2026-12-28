// PostgreSQLのエラー文（英語）に、日本語で「何が起きたか」と「どう直すか」を添える。
// 正規表現は実際のエラー文に合わせてある。足すときは sqlErrorHelp.test.ts に、そのエラーを起こすSQLも足す。

const keywords = [
  'SELECT', 'DISTINCT', 'FROM', 'WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'OFFSET', 'JOIN', 'INNER', 'LEFT', 'UNION',
  'INSERT', 'INTO', 'VALUES', 'UPDATE', 'DELETE', 'CREATE', 'TABLE', 'ALTER', 'DROP', 'BETWEEN', 'WITH',
];

/** ほかのデータベースの関数名と、PostgreSQLでの書き方。 */
const otherFunctions: Record<string, string> = {
  ifnull: 'COALESCE(値, 代わりの値)',
  nvl: 'COALESCE(値, 代わりの値)',
  isnull: 'COALESCE(値, 代わりの値)',
  group_concat: "STRING_AGG(値, ',')",
  date_format: "TO_CHAR(日付, 'YYYY-MM-DD')",
  curdate: 'CURRENT_DATE',
  getdate: 'NOW()',
  datediff: '日付どうしの引き算',
  len: 'LENGTH(文字列)',
  truncate: 'TRUNC(数値, 桁数)',
  if: 'CASE WHEN 条件 THEN 値 ELSE 値 END',
};

/** ほかのデータベースの型名と、PostgreSQLでの型。 */
const otherTypes: Record<string, string> = {
  datetime: 'TIMESTAMP',
  varchar2: 'VARCHAR か TEXT',
  nvarchar: 'VARCHAR か TEXT',
  tinyint: 'SMALLINT',
  number: 'NUMERIC',
};

/** 文字列、引用符つきの名前、コメントを空白に置き換え、SQLの構文だけを残す。 */
export function codeOnly(sql: string): string {
  return sql.replace(/'(?:[^']|'')*(?:'|$)|"(?:[^"]|"")*(?:"|$)|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|\$(\w*)\$[\s\S]*?(?:\$\1\$|$)/g, ' ');
}

/** 1文字の抜け、余分、違い、または隣どうしの入れ替わりだけなら true。 */
function isOneTypoAway(word: string, keyword: string): boolean {
  if (word === keyword || Math.abs(word.length - keyword.length) > 1) return false;
  let start = 0;
  while (start < word.length && word[start] === keyword[start]) start += 1;
  let end = 0;
  while (end < word.length - start && end < keyword.length - start && word.at(-1 - end) === keyword.at(-1 - end)) end += 1;
  const left = word.slice(start, word.length - end);
  const right = keyword.slice(start, keyword.length - end);
  return left.length + right.length === 1 || (left.length === 1 && right.length === 1) || (left.length === 2 && left === [...right].reverse().join(''));
}

/** FROM や JOIN に書いた表に、別名が付いているか。 */
function hasAlias(table: string, code: string): boolean {
  const name = table.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const following = code.match(new RegExp(`(?:\\b(?:from|join|update)|,)\\s*(?:\\w+\\.)?${name}\\s+(?:as\\s+)?([^\\s,();]+)`, 'i'))?.[1];
  return following !== undefined && !/^(on|using|where|join|inner|left|right|full|cross|natural|group|order|having|limit|offset|union|intersect|except|set|returning)$/i.test(following);
}

function explainSyntaxError(near: string, code: string): string {
  const upper = near.toUpperCase();
  if (near === '\\') return '\\d のような psql のコマンドは使えません。表と列は「テーブル」の欄で確かめられます。';
  if (/^\s*(DESC|DESCRIBE)\b/i.test(code) && /^DESC/.test(upper)) return 'PostgreSQLに DESC 文はありません。表と列は「テーブル」の欄で確かめられます。';
  if (upper === 'USE') return 'USE はMySQLなどの書き方です。使うデータベースは1つだけなので、この行は消してください。';
  if (upper === 'AUTO_INCREMENT') return 'AUTO_INCREMENT はMySQLの書き方です。PostgreSQLでは id INTEGER GENERATED ALWAYS AS IDENTITY と書くと、番号が自動で入ります。';
  if (upper === 'ENGINE') return 'ENGINE=... はMySQLの指定です。消してください。';
  if (upper === 'ALTER' && /\bcreate\s+or\s+alter\b/i.test(code)) return 'CREATE OR ALTER はSQL Serverの書き方です。PostgreSQLでは CREATE OR REPLACE と書きます。';
  if (upper === 'NOT' && /\bview\s+if\s+not\s+exists\b/i.test(code)) return 'CREATE VIEW に IF NOT EXISTS は付けられません。CREATE OR REPLACE VIEW と書くと、すでにあるビューの中身を入れ替えます。';
  if (/\bselect\s+top\s+\(?\d/i.test(code)) return 'TOP はSQL Serverの書き方です。PostgreSQLでは、文の最後に LIMIT 件数 と書きます。';
  if (near === '(' && /\b(int|integer|bigint|smallint)\s*\(\d+\)/i.test(code)) return 'PostgreSQLの整数の型には、INT(11) のような桁数を付けません。INTEGER とだけ書きます。';
  if (upper === 'FROM' && /,\s*from\b/i.test(code)) return 'FROM の直前に、余分なカンマがあります。';
  if (['AFTER', 'FIRST'].includes(upper) && /\badd\b/i.test(code)) return `列の位置を決める ${upper} は、MySQLの書き方です。PostgreSQLでは、足した列は必ず最後に付きます。`;
  // INT は INTO に似ているが、書き間違いではなく型の名前。
  const intended = upper === 'INT' ? undefined : keywords.find((keyword) => isOneTypoAway(upper, keyword));
  if (intended) return `「${near}」は ${intended} の書き間違いではありませんか。`;
  if (['WHERE', 'GROUP', 'HAVING', 'ORDER', 'FROM', 'JOIN', 'LEFT', 'INNER'].includes(upper)) return `${upper} の位置か、その直前を見直してください。句は SELECT、FROM、JOIN、WHERE、GROUP BY、HAVING、ORDER BY、LIMIT の順に書きます。`;
  return `「${near}」の付近で、書き方が正しくありません。直前のつづり、カンマ、カッコの対応を見直してください。`;
}

const rules: [pattern: RegExp, explain: (match: RegExpMatchArray, sql: string) => string | undefined][] = [
  [/^syntax error at end of input/, () => 'SQLが途中で終わっています。閉じていないカッコや、書きかけの句がないか見直してください。'],
  [/^syntax error at or near "([\s\S]+)"$/, ([, near], sql) => explainSyntaxError(near, codeOnly(sql))],
  [/^unterminated quoted string/, () => "文字列が閉じていません。文字列は ' で始めて ' で終えます。"],
  [/^unterminated quoted identifier/, () => '" で始めた名前が閉じていません。'],
  [/^zero-length delimited identifier/, () => '"" は名前を囲む記号です。空文字は \'\' と書きます。'],

  [/^relation "dual" does not exist/i, () => 'DUAL はOracleの表です。PostgreSQLでは FROM を書かず、SELECT だけで計算できます。'],
  [/^relation "(.+)" does not exist/, ([, name]) => `「${name}」という表はありません。「テーブル」の欄にある名前と、つづりが合っているか見直してください。`],
  [/^relation "(.+)" already exists/, ([, name], sql) => (/\bcreate\s+view\b/i.test(codeOnly(sql))
    ? `「${name}」という名前は、すでに使われています。今あるビューの中身を入れ替えるときは、CREATE OR REPLACE VIEW と書きます。`
    : `「${name}」という名前は、すでに使われています。別の名前にするか、先に DROP で消します。`)],
  [/^column "(.+)" of relation "(.+)" already exists/, ([, column, table]) => `表「${table}」には、「${column}」という列がすでにあります。`],
  [/^(table|view|materialized view|index) "(.+)" does not exist/, ([, kind, name]) => `「${name}」という${{ table: '表', view: 'ビュー', 'materialized view': 'マテリアライズドビュー', index: 'インデックス' }[kind]}はありません。DROP ${kind.toUpperCase()} IF EXISTS ${name} と書くと、なくてもエラーになりません。`],
  [/^constraint "(.+)" of relation "(.+)" does not exist/, ([, name, table]) => `表「${table}」に「${name}」という制約はありません。`],
  [/^column "(.+)" of relation "(.+)" does not exist/, ([, column, table]) => `表「${table}」に「${column}」という列はありません。`],
  [/^column "(.+)" does not exist/, ([, name], sql) => {
    if (sql.includes(`"${name}"`)) return `" で囲んだ「${name}」は、列の名前として扱われます。文字列は '${name}' のように ' で囲みます。`;
    const alias = new RegExp(`\\bas\\s+${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w.])`, 'i');
    if (alias.test(codeOnly(sql))) return `「${name}」は SELECT で付けた別名です。WHERE や HAVING は SELECT より先に処理されるので、別名ではなく元の列や式を書きます。`;
    return `「${name}」という列はありません。「テーブル」の欄にある名前と、つづりが合っているか見直してください。`;
  }],
  [/^column reference "(.+)" is ambiguous/, ([, name]) => `「${name}」という列が、2つ以上の表にあります。表名.${name} のように、どの表の列かを書きます。`],
  [/^missing FROM-clause entry for table "(.+)"/, ([, name], sql) => (/^(old|new)$/.test(name) && /\breturning\b/i.test(codeOnly(sql))
    ? 'RETURNING で old や new を使えるのは、PostgreSQL 18 からです。ここで動いているのは 17 なので、更新前の値は、先に SELECT で取り出しておきます。'
    : `「${name}」が FROM にも JOIN にもありません。表を足すか、名前を見直してください。`)],
  [/^invalid reference to FROM-clause entry for table "(.+)"/, ([, name], sql) => (hasAlias(name, codeOnly(sql))
    ? `表に別名を付けたときは、「${name}」ではなく別名で書きます。`
    : `この場所からは「${name}」の列を使えません。FROM や JOIN に書いたサブクエリの中で、横に並べた表の列を使うときは、サブクエリの前に LATERAL を付けます。`)],
  [/^table name "(.+)" specified more than once/, ([, name]) => `「${name}」を2回使っています。同じ表を2回使うときは、それぞれに別名を付けます。`],
  [/^FULL JOIN is only supported with merge-joinable or hash-joinable join conditions/, () => 'FULL OUTER JOIN の ON には、左右の列を = で比べる条件が必要です。OR や不等号で結ぶときは、LEFT JOIN を2つ、UNION ALL でつなぎます。'],

  [/^column "(.+)" must appear in the GROUP BY clause/, ([, name]) => `「${name}」は集計していない列です。GROUP BY に足すか、SUM や COUNT などの集約関数で囲みます。`],
  [/^aggregate functions are not allowed in WHERE/, () => 'WHERE は集計より先に行を絞るので、COUNT や SUM は書けません。集計した値の条件は HAVING に書きます。'],
  [/^aggregate function calls cannot be nested/, () => '集約関数の中に、別の集約関数は書けません。先にサブクエリか WITH で集計し、その結果をもう一度集計します。'],
  [/^window functions are not allowed in (\w+)/, ([, clause]) => `ウィンドウ関数は ${clause} に書けません。サブクエリか WITH で先に計算し、外側の WHERE で絞ります。`],
  [/^window function (.+) requires an OVER clause/, ([, name]) => `${name} の後ろに OVER (...) が必要です。`],
  [/^for SELECT DISTINCT, ORDER BY expressions must appear in select list/, () => 'DISTINCT と一緒に使う ORDER BY の列は、SELECT にも書く必要があります。'],
  [/^SELECT DISTINCT ON expressions must match initial ORDER BY expressions/, () => 'ORDER BY の先頭には、DISTINCT ON のカッコの中と同じ列を書きます。どの1行を残すかを決める列は、その後ろに足します。'],

  [/^DISTINCT is not implemented for window functions/, () => 'OVER を付けた集約関数の中には、DISTINCT を書けません。先に GROUP BY で種類の数を求め、その結果を JOIN します。'],
  [/^function count\(.+, .+\) does not exist/, () => 'COUNT に渡せる値は1つです。複数の列の組み合わせを数えるときは、COUNT(DISTINCT (列1, 列2)) のように列をカッコで囲みます。'],
  [/^function round\(double precision, integer\) does not exist/, () => '桁数を指定する ROUND は、numeric 型の値にだけ使えます。ROUND(値::numeric, 桁数) のように、型を変えてから丸めます。'],
  [/^function (\w+)\((.*)\) does not exist/, ([, name, types]) => {
    const other = otherFunctions[name];
    if (other) return `${name.toUpperCase()} はほかのデータベースの関数です。PostgreSQLでは ${other} を使います。`;
    return `${name} という関数がないか、渡した値の型（${types || 'なし'}）に合うものがありません。関数の名前と、引数の型を見直してください。`;
  }],
  [/^operator does not exist: .* == /, () => '等しいかどうかは、= を1つだけ書いて比べます。'],
  [/^operator does not exist: (.+)/, ([, types]) => `型の組み合わせ（${types}）が合わず、計算や比較ができません。CAST(値 AS 型) で型をそろえます。`],
  [/^type "(\w+)" does not exist/, ([, name]) => {
    const other = otherTypes[name];
    return other ? `${name.toUpperCase()} はほかのデータベースの型です。PostgreSQLでは ${other} を使います。` : `「${name}」という型はありません。`;
  }],
  [/^unrecognized configuration parameter "(tables|databases|columns)"/, ([, name]) => `SHOW ${name.toUpperCase()} はMySQLの書き方です。表と列は「テーブル」の欄で確かめられます。`],
  [/^LIMIT #,# syntax is not supported/, () => 'LIMIT 0, 5 はMySQLの書き方です。PostgreSQLでは LIMIT 5 OFFSET 0 と、件数と飛ばす行数を分けて書きます。'],

  [/^duplicate key value violates unique constraint/, () => '主キーや UNIQUE の列に、すでにある値を入れようとしています。'],
  [/^there is no unique or exclusion constraint matching the ON CONFLICT specification/, () => 'ON CONFLICT のカッコには、主キーか UNIQUE の付いた列を書きます。今の列には、その制約がありません。'],
  [/^ON CONFLICT DO UPDATE command cannot affect row a second time/, () => '1つの INSERT の中に、同じキーの行が2つ以上あります。DO UPDATE は同じ行を2回更新できないので、先にキーごとに1行へまとめます。'],
  [/^null value in column "(.+)" of relation/, ([, name]) => `「${name}」は NOT NULL の列なので、値を省けません。`],
  [/^column "(.+)" of relation ".+" contains null values/, ([, name]) => `「${name}」が NULL の行があるので、NOT NULL にできません。列を足すときは DEFAULT を付け、今ある列なら先に UPDATE で値を入れます。`],
  [/^could not create unique index/, () => '同じ値の行がすでにあるので、重複を禁止できません。先に、重複した行を直します。'],
  [/^check constraint ".+" of relation ".+" is violated by some row/, () => '条件に合わない行が、すでに表にあります。先にその行を直すと、制約を付けられます。'],
  [/^multiple primary keys for table/, () => '主キーは、1つの表に1つだけです。2つ以上の列を組み合わせるときは、列の定義の後に PRIMARY KEY (列1, 列2) と書きます。'],
  [/^there is no unique constraint matching given keys for referenced table "(.+)"/, ([, name]) => `参照できるのは、主キーか UNIQUE の付いた列だけです。「${name}」の列に、その制約がありません。`],
  [/^insert or update on table .+ violates foreign key constraint/, () => '参照先の表にない値を入れようとしています。先に参照先の行を追加します。'],
  [/^update or delete on table .+ violates foreign key constraint/, () => 'ほかの表から参照されている行です。先に、参照している側の行を消すか変えます。'],
  [/^new row for relation .+ violates check constraint/, () => 'CHECK で決めた条件に合わない値です。'],
  [/^cannot drop (table|view) (.+) because other objects depend on it/, ([, kind, name]) => `「${name}」は、ほかの${kind === 'table' ? '表やビュー' : 'ビュー'}から使われています。先にそちらを消すか、DROP ${kind.toUpperCase()} ${name} CASCADE でまとめて消します。`],
  [/^cannot drop column (.+) of table (.+) because other objects depend on it/, ([, column, table]) => `表「${table}」の「${column}」は、ビューなどから使われています。先にそちらを消すか、DROP COLUMN ${column} CASCADE でまとめて消します。`],

  [/^cannot drop columns from view/, () => 'CREATE OR REPLACE VIEW では、今ある列を減らせません。DROP VIEW で消してから、CREATE VIEW で作り直します。'],
  [/^cannot change name of view column "(.+)" to "(.+)"/, ([, from, to]) => `CREATE OR REPLACE VIEW では、今ある列の名前と順番を変えられません。「${from}」の場所に「${to}」があります。新しい列は最後に足します。名前だけを変えるなら ALTER VIEW … RENAME COLUMN、並びを変えるなら DROP VIEW で消してから作り直します。`],
  [/^cannot change data type of view column "(.+)" from (.+) to (.+)/, ([, name]) => `CREATE OR REPLACE VIEW では、今ある列「${name}」の型を変えられません。DROP VIEW で消してから、CREATE VIEW で作り直します。`],
  [/^cannot alter type of a column used by a view or rule/, () => 'この列は、ビューから使われています。ビューを消し、型を変えてから、ビューを作り直します。'],
  [/^cannot (update|insert into|delete from) view "(.+)"/, ([, , name]) => `ビュー「${name}」は更新できません。JOIN、GROUP BY、DISTINCT、集約関数などを使ったビューでは、元の表を直接変えます。`],
  [/^cannot (update|insert into) column "(.+)" of view "(.+)"/, ([, , column]) => `「${column}」は、ビューの中で計算して作った列なので、値を書き込めません。元の表の列を変えます。`],
  [/^new row violates check option for view "(.+)"/, ([, name]) => `ビュー「${name}」には WITH CHECK OPTION が付いています。ビューの条件に合わない行は、追加も変更もできません。`],
  [/^WITH CHECK OPTION is supported only on automatically updatable views/, () => 'WITH CHECK OPTION を付けられるのは、更新できるビューだけです。JOIN や GROUP BY を使ったビューには付けられません。'],
  [/^cannot change materialized view "(.+)"/, ([, name]) => `マテリアライズドビューの中身は、直接は変えられません。元の表を変えてから、REFRESH MATERIALIZED VIEW ${name} を実行します。`],
  [/^cannot create index on relation "(.+)"/, ([, name]) => `「${name}」はビューなので、インデックスを作れません。元の表の列に作ります。`],
  [/^column "(.+)" specified more than once/, ([, name]) => `「${name}」という列名が2回出てきます。必要のないほうを消すか、AS で別の名前を付けます。`],
  [/^"(.+)" is not a table/, ([, name], sql) => (/\bdrop\s+table\b/i.test(codeOnly(sql)) ? `「${name}」は表ではありません。ビューは DROP VIEW、マテリアライズドビューは DROP MATERIALIZED VIEW、インデックスは DROP INDEX で消します。` : undefined)],
  [/^"(.+)" is not a view/, ([, name], sql) => (/\bdrop\s+view\b/i.test(codeOnly(sql))
    ? `「${name}」はビューではありません。表は DROP TABLE、マテリアライズドビューは DROP MATERIALIZED VIEW で消します。`
    : `「${name}」という名前は、ビューではないものに使われています。ビューには別の名前を付けます。`)],
  [/^cannot insert a non-DEFAULT value into column "(.+)"/, ([, name]) => `「${name}」は番号が自動で入る列です。INSERT の列と値から外します。`],
  [/^INSERT has more expressions than target columns/, () => '値の数が、列の数より多くなっています。'],
  [/^INSERT has more target columns than expressions/, () => '値の数が、列の数より少なくなっています。'],

  [/^column "(.+)" cannot be cast automatically to type (.+)/, ([, name, type]) => `この型の変更は、自動ではできません。ALTER COLUMN ${name} TYPE ${type} USING ${name}::${type} のように、変換の方法を書きます。`],
  [/^invalid input syntax for type (\w+): "(.*)"/, ([, type, value]) => `「${value}」は ${type} 型の値に変換できません。`],
  [/^date\/time field value out of range: "(.*)"/, ([, value]) => `「${value}」は、存在しない日付か時刻です。`],
  [/^value too long for type character varying\((\d+)\)/, ([, length]) => `この列に入る文字は ${length} 文字までです。`],
  [/^(integer|bigint|smallint|numeric field) (out of range|overflow)/, () => '型で扱える範囲を超えた数です。'],
  [/^division by zero/, () => '0で割っています。割る数を NULLIF(列, 0) と書くと、0のときの結果がエラーではなく NULL になります。'],

  [/^more than one row returned by a subquery used as an expression/, () => '値を1つだけ書く場所に置いたサブクエリが、2行以上を返しました。1行に絞るか、= の代わりに IN を使います。'],
  [/^subquery (has too many columns|must return only one column)/, () => 'ここに置くサブクエリは、返す列を1つだけにします。'],
  [/^each (\w+) query must have the same number of columns/, ([, operator]) => `${operator} でつなぐ SELECT は、列の数をそろえます。`],
  [/^(UNION|INTERSECT|EXCEPT) types (.+) and (.+) cannot be matched/, ([, operator, left, right]) => `${operator} でつなぐ列の型が違います（${left} と ${right}）。列の順番を見直すか、CAST で型をそろえます。`],

  [/^current transaction is aborted/, () => 'BEGIN の後のエラーで、トランザクションが止まっています。ROLLBACK; を実行すると、BEGIN の前に戻って続けられます。'],
  // PostgreSQLのエラーではなく、ブラウザの中で動くデータベース自体が止まったとき。
  [/^(unreachable|memory access out of bounds|out of bounds memory access|index out of bounds|table index is out of bounds|null function|maximum call stack|too much recursion|aborted\()/i, () => 'ブラウザの中のデータベースが止まりました。もう一度「実行」を押すと、データベースを作り直して実行します。'],
];

/** エラーの説明。心当たりのないエラーなら undefined を返す（元の文だけを見せる）。 */
export function explainSqlError(message: string, sql = ''): string | undefined {
  const code = codeOnly(sql);
  const wide = code.match(/[\u3000\u3001\u3002\u2018\u2019\u201c\u201d\uff01-\uff5e]/)?.[0];
  if (wide) return wide === '\u3000'
    ? 'SQLの中に全角の空白があります。半角の空白に直してください。'
    : `SQLの中に全角の「${wide}」があります。記号、数字、英字は半角で書きます。`;
  for (const [pattern, explain] of rules) {
    const match = message.match(pattern);
    if (match) {
      const explanation = explain(match, sql);
      if (explanation && code.includes('`')) break;
      if (explanation) return explanation;
    }
  }
  if (code.includes('`')) return '` はMySQLで名前を囲む記号です。PostgreSQLでは消すか、" に置き換えます。';
  return undefined;
}
