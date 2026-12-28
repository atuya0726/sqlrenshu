import type { ErDiagram, SqlTopic } from '../sqlTopics';

export const fixture = {
  setup: `CREATE TABLE instructors (id integer PRIMARY KEY, name text NOT NULL);
INSERT INTO instructors VALUES (1, '大和'), (2, '森');
CREATE TABLE courses (id integer PRIMARY KEY, title text NOT NULL, instructor_id integer NOT NULL REFERENCES instructors (id));
INSERT INTO courses VALUES (10, 'SQL入門', 1), (20, 'データ分析', 1), (30, '表計算', 2);
CREATE TABLE students (id integer PRIMARY KEY, name text NOT NULL);
INSERT INTO students VALUES (1, '青木'), (2, '北野'), (3, '中央');
CREATE TABLE enrollments (course_id integer REFERENCES courses (id), student_id integer REFERENCES students (id), enrolled_on date NOT NULL, PRIMARY KEY (course_id, student_id));
INSERT INTO enrollments VALUES (10, 1, '2026-12-01'), (10, 2, '2026-12-03'), (20, 1, '2026-12-02');`,
  sources: ['SELECT * FROM instructors ORDER BY id', 'SELECT * FROM courses ORDER BY id', 'SELECT * FROM students ORDER BY id', 'SELECT * FROM enrollments ORDER BY course_id, student_id'],
};

const instructors: ErDiagram['entities'][number] = { name: 'instructors', columns: [['id', 'PK'], ['name']] };
const courses: ErDiagram['entities'][number] = { name: 'courses', columns: [['id', 'PK'], ['title'], ['instructor_id', 'FK']] };
const enrollments: ErDiagram['entities'][number] = { name: 'enrollments', columns: [['course_id', 'PK,FK'], ['student_id', 'PK,FK'], ['enrolled_on']] };
const students: ErDiagram['entities'][number] = { name: 'students', columns: [['id', 'PK'], ['name']] };

export const topic: SqlTopic = {
  slug: 'er-diagram',
  label: 'ER図',
  title: 'ER図の書き方｜記号の読み方から、SQLのテーブルに変えるまで',
  description: 'ER図の書き方を、講座の申し込みを例に解説。鳥の足の記号（IE記法）の読み方、エンティティと関係の決め方、1対多・多対多・1対1の表し方、中間テーブル、CREATE TABLEへの変え方を、図とPostgreSQLの実行結果、演習で学べます。',
  lead: 'ER図は、データベースにどんな表があり、表どうしがどうつながるかを表した図です。四角が表、線がつながりを表し、線の端の記号で「1つ」か「複数」かを示します。記号の読み方を覚えたら、講座の申し込みを題材に、図を書いてSQLの表に変えるところまで進めましょう。',
  sampleIntro: '講座の申し込みを管理する4つの表です。講師が講座を担当し、受講者が講座に申し込みます。enrollmentsは、だれがどの講座に申し込んだかの表です。このページの各節は、いつもこの4つの表がある状態から始めます。',
  sampleTables: [
    { caption: 'instructors：講師の表', headers: ['id（講師ID）', 'name（名前）'], rows: [['1', '大和'], ['2', '森']] },
    { caption: 'courses：講座の表（instructor_idは担当の講師）', headers: ['id（講座ID）', 'title（講座名）', 'instructor_id（講師ID）'], rows: [['10', 'SQL入門', '1'], ['20', 'データ分析', '1'], ['30', '表計算', '2']] },
    { caption: 'students：受講者の表', headers: ['id（受講者ID）', 'name（名前）'], rows: [['1', '青木'], ['2', '北野'], ['3', '中央']] },
    { caption: 'enrollments：申し込みの表（講座と受講者の組み合わせが主キー）', headers: ['course_id（講座ID）', 'student_id（受講者ID）', 'enrolled_on（申込日）'], rows: [['10', '1', '2026-12-01'], ['10', '2', '2026-12-03'], ['20', '1', '2026-12-02']] },
  ],
  syntaxGuide: {
    heading: 'ER図を書く手順',
    form: '1. 管理したいもの（エンティティ）を決めて、四角にする\n2. それぞれに主キーと、必要な項目（属性）を書く\n3. 関係のあるものを線で結ぶ\n4. 線の両端に、相手が何件つながるかの記号を付ける\n5. 多対多の線は、中間テーブルを置いて2本に分ける',
    formLang: 'text',
    body: '下のSQLは、この手順で書いたER図の表から、講座と担当の講師をつないで取り出します。ER図の線は、JOINの条件になります。',
  },
  syntax: `SELECT c.title, i.name AS instructor
FROM courses AS c
JOIN instructors AS i ON i.id = c.instructor_id
ORDER BY c.id;`,
  sections: [
    {
      heading: 'ER図の3つの要素：エンティティ・属性・関係',
      id: 'elements',
      body: 'ER図のERは、Entity（実体）とRelationship（関係）の頭文字です。データベースの表に当てはめると、四角がエンティティで表、四角の中の項目が属性で列、線が関係で外部キーになります。下の図は、講師と講座の関係です。PKは主キー、FKは外部キーを表します。SQLの結果で、講師1が講座を2つ、講師2が1つ担当していることを確かめられます。',
      figure: { caption: '講師と講座のER図。1人の講師が、0以上の講座を担当します。', entities: [instructors, courses], relations: [['one', 'zero-or-many']] },
      table: {
        headers: ['ER図での呼び方', '図での形', 'データベースでの形'],
        rows: [
          ['エンティティ', '四角', '表（テーブル）'],
          ['属性（アトリビュート）', '四角の中の項目', '列'],
          ['関係（リレーションシップ）', '線', '外部キー'],
          ['多重度（カーディナリティ）', '線の端の記号', '外部キーの列に付けるNOT NULLやUNIQUE'],
        ],
      },
      code: `SELECT i.name, COUNT(*) AS courses
FROM instructors AS i
JOIN courses AS c ON c.instructor_id = i.id
GROUP BY i.id, i.name
ORDER BY i.id;`,
      resultTable: { headers: ['name', 'courses'], rows: [['大和', '2'], ['森', '1']] },
    },
    {
      heading: '線の端の記号の読み方（IE記法・鳥の足）',
      id: 'symbols',
      body: '線の端の記号は、「反対側の1件に対して、こちら側が何件つながるか」を表します。丸は0、縦線は1、3本に分かれた鳥の足は複数です。箱に近い記号が最大の数、その隣の記号が最小の数を表します。鳥の足の隣が丸なら「0以上」、縦線なら「1以上」です。この書き方をIE記法、または鳥の足（crow\'s foot）記法と呼びます。下のSQLは、講座ごとの申し込みの数です。表計算は0件なので、講座から見た申し込みは「1以上」ではなく「0以上」になります。',
      figure: 'symbols',
      code: `SELECT c.title, COUNT(e.student_id) AS students
FROM courses AS c
LEFT JOIN enrollments AS e ON e.course_id = c.id
GROUP BY c.id, c.title
ORDER BY c.id;`,
      resultTable: { headers: ['title', 'students'], rows: [['SQL入門', '2'], ['データ分析', '1'], ['表計算', '0']] },
      links: [{ label: '0件の行も残して数える（COUNTとLEFT JOIN）', href: '/sql/count/' }],
    },
    {
      heading: '手順1・2：エンティティと属性を、文章から決める',
      id: 'find-entities',
      body: 'まず、管理したいことを文章にします。「講師が講座を担当する。受講者は、名前を登録して講座に申し込む。申し込んだ日も記録する。」この中から、1件ずつ番号を付けて区別したいものを選ぶと、エンティティになります。名前や日付のように、何かの説明になる言葉は属性です。迷ったら「1行が何を表す表か」を言えるかどうかで確かめます。coursesなら、1行が講座1つです。',
      table: {
        headers: ['文章の言葉', '分け方', '理由'],
        rows: [
          ['講師、講座、受講者', 'エンティティ', '1件ずつ区別して登録する'],
          ['名前、講座名', '属性', '講師や講座を説明する値'],
          ['担当する、申し込む', '関係', 'エンティティどうしをつなぐ動詞'],
          ['申し込んだ日', '関係の属性', '受講者と講座の組み合わせで決まる'],
        ],
      },
      code: `SELECT *
FROM courses
ORDER BY id;`,
      resultTable: { headers: ['id', 'title', 'instructor_id'], rows: [['10', 'SQL入門', '1'], ['20', 'データ分析', '1'], ['30', '表計算', '2']] },
      links: [{ label: '主キーの決め方', href: '/sql/primary-key-foreign-key/#choose-key' }],
    },
    {
      heading: '手順3・4：線の数は、両方の向きから考える',
      id: 'both-directions',
      body: '線の記号は、片方からだけ見ても決まりません。「1人の受講者は、何個の講座に申し込めるか」と「1つの講座には、何人が申し込めるか」の両方を考えます。どちらも複数なら多対多、片方だけが複数なら1対多です。下のSQLは、今のデータでの最大の数を両方の向きから調べています。どちらも2なので、受講者と講座は多対多です。最大が1だったとしても、まだ1件しか登録されていないだけかもしれません。最後は、仕事の決まりで判断します。',
      code: `SELECT '受講者1人あたりの講座' AS direction, MAX(n) AS max_count
FROM (SELECT COUNT(*) AS n FROM enrollments GROUP BY student_id) AS per_student
UNION ALL
SELECT '講座1つあたりの受講者', MAX(n)
FROM (SELECT COUNT(*) AS n FROM enrollments GROUP BY course_id) AS per_course;`,
      resultTable: { headers: ['direction', 'max_count'], rows: [['受講者1人あたりの講座', '2'], ['講座1つあたりの受講者', '2']] },
    },
    {
      heading: '1対多：「多」の側に外部キーを置く',
      id: 'one-to-many',
      body: '1人の講師が複数の講座を担当し、1つの講座の講師は1人だけなので、講師と講座は1対多です。外部キーは「多」の側、つまりcoursesに置きます。逆に講師の表へ講座の列を作ると、担当が増えるたびに列が足りなくなります。講師の側の記号が「必ず1つ」なので、instructor_idにはNOT NULLが付いています。続けて、講師を決めずに講座を追加しようとすると、エラーになります。担当がまだ決まっていない講座も登録したいときは、NOT NULLを外し、記号を「0か1」にします。',
      figure: { caption: '外部キー（FK）は、鳥の足が付いた「多」の側の表にあります。', entities: [instructors, courses], relations: [['one', 'zero-or-many']] },
      code: `INSERT INTO courses (id, title, instructor_id)
VALUES (40, '統計入門', 2);

SELECT *
FROM courses
WHERE instructor_id = 2
ORDER BY id;`,
      resultTable: { headers: ['id', 'title', 'instructor_id'], rows: [['30', '表計算', '2'], ['40', '統計入門', '2']] },
      failing: { code: "INSERT INTO courses (id, title)\nVALUES (50, '資料作成');", error: 'null value in column "instructor_id" of relation "courses" violates not-null constraint' },
    },
    {
      heading: '手順5：多対多は、中間テーブルで2本の1対多に分ける',
      id: 'many-to-many',
      body: '受講者と講座は多対多なので、どちらの表に外部キーを置いても、1行に複数の番号を入れることになってしまいます。そこで、間に申し込みの表を置きます。このような表を中間テーブルと呼びます。1行が「だれが、どの講座に」を表し、両方の主キーを外部キーとして持ちます。申し込んだ日のような、組み合わせで決まる属性も、この表に入れます。下のSQLは、中間テーブルを通して受講者名と講座名を並べています。',
      figure: { caption: '多対多を、enrollmentsをはさんだ2本の1対多に分けた形。', entities: [courses, enrollments, students], relations: [['one', 'zero-or-many'], ['zero-or-many', 'one']] },
      code: `SELECT s.name, c.title, e.enrolled_on
FROM enrollments AS e
JOIN students AS s ON s.id = e.student_id
JOIN courses AS c ON c.id = e.course_id
ORDER BY e.enrolled_on;`,
      resultTable: { headers: ['name', 'title', 'enrolled_on'], rows: [['青木', 'SQL入門', '2026-12-01'], ['青木', 'データ分析', '2026-12-02'], ['北野', 'SQL入門', '2026-12-03']] },
      links: [{ label: '2つの列を組み合わせた主キー（複合主キー）', href: '/sql/primary-key-foreign-key/#composite-key' }],
    },
    {
      heading: '1対1：外部キーにUNIQUEを付ける',
      id: 'one-to-one',
      body: '受講者1人に会員証を1枚まで発行するとき、受講者と会員証は1対1です。まだ発行していない人もいるので、会員証の側は「0か1」になります。外部キーだけでは同じ受講者を何度でも指せるので、UNIQUEを付けて1回だけにします。下の例では、受講者1と2に会員証を発行しました。続けて、受講者1に2枚目を発行しようとするとエラーになります。',
      figure: {
        caption: '受講者と会員証のER図。1人の受講者に、会員証は0か1枚です。',
        entities: [students, { name: 'member_cards', columns: [['card_no', 'PK'], ['student_id', 'FK']] }],
        relations: [['one', 'zero-or-one']],
      },
      code: `CREATE TABLE member_cards (
  card_no integer PRIMARY KEY,
  student_id integer NOT NULL UNIQUE REFERENCES students (id)
);

INSERT INTO member_cards (card_no, student_id)
VALUES (9001, 1), (9002, 2);

SELECT s.name, m.card_no
FROM students AS s
LEFT JOIN member_cards AS m ON m.student_id = s.id
ORDER BY s.id;`,
      resultTable: { headers: ['name', 'card_no'], rows: [['青木', '9001'], ['北野', '9002'], ['中央', 'NULL']] },
      failing: { code: 'INSERT INTO member_cards (card_no, student_id)\nVALUES (9003, 1);', error: 'duplicate key value violates unique constraint "member_cards_student_id_key"' },
    },
    {
      heading: '書いたER図を、CREATE TABLEに変える',
      id: 'to-create-table',
      body: '完成したER図は、決まった手順でSQLに変えられます。四角を表に、項目を列にし、PKにはPRIMARY KEY、FKにはREFERENCESを付けます。参照される表を先に作るので、線の「1」の側から順に書きます。下のSQLは、もとの4つの表をいったん削除して、図のとおりに作り直しています。最後に、できた表の外部キーを一覧にしました。図の3本の線と、3行の結果が対応しています。',
      figure: { caption: '完成したER図。線は3本で、どれも外部キーになります。', entities: [instructors, courses, enrollments, students], relations: [['one', 'zero-or-many'], ['one', 'zero-or-many'], ['zero-or-many', 'one']] },
      table: {
        headers: ['ER図の記号', 'SQLでの表し方'],
        rows: [
          ['「1」の側が、必ず1つ', '外部キーの列にNOT NULLを付ける'],
          ['「1」の側が、0か1', '外部キーの列にNULLを許す'],
          ['「多」の側が、0以上', '外部キーを付けるだけ'],
          ['「多」の側が、1以上', '外部キーだけでは表せない。登録する処理で確かめる'],
          ['1対1', '外部キーの列にUNIQUEを付ける'],
        ],
      },
      code: `DROP TABLE enrollments, students, courses, instructors;

CREATE TABLE instructors (
  id integer PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE courses (
  id integer PRIMARY KEY,
  title text NOT NULL,
  instructor_id integer NOT NULL REFERENCES instructors (id)
);
CREATE TABLE students (
  id integer PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE enrollments (
  course_id integer REFERENCES courses (id),
  student_id integer REFERENCES students (id),
  enrolled_on date NOT NULL,
  PRIMARY KEY (course_id, student_id)
);

SELECT conrelid::regclass::text AS from_table,
  confrelid::regclass::text AS to_table,
  pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE contype = 'f'
ORDER BY from_table, to_table;`,
      resultTable: { headers: ['from_table', 'to_table', 'definition'], rows: [
        ['courses', 'instructors', 'FOREIGN KEY (instructor_id) REFERENCES instructors(id)'],
        ['enrollments', 'courses', 'FOREIGN KEY (course_id) REFERENCES courses(id)'],
        ['enrollments', 'students', 'FOREIGN KEY (student_id) REFERENCES students(id)'],
      ] },
      links: [{ label: 'CREATE TABLEの書き方とデータ型', href: '/sql/create-table/' }],
    },
  ],
  mistakes: [
    {
      title: '1つの列に、複数の番号をカンマ区切りで入れる',
      body: '多対多を中間テーブルにせず、受講者の表に「10,20」のような講座番号の列を作ると、外部キーを付けられません。存在しない講座の番号が混ざっても気づけず、講座ごとの人数を数えるにも文字列を切り分けることになります。1つの組み合わせを1行にします。',
    },
    {
      title: '線だけを引いて、外部キーの列を書き忘れる',
      body: 'ER図に線があっても、どの列でつながるかが書かれていないと、表を作るときに迷います。「多」の側にFKの列を書き、その列がどの表の主キーを指すのかを確かめます。',
    },
    {
      title: '今のデータだけを見て、線の数を決める',
      body: '今は1人の講師が1講座しか担当していなくても、来月には2つになるかもしれません。1対1としてUNIQUEを付けると、2つ目の登録がエラーになります。「この先も必ず1つか」を、使う人に確かめて決めます。',
    },
  ],
  notes: [
    {
      title: '今あるデータベースから、ER図の線を調べる',
      body: '図が残っていないデータベースでも、外部キーを一覧にすれば線を引けます。from_tableが「多」の側、to_tableが「1」の側です。ただし、外部キーを付けずに作られた関係はこの結果に出ません。列名やJOINの条件からも探します。',
      code: `SELECT conrelid::regclass::text AS from_table,
  confrelid::regclass::text AS to_table
FROM pg_constraint
WHERE contype = 'f'
ORDER BY from_table, to_table;`,
    },
    {
      title: '重複がないかは、正規化で確かめる',
      body: 'ER図を書き終えたら、同じ事実が2つの表に書かれていないかを見直します。たとえば申し込みの表に講座名も入れると、講座名を変えるたびに申し込みの行も直すことになります。',
      links: [{ label: '正規化の進め方', href: '/sql/normalization/' }],
    },
  ],
  faqs: [
    { question: 'ER図は何のツールで書けばよい？', answer: '下書きは紙や表計算ソフトで十分です。文章として残したいときは、文字で図を書けるMermaidがあります。erDiagramと書いた次の行に、instructors ||--o{ courses : teaches のように書くと、1対多の線になります。||が「必ず1つ」、o{が「0以上」です。' },
    { question: 'IE記法とIDEF1X記法の違いは？', answer: '関係の表し方が違います。IE記法は鳥の足の形で「多」を表し、IDEF1X記法は黒い丸や線の種類で表します。どちらも同じ内容を表せます。複数の人で使うときは、1つの図の中で書き方をそろえます。' },
    { question: '概念モデル、論理モデル、物理モデルの違いは？', answer: '細かさが違います。概念モデルは、登場するものと関係だけを書きます。論理モデルは、主キー、外部キー、属性まで決めます。物理モデルは、列のデータ型やインデックスなど、使うデータベースに合わせた内容まで決めます。このページの図は、論理モデルにあたります。' },
    { question: '中間テーブルの主キーは、複合主キーとidのどちらがよい？', answer: '同じ組み合わせを1回だけ登録する表なら、2つの外部キーの複合主キーで足ります。同じ受講者が同じ講座に何度も申し込めるようにするときや、ほかの表から申し込みを参照するときは、専用のidを主キーにする方法もあります。重複を防ぎたい場合は、2つの列にUNIQUEも付けます。' },
    { question: 'リレーションとリレーションシップは同じ？', answer: 'もとの意味は違います。リレーションシップは表どうしの関係で、ER図の線にあたります。リレーションは、関係モデルの用語で、表そのものに近い意味です。日本語の説明では、線のことをリレーションと呼ぶ場合も多くあります。' },
  ],
  references: [
    { label: 'PostgreSQL公式：Foreign Keys', url: 'https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK', description: '1対多、中間テーブルによる多対多の表し方' },
    { label: 'PostgreSQL公式：CREATE TABLE', url: 'https://www.postgresql.org/docs/current/sql-createtable.html', description: 'PRIMARY KEY・UNIQUE・REFERENCESの構文' },
    { label: 'Mermaid公式：Entity Relationship Diagrams', url: 'https://mermaid.js.org/syntax/entityRelationshipDiagram.html', description: '鳥の足の記号と、文字でER図を書く方法' },
  ],
  related: ['primary-key-foreign-key', 'normalization', 'create-table', 'inner-join', 'left-join'],
  practiceCategory: 'er-diagram',
};
