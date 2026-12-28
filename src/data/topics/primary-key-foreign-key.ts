import type { SqlTopic } from '../sqlTopics';

export const fixture = {
  setup: `CREATE TABLE departments (id integer PRIMARY KEY, name text NOT NULL);
INSERT INTO departments VALUES (10, '営業'), (20, '開発'), (30, '総務');
CREATE TABLE employees (id integer PRIMARY KEY, name text NOT NULL, department_id integer REFERENCES departments (id));
INSERT INTO employees VALUES (1, '青木', 10), (2, '北野', 20), (3, '中央', 10), (4, '青木', NULL);`,
  sources: ['SELECT * FROM departments ORDER BY id', 'SELECT * FROM employees ORDER BY id'],
};

export const topic: SqlTopic = {
  slug: 'primary-key-foreign-key',
  label: '主キー・外部キー',
  title: '主キーと外部キーの違いとは？決め方と制約の動きをSQLで解説',
  description: '主キーと外部キーの違いを、部署と社員の表で解説。主キーの選び方、複合主キー、外部キーの列に入れられる値、参照されている行を削除したときの動き（ON DELETE）を、PostgreSQLの実行結果とエラー例、演習で学べます。',
  lead: '主キーは、表の中で行を1つに決める列です。外部キーは、別の表の行を指す列です。社員の表でいえば、社員番号が主キー、所属する部署の番号が外部キーになります。2つのキーがどんな値を受け付け、どんな操作を止めるのかを、実際にSQLを動かして確かめましょう。',
  sampleIntro: 'departmentsは部署の表で、idが主キーです。employeesは社員の表で、idが主キー、department_idが部署を指す外部キーです。社員4は同じ名前の別人で、まだ部署が決まっていません。このページの各節は、いつもこの2つの表がある状態から始めます。',
  sampleTables: [
    { caption: 'departments：部署の表（idが主キー）', headers: ['id（部署ID）', 'name（部署名）'], rows: [['10', '営業'], ['20', '開発'], ['30', '総務']] },
    { caption: 'employees：社員の表（idが主キー、department_idが外部キー）', headers: ['id（社員ID）', 'name（名前）', 'department_id（部署ID）'], rows: [['1', '青木', '10'], ['2', '北野', '20'], ['3', '中央', '10'], ['4', '青木', 'NULL']] },
  ],
  syntaxGuide: {
    heading: '主キーと外部キーの書き方',
    form: 'CREATE TABLE 表名 (\n  列1 データ型 PRIMARY KEY,\n  列2 データ型 REFERENCES 参照先の表 (参照先の列),\n  ...\n);',
    body: '主キーの列にはPRIMARY KEY、外部キーの列にはREFERENCESと参照先を書きます。下の例は、担当する部署を持つ仕事の表projectsを作ります。idが主キー、department_idがdepartmentsのidを指す外部キーです。',
  },
  syntax: `CREATE TABLE projects (
  id integer PRIMARY KEY,
  name text NOT NULL,
  department_id integer REFERENCES departments (id)
);`,
  sections: [
    {
      heading: '主キーと外部キーの違い',
      id: 'difference',
      body: '主キーは自分の表の行を見分けるため、外部キーは別の表の行とつなぐために使います。役割が違うので、入れられる値も違います。下のSQLは、employeesの外部キー（department_id）と、departmentsの主キー（id）を合わせて、社員の部署名を表示します。部署が決まっていない社員4は、対応する部署がないので結果に出ません。',
      table: {
        headers: ['比べる点', '主キー', '外部キー'],
        rows: [
          ['役割', '表の中で行を1つに決める', '別の表の行を指す'],
          ['同じ値の重複', '入れられない', '入れられる'],
          ['NULL', '入れられない', '入れられる（NOT NULLを付ければ防げる）'],
          ['入れられる値', '表の中でまだ使われていない値', '参照先の表にある値'],
          ['1つの表に付けられる数', '1つまで（複数の列の組み合わせも1つと数える）', 'いくつでも'],
          ['インデックス', '自動で作られる', '自動では作られない（PostgreSQL）'],
        ],
      },
      code: `SELECT e.id, e.name, d.name AS department
FROM employees AS e
JOIN departments AS d ON d.id = e.department_id
ORDER BY e.id;`,
      resultTable: { headers: ['id', 'name', 'department'], rows: [['1', '青木', '営業'], ['2', '北野', '開発'], ['3', '中央', '営業']] },
      links: [{ label: '部署のない社員も残して結合する（LEFT JOIN）', href: '/sql/left-join/' }],
    },
    {
      heading: '主キーがあると、更新や削除の相手を1行に決められる',
      id: 'identify-row',
      body: '名前で行を指定すると、同じ名前の別人まで対象に入ります。employeesには青木さんが2人いるので、WHERE name = \'青木\'では1人に決まりません。下の例では、主キーのid 4を指定し、2人のうち1人だけを総務に配属しています。主キーは重複しないことをデータベースが保証するので、id 4の行は必ず1行以下です。続けて、すでにあるid 1をもう一度追加しようとすると、エラーになります。',
      code: `UPDATE employees
SET department_id = 30
WHERE id = 4;

SELECT *
FROM employees
WHERE name = '青木'
ORDER BY id;`,
      resultTable: { headers: ['id', 'name', 'department_id'], rows: [['1', '青木', '10'], ['4', '青木', '30']] },
      failing: { code: "INSERT INTO employees (id, name, department_id)\nVALUES (1, '大和', 20);", error: 'duplicate key value violates unique constraint "employees_pkey"' },
    },
    {
      heading: '主キーの決め方（重複しない、NULLにならない、変わらない）',
      id: 'choose-key',
      body: '主キーには、重複せず、必ず値があり、あとから変わらない列を選びます。社員番号や商品コードのように、もともと業務で使う番号を主キーにしたものを自然キー、データベースで振った意味のない番号を代理キーと呼びます。メールアドレスは重複しませんが、変わることがあります。変わると、参照しているほかの表の値も直さなければなりません。そこで下の例では、自動で振るidを主キーにして、emailにはUNIQUEを付けています。emailを変えても、idは1のままです。',
      table: {
        headers: ['主キーの候補', '重複しない', '必ず値がある', '変わらない'],
        rows: [
          ['氏名', '×（同姓同名）', '○', '×'],
          ['メールアドレス', '○', '×（未登録の人）', '×'],
          ['社員番号', '○', '○', '○（番号の振り直しがなければ）'],
          ['自動で振る番号', '○', '○', '○'],
        ],
      },
      code: `CREATE TABLE members (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE
);

INSERT INTO members (email)
VALUES ('aoki@example.com'), ('kitano@example.com');

UPDATE members
SET email = 'aoki.new@example.com'
WHERE id = 1;

SELECT *
FROM members
ORDER BY id;`,
      resultTable: { headers: ['id', 'email'], rows: [['1', 'aoki.new@example.com'], ['2', 'kitano@example.com']] },
      links: [{ label: 'UNIQUEで同じ値の重複を防ぐ', href: '/sql/create-table/#unique' }],
    },
    {
      heading: '1列で決まらないときは、複合主キーにする',
      id: 'composite-key',
      body: '複数の列の組み合わせで行を1つに決める主キーを、複合主キーと呼びます。下のattendanceは、だれがどの日に出勤したかの表です。同じ社員は別の日にも出勤し、同じ日には別の社員も出勤するので、どちらか1列では行を決められません。社員と日付の組み合わせなら1行に決まります。列の定義のあとにPRIMARY KEY (列1, 列2)と書きます。続けて、社員1・12月1日をもう一度追加するとエラーになります。',
      code: `CREATE TABLE attendance (
  employee_id integer REFERENCES employees (id),
  worked_on date,
  hours integer NOT NULL,
  PRIMARY KEY (employee_id, worked_on)
);

INSERT INTO attendance (employee_id, worked_on, hours)
VALUES (1, '2026-12-01', 8), (1, '2026-12-02', 6), (2, '2026-12-01', 8);

SELECT *
FROM attendance
ORDER BY employee_id, worked_on;`,
      resultTable: { headers: ['employee_id', 'worked_on', 'hours'], rows: [['1', '2026-12-01', '8'], ['1', '2026-12-02', '6'], ['2', '2026-12-01', '8']] },
      failing: { code: "INSERT INTO attendance (employee_id, worked_on, hours)\nVALUES (1, '2026-12-01', 4);", error: 'duplicate key value violates unique constraint "attendance_pkey"' },
    },
    {
      heading: '外部キーには、参照先の表にある値だけが入る',
      id: 'referential-integrity',
      body: '外部キーがあると、どこにもない部署を指す社員は登録できません。この「参照する値は、参照先に必ずある」という性質を参照整合性と呼びます。下の例では、開発（20）を指す社員5は追加できました。続けて、departmentsにない99を指す社員を追加しようとすると、エラーになります。新しい部署の社員を登録するときは、先に部署を追加します。',
      code: `INSERT INTO employees (id, name, department_id)
VALUES (5, '大和', 20);

SELECT *
FROM employees
WHERE department_id = 20
ORDER BY id;`,
      resultTable: { headers: ['id', 'name', 'department_id'], rows: [['2', '北野', '20'], ['5', '大和', '20']] },
      failing: { code: "INSERT INTO employees (id, name, department_id)\nVALUES (6, '森', 99);", error: 'insert or update on table "employees" violates foreign key constraint "employees_department_id_fkey"' },
    },
    {
      heading: '外部キーの列には、重複もNULLも入る',
      id: 'null-and-duplicates',
      body: '1つの部署に何人もの社員がいるので、外部キーの列には同じ値が何度も入ります。NULLも入ります。NULLは「どの部署も指していない」ことを表し、参照先に対応する行がなくてもエラーになりません。下の例では、department_idの値ごとに社員を数えています。営業（10）が2人、開発（20）が1人、部署なし（NULL）が1人です。所属を必ず入れてほしいときは、外部キーの列にNOT NULLも付けます。',
      code: `SELECT department_id, COUNT(*) AS people
FROM employees
GROUP BY department_id
ORDER BY department_id NULLS LAST;`,
      resultTable: { headers: ['department_id', 'people'], rows: [['10', '2'], ['20', '1'], ['NULL', '1']] },
      links: [{ label: 'NULLの判定と、集計での扱い', href: '/sql/null/' }],
    },
    {
      heading: '参照されている行は、そのままでは削除できない',
      id: 'delete-referenced',
      body: '社員がいる部署を消すと、その社員の部署IDの行き先がなくなります。そのため既定では、参照されている行の削除はエラーになります。下の例では、社員が1人もいない総務（30）は削除できました。続けて、2人が所属する営業（10）を削除しようとすると、エラーになって行は残ります。営業を消すには、先に2人の部署を変えるか、部署をNULLにします。',
      code: `DELETE FROM departments
WHERE id = 30;

SELECT *
FROM departments
ORDER BY id;`,
      resultTable: { headers: ['id', 'name'], rows: [['10', '営業'], ['20', '開発']] },
      failing: { code: 'DELETE FROM departments\nWHERE id = 10;', error: 'update or delete on table "departments" violates foreign key constraint "employees_department_id_fkey" on table "employees"' },
    },
    {
      heading: 'ON DELETE CASCADEで、参照している行も一緒に削除する',
      id: 'on-delete',
      body: '参照先の行を消したときの動きは、外部キーのON DELETEで選べます。社員がいなくなれば意味を失う通勤手当の申請のように、親の行に付属するデータにはCASCADEが合います。下の例では、社員2を削除すると、社員2の申請2件も消えて、社員1の1件だけが残ります。どれだけの行が消えるかは画面に出ないので、残したいデータがある表には使いません。',
      table: {
        headers: ['ON DELETEの指定', '参照されている行を削除したとき'],
        rows: [
          ['NO ACTION（既定）', '参照している行が残っていればエラー。調べるのを、トランザクションの最後まで遅らせる設定もできる'],
          ['RESTRICT', 'エラー。遅らせることはできない'],
          ['CASCADE', '参照している行も一緒に削除する'],
          ['SET NULL', '参照している行の外部キーをNULLにする'],
          ['SET DEFAULT', '参照している行の外部キーを既定値にする'],
        ],
      },
      code: `CREATE TABLE commute_requests (
  id integer PRIMARY KEY,
  employee_id integer NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
  amount integer NOT NULL
);

INSERT INTO commute_requests (id, employee_id, amount)
VALUES (1, 1, 12000), (2, 2, 8000), (3, 2, 9000);

DELETE FROM employees
WHERE id = 2;

SELECT *
FROM commute_requests
ORDER BY id;`,
      resultTable: { headers: ['id', 'employee_id', 'amount'], rows: [['1', '1', '12000']] },
      links: [{ label: 'DELETEの使い方（条件の付け方、消す前の確認）', href: '/sql/delete/' }],
    },
    {
      heading: 'ON DELETE SET NULLで、行を残して参照だけを外す',
      id: 'on-delete-set-null',
      body: '参照先がなくなっても残したいデータには、SET NULLを使います。下の例は、パソコンと使っている社員の表です。社員2を削除しても、パソコン102の行は残り、employee_idだけがNULLになります。「今は使う人がいないパソコン」として扱えます。外部キーの列にNOT NULLが付いていると、NULLを入れられないので削除がエラーになります。',
      code: `CREATE TABLE computers (
  id integer PRIMARY KEY,
  model text NOT NULL,
  employee_id integer REFERENCES employees (id) ON DELETE SET NULL
);

INSERT INTO computers (id, model, employee_id)
VALUES (101, 'ノート型', 1), (102, 'デスクトップ型', 2);

DELETE FROM employees
WHERE id = 2;

SELECT *
FROM computers
ORDER BY id;`,
      resultTable: { headers: ['id', 'model', 'employee_id'], rows: [['101', 'ノート型', '1'], ['102', 'デスクトップ型', 'NULL']] },
    },
    {
      heading: '同じ表の主キーを指す外部キーも作れる',
      id: 'self-reference',
      body: '外部キーの参照先は、自分自身の表でもかまいません。分類の親子や、社員と上司のように、同じ種類のものどうしに上下の関係があるときに使います。下の例では、parent_idが同じ表のidを指します。文房具には親がないのでNULLです。親の名前を並べて表示するには、同じ表を2回使って結合します。',
      code: `CREATE TABLE categories (
  id integer PRIMARY KEY,
  name text NOT NULL,
  parent_id integer REFERENCES categories (id)
);

INSERT INTO categories (id, name, parent_id)
VALUES (1, '文房具', NULL), (2, '筆記具', 1), (3, 'ノート', 1);

SELECT c.id, c.name, p.name AS parent_name
FROM categories AS c
LEFT JOIN categories AS p ON p.id = c.parent_id
ORDER BY c.id;`,
      resultTable: { headers: ['id', 'name', 'parent_name'], rows: [['1', '文房具', 'NULL'], ['2', '筆記具', '文房具'], ['3', 'ノート', '文房具']] },
      links: [{ label: '同じ表どうしを結合する（自己結合）', href: '/sql/self-join/' }, { label: '親子を何段でもたどる（WITH RECURSIVE）', href: '/sql/with-recursive/' }],
    },
    {
      heading: '表に付いている主キーと外部キーを一覧で調べる',
      id: 'list-keys',
      body: '自分が作っていないデータベースでは、どの列がキーなのかを先に調べると、結合の条件が分かります。PostgreSQLでは、制約の情報がpg_constraintに入っています。contypeがpの行が主キー、fの行が外部キーです。pg_get_constraintdefは、制約の内容をSQLの形で返します。',
      code: `SELECT conrelid::regclass::text AS table_name,
  pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE contype IN ('p', 'f')
  AND conrelid IN ('departments'::regclass, 'employees'::regclass)
ORDER BY table_name, contype DESC;`,
      resultTable: { headers: ['table_name', 'definition'], rows: [['departments', 'PRIMARY KEY (id)'], ['employees', 'PRIMARY KEY (id)'], ['employees', 'FOREIGN KEY (department_id) REFERENCES departments(id)']] },
      links: [{ label: '表の関係をER図に表す', href: '/sql/er-diagram/' }],
    },
  ],
  mistakes: [
    {
      title: '主キーでもUNIQUEでもない列を、外部キーの参照先にする',
      body: 'departmentsのnameは主キーでもUNIQUEでもないので、参照先にできません。同じ部署名が2行あると、どちらを指しているか決められないためです。主キーのidを参照します。',
      code: `CREATE TABLE projects (
  id integer PRIMARY KEY,
  department_name text REFERENCES departments (name)
);`,
      error: 'there is no unique constraint matching given keys for referenced table "departments"',
    },
    {
      title: '2つの列の両方に、PRIMARY KEYを付ける',
      body: '複合主キーのつもりで、それぞれの列にPRIMARY KEYを書くとエラーになります。1つの表に主キーは1つだけです。列の定義のあとに、PRIMARY KEY (employee_id, worked_on)と1回だけ書きます。',
      code: `CREATE TABLE attendance (
  employee_id integer PRIMARY KEY,
  worked_on date PRIMARY KEY
);`,
      error: 'multiple primary keys for table "attendance" are not allowed',
    },
  ],
  notes: [
    {
      title: '外部キーの列には、インデックスを付けることを考える',
      body: 'PostgreSQLは、主キーの列には自動でインデックスを作りますが、外部キーの列には作りません。参照先の行を削除するたびに、参照している行がないかを調べるので、社員のように行が多い表ではインデックスがあると速くなります。外部キーの列は、結合や絞り込みにもよく使われます。',
      code: 'CREATE INDEX employees_department_id_idx ON employees (department_id);',
      links: [{ label: 'CREATE INDEXの使い方', href: '/sql/create-index/' }],
    },
    {
      title: '外部キーがなくても、JOINはできる',
      body: 'JOINは、ONに書いた条件で行をつなぐだけなので、外部キーの制約がなくても動きます。外部キーの役割は、行き先のない値が入るのを防ぐことです。制約がないと、存在しない部署を指す社員が混ざり、INNER JOINの結果から知らないうちに抜けることがあります。',
      links: [{ label: 'INNER JOINの使い方', href: '/sql/inner-join/' }],
    },
  ],
  faqs: [
    { question: '主キーは必ず付けなければならない？', answer: 'PostgreSQLでは、主キーのない表も作れます。ただし、主キーがないと同じ内容の行を見分けられず、1行だけを更新したり削除したりするのが難しくなります。公式ドキュメントも、すべての表に主キーを付けることを勧めています。' },
    { question: '主キーとUNIQUEの違いは？', answer: 'どちらも値の重複を防ぎます。主キーは1つの表に1つだけで、NULLを入れられません。UNIQUEはいくつでも付けられ、NOT NULLを付けなければNULLが入ります。行を見分ける列を主キーにし、メールアドレスのようにほかに重複させたくない列にUNIQUEを付けます。' },
    { question: '1つの列を、主キーと外部キーの両方にできる？', answer: 'できます。このページのattendanceのemployee_idは、複合主キーの一部であり、employeesを指す外部キーでもあります。多対多の関係を表す中間テーブルでは、よく使う形です。', links: [{ label: '多対多の関係を、中間テーブルで表す', href: '/sql/er-diagram/#many-to-many' }] },
    { question: '外部キーの列名は、参照先と同じにする必要がある？', answer: 'ありません。このページでは、departmentsのidを、employeesのdepartment_idが参照しています。「表の名前の単数形_id」のように決めておくと、どの表を指すかが列名で分かります。データ型は、参照先と合わせます。' },
    { question: '作った表に、あとから主キーや外部キーを付けられる？', answer: 'ALTER TABLEで付けられます。すでに入っているデータに、重複や行き先のない値があると、エラーになって付けられません。', links: [{ label: 'ALTER TABLEの使い方', href: '/sql/alter-table/' }] },
  ],
  references: [
    { label: 'PostgreSQL公式：Primary Keys', url: 'https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-PRIMARY-KEYS', description: '主キーの意味と、1つの表に1つまでという決まり' },
    { label: 'PostgreSQL公式：Foreign Keys', url: 'https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK', description: '参照整合性、NULLの扱い、ON DELETEの動き、インデックス' },
    { label: 'PostgreSQL公式：CREATE TABLE', url: 'https://www.postgresql.org/docs/current/sql-createtable.html', description: 'PRIMARY KEYとREFERENCESの構文、既定の動作' },
    { label: 'PostgreSQL公式：pg_constraint', url: 'https://www.postgresql.org/docs/current/catalog-pg-constraint.html', description: '制約の一覧を調べるカタログ' },
  ],
  related: ['create-table', 'normalization', 'er-diagram', 'inner-join', 'alter-table', 'create-index'],
  practiceCategory: 'primary-key-foreign-key',
};
