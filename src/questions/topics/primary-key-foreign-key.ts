import { designColumns, designGradingNote, designStateQuery } from '../designState';
import { buildExerciseEntries, type Exercise } from '../exerciseEntries';

const setup = `CREATE TABLE authors (id integer PRIMARY KEY, name text NOT NULL);
INSERT INTO authors VALUES (1, '青木'), (2, '北野'), (3, '中央');
CREATE TABLE articles (id integer PRIMARY KEY, title text NOT NULL, author_id integer NOT NULL REFERENCES authors (id));
INSERT INTO articles VALUES (1, 'お知らせ', 1), (2, 'お知らせ', 2), (3, '使い方', 1);`;

const exercises: Exercise[] = [
  {
    slug: 'update-by-primary-key',
    title: '主キーで1行を指定する',
    description: 'articlesには、題名が「お知らせ」の記事が2つあります。北野さん（author_id が2）が書いた、id 2 の記事だけ、titleを「休業のお知らせ」に変えてください。採点は、実行後のarticlesを比べます。',
    starter: "UPDATE articles\nSET title = '休業のお知らせ'\nWHERE title = 'お知らせ';",
    sql: "UPDATE articles\nSET title = '休業のお知らせ'\nWHERE id = 2;",
    hint: '題名は重複しているので、題名を条件にすると2行とも変わります。主キーのidを条件にします。',
    explanation: 'idは主キーなので、同じ値の行はほかにありません。WHERE id = 2と書けば、変わるのは必ず1行以下です。初期SQLのように題名で指定すると、青木さんの記事まで変わります。',
    stateQuery: 'SELECT id, title, author_id FROM articles ORDER BY id',
    columns: ['id', 'title', 'author_id'],
    rows: [[1, 'お知らせ', 1], [2, '休業のお知らせ', 2], [3, '使い方', 1]],
  },
  {
    slug: 'choose-primary-key',
    title: 'PRIMARY KEYとUNIQUEを使い分ける',
    description: `読者の表 readers を作ってください。列は順に reader_no（integer）、email（text）、nickname（text）です。reader_noは登録時に振る番号で、変わりません。これを主キーにします。emailは必ず入力し、ほかの人と重複できませんが、あとから変更できます。nicknameは入力しなくてもよく、重複もできます。${designGradingNote}`,
    starter: 'CREATE TABLE readers (\n  reader_no integer,\n  email text PRIMARY KEY,\n  nickname text\n);',
    sql: 'CREATE TABLE readers (\n  reader_no integer PRIMARY KEY,\n  email text NOT NULL UNIQUE,\n  nickname text\n);',
    hint: '主キーは変わらない番号に付けます。emailには、未入力を防ぐ制約と、重複を防ぐ制約の2つを並べます。',
    explanation: '変わらないreader_noを主キーにすると、emailが変わっても、ほかの表からの参照はそのまま使えます。UNIQUEだけではNULLが入るので、emailにはNOT NULLも付けます。',
    stateQuery: designStateQuery('readers'),
    columns: designColumns,
    rows: [['readers', 'reader_no', 'integer', true, 'PRIMARY KEY (reader_no)'], ['readers', 'email', 'text', true, 'UNIQUE (email)'], ['readers', 'nickname', 'text', false, null]],
  },
  {
    slug: 'composite-primary-key',
    title: '複合主キー',
    description: `記事を読んだ人数を日ごとに記録する表 daily_views を作ってください。列は順に article_id（integer）、viewed_on（date）、views（integer、NULLを入れられない）です。1つの記事は毎日1行ずつ記録し、同じ記事の同じ日の行は1つだけにします。article_idとviewed_onの組み合わせを主キーにしてください。${designGradingNote}`,
    starter: 'CREATE TABLE daily_views (\n  article_id integer PRIMARY KEY,\n  viewed_on date,\n  views integer NOT NULL\n);',
    sql: 'CREATE TABLE daily_views (\n  article_id integer,\n  viewed_on date,\n  views integer NOT NULL,\n  PRIMARY KEY (article_id, viewed_on)\n);',
    hint: '列の定義をすべて書いたあとに、PRIMARY KEY (列1, 列2) と1回だけ書きます。',
    explanation: '初期SQLのようにarticle_idだけを主キーにすると、1つの記事を1日分しか記録できません。2列を組み合わせると、別の日の行を追加でき、同じ日の二重登録は防げます。主キーに含まれる2列は、自動的にNOT NULLになります。',
    stateQuery: designStateQuery('daily_views'),
    columns: designColumns,
    rows: [['daily_views', 'article_id', 'integer', true, 'PRIMARY KEY (article_id, viewed_on)'], ['daily_views', 'viewed_on', 'date', true, 'PRIMARY KEY (article_id, viewed_on)'], ['daily_views', 'views', 'integer', true, null]],
  },
  {
    slug: 'foreign-key-not-null',
    title: '外部キーとNOT NULL',
    description: `記事へのコメントの表 comments を作ってください。列は順に id（integer、主キー）、article_id（integer）、body（text、NULLを入れられない）です。article_idはarticlesのidを指す外部キーにし、記事を指さないコメントは登録できないようにします。${designGradingNote}`,
    starter: 'CREATE TABLE comments (\n  id integer PRIMARY KEY,\n  article_id integer REFERENCES articles (id),\n  body text NOT NULL\n);',
    sql: 'CREATE TABLE comments (\n  id integer PRIMARY KEY,\n  article_id integer NOT NULL REFERENCES articles (id),\n  body text NOT NULL\n);',
    hint: '外部キーだけでは、article_idにNULLを入れられます。',
    explanation: '外部キーは、値があるときに参照先の有無を調べます。NULLは「どの記事も指していない」として通るので、必ず記事を指すようにするにはNOT NULLも付けます。',
    stateQuery: designStateQuery('comments'),
    columns: designColumns,
    rows: [['comments', 'id', 'integer', true, 'PRIMARY KEY (id)'], ['comments', 'article_id', 'integer', true, 'FOREIGN KEY (article_id) REFERENCES articles(id)'], ['comments', 'body', 'text', true, null]],
  },
  {
    slug: 'on-delete-cascade',
    title: 'ON DELETE CASCADE',
    description: `記事に付ける画像の表 images を作ってください。列は順に id（integer、主キー）、article_id（integer、NULLを入れられない）、file_name（text、NULLを入れられない）です。article_idはarticlesのidを指す外部キーにし、記事を削除したら、その記事の画像の行も一緒に削除されるようにします。${designGradingNote}`,
    starter: 'CREATE TABLE images (\n  id integer PRIMARY KEY,\n  article_id integer NOT NULL REFERENCES articles (id),\n  file_name text NOT NULL\n);',
    sql: 'CREATE TABLE images (\n  id integer PRIMARY KEY,\n  article_id integer NOT NULL REFERENCES articles (id) ON DELETE CASCADE,\n  file_name text NOT NULL\n);',
    hint: 'REFERENCESの参照先の後ろに、ON DELETEと動きを書きます。',
    explanation: 'ON DELETE CASCADEを付けると、articlesの行を削除したときに、その記事を指すimagesの行も削除されます。何も書かないと、画像のある記事の削除はエラーになります。',
    stateQuery: designStateQuery('images'),
    columns: designColumns,
    rows: [['images', 'id', 'integer', true, 'PRIMARY KEY (id)'], ['images', 'article_id', 'integer', true, 'FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE'], ['images', 'file_name', 'text', true, null]],
  },
  {
    slug: 'delete-referenced-row',
    title: '参照されている行を削除する順番',
    description: '退会した北野さん（authorsの id 2）と、北野さんが書いた記事をすべて削除してください。articlesのauthor_idは、authorsのidを指す外部キーです。初期SQLは、このままではエラーになります。採点は、実行後に残ったauthorsとarticlesの行を比べます。',
    starter: 'DELETE FROM authors\nWHERE id = 2;',
    sql: 'DELETE FROM articles\nWHERE author_id = 2;\n\nDELETE FROM authors\nWHERE id = 2;',
    hint: '参照している側（articles）の行を先に削除します。DELETEを2つ、セミコロンで区切って書きます。',
    explanation: '記事が残っている筆者を先に消そうとすると、外部キー制約のエラーになります。北野さんの記事を消すと、id 2を指す行がなくなるので、筆者も削除できます。',
    stateQuery: "SELECT 'articles' AS table_name, id, title AS value FROM articles UNION ALL SELECT 'authors', id, name FROM authors ORDER BY table_name, id",
    columns: ['table_name', 'id', 'value'],
    rows: [['articles', 1, 'お知らせ'], ['articles', 3, '使い方'], ['authors', 1, '青木'], ['authors', 3, '中央']],
  },
  {
    slug: 'series-and-parts',
    title: '2つの表を主キーと外部キーでつなぐ',
    review: 'chapter review',
    description: `連載と、その回を管理する2つの表を作ってください。${designGradingNote}`,
    requirements: [
      '連載の表 series の列は、id（integer、主キー）、title（text、必須）、author_id（integer）の順にする',
      'series.author_id は authors の id を指す。筆者が決まっていない連載も登録できる。筆者を削除したら、連載は残してNULLにする',
      '回の表 parts の列は、series_id（integer）、part_no（integer）、body（text、必須）の順にする',
      'parts の主キーは、series_id と part_no の組み合わせにする',
      'parts.series_id は series の id を指す。連載を削除したら、その回も一緒に削除する',
    ],
    starter: 'CREATE TABLE series (\n  \n);\n\nCREATE TABLE parts (\n  \n);',
    sql: 'CREATE TABLE series (\n  id integer PRIMARY KEY,\n  title text NOT NULL,\n  author_id integer REFERENCES authors (id) ON DELETE SET NULL\n);\n\nCREATE TABLE parts (\n  series_id integer REFERENCES series (id) ON DELETE CASCADE,\n  part_no integer,\n  body text NOT NULL,\n  PRIMARY KEY (series_id, part_no)\n);',
    hint: '参照されるseriesを先に作ります。行を残して参照だけを外すのはON DELETE SET NULL、一緒に消すのはON DELETE CASCADEです。',
    explanation: '筆者がいなくなっても連載は残したいので、author_idはNULLを許し、SET NULLにします。回は連載がなければ意味を持たないので、CASCADEにします。series_idは、複合主キーの一部であり、外部キーでもあります。',
    stateQuery: designStateQuery('parts', 'series'),
    columns: designColumns,
    rows: [
      ['parts', 'series_id', 'integer', true, 'FOREIGN KEY (series_id) REFERENCES series(id) ON DELETE CASCADE, PRIMARY KEY (series_id, part_no)'],
      ['parts', 'part_no', 'integer', true, 'PRIMARY KEY (series_id, part_no)'],
      ['parts', 'body', 'text', true, null],
      ['series', 'id', 'integer', true, 'PRIMARY KEY (id)'],
      ['series', 'title', 'text', true, null],
      ['series', 'author_id', 'integer', false, 'FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE SET NULL'],
    ],
  },
  {
    slug: 'repair-orphan-rows',
    title: '行き先のないデータを直して、外部キーを付ける',
    review: 'cumulative review',
    setup: `CREATE TABLE shops (code text, name text NOT NULL);
INSERT INTO shops VALUES ('T01', '東京店'), ('O01', '大阪店'), ('N01', '名古屋店');
CREATE TABLE sales (id integer PRIMARY KEY, shop_code text, amount integer NOT NULL);
INSERT INTO sales VALUES (1, 'T01', 5000), (2, 'O01', 3000), (3, 'X99', 800), (4, NULL, 1200), (5, 'T01', 700);`,
    description: '制約を付けずに作られた2つの表があります。salesのshop_codeには、shopsにない店のコードが混ざっています。データを直してから、主キーと外部キーを付けてください。採点は、2つの表の列に付いた制約と、値の入ったsalesの行を比べます。',
    requirements: [
      'shops.code を主キーにする',
      'shopsにないコードが入っている売上は、行を消さずに shop_code を NULL に変える',
      'もともと shop_code が NULL の売上は、そのまま残す',
      'sales.shop_code を、shops の code を指す外部キーにする。ON DELETE は指定しない',
    ],
    starter: 'ALTER TABLE sales\nADD FOREIGN KEY (shop_code) REFERENCES shops (code);',
    sql: 'ALTER TABLE shops\nADD PRIMARY KEY (code);\n\nUPDATE sales\nSET shop_code = NULL\nWHERE shop_code NOT IN (SELECT code FROM shops);\n\nALTER TABLE sales\nADD FOREIGN KEY (shop_code) REFERENCES shops (code);',
    hint: '参照先に主キーを付ける、合わない値をNULLにする、外部キーを付ける、の順に進めます。',
    explanation: '外部キーの参照先には、主キーかUNIQUEが必要です。行き先のないX99が残っていると外部キーを付けられないので、先にNULLへ変えます。codeは主キーにした時点でNULLがなくなるので、NOT INの中にNULLが混ざる心配もありません。NULLの行は外部キーに違反しません。',
    stateQuery: "SELECT 'shops.code' AS item, (SELECT string_agg(pg_get_constraintdef(oid), ', ') FROM pg_constraint WHERE conrelid = 'shops'::regclass AND contype IN ('p', 'u', 'f')) AS value UNION ALL SELECT 'sales.shop_code', (SELECT string_agg(pg_get_constraintdef(oid), ', ') FROM pg_constraint WHERE conrelid = 'sales'::regclass AND contype = 'f') UNION ALL SELECT * FROM (SELECT 'sales ' || id || '（' || amount || '円）', shop_code FROM sales ORDER BY id) AS s",
    columns: ['item', 'value'],
    rows: [['shops.code', 'PRIMARY KEY (code)'], ['sales.shop_code', 'FOREIGN KEY (shop_code) REFERENCES shops(code)'], ['sales 1（5000円）', 'T01'], ['sales 2（3000円）', 'O01'], ['sales 3（800円）', null], ['sales 4（1200円）', null], ['sales 5（700円）', 'T01']],
  },
];

export const entries = buildExerciseEntries({ category: 'primary-key-foreign-key', tags: ['主キー', '外部キー', 'データベース設計'], setup, exercises });
