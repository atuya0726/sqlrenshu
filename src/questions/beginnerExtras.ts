import type { QuestionCategory, QuestionCore, QuestionTranslation } from '@/lib/types';
import { buildExerciseEntries, type Exercise } from './exerciseEntries';

type Entry = { core: QuestionCore; translations: { ja: QuestionTranslation } };

// 公開済みのカテゴリの途中に足す初級の問題。
// 既存の問題のURL（id）を変えないため、idは末尾の続き番号にし、並ぶ位置は after（この問題の直後）で決める。
type Extra = { category: QuestionCategory; after: string; tags: string[]; setup: string; stateQuery?: string; exercises: (Exercise & { number: number })[] };

// 境界の値（1800円、2025-12-01、在庫3）と在庫0の本を入れ、条件の取り違えで結果が変わるようにしてある。
const books = `CREATE TABLE books (id integer PRIMARY KEY, title text NOT NULL, author text NOT NULL, genre text NOT NULL, price integer NOT NULL, stock integer NOT NULL, published_on date NOT NULL);
INSERT INTO books VALUES
  (1,'夜の図書室','青木','小説',1600,3,'2024-05-10'),
  (2,'星を数える','北野','小説',1200,0,'2025-11-01'),
  (3,'家庭料理の基本','中央','実用',1800,5,'2023-03-20'),
  (4,'旅の写真','大和','写真',2400,1,'2026-02-14'),
  (5,'冬の献立','中央','実用',1400,6,'2025-12-01'),
  (6,'海辺の町','青木','小説',1600,2,'2026-02-14'),
  (7,'庭づくり入門','江川','実用',1800,4,'2024-05-10');`;
const bookColumns = ['id', 'title', 'author', 'genre', 'price', 'stock', 'published_on'];
const library = [1, '夜の図書室', '青木', '小説', 1600, 3, '2024-05-10'];
const stars = [2, '星を数える', '北野', '小説', 1200, 0, '2025-11-01'];
const cooking = [3, '家庭料理の基本', '中央', '実用', 1800, 5, '2023-03-20'];
const photos = [4, '旅の写真', '大和', '写真', 2400, 1, '2026-02-14'];
const winter = [5, '冬の献立', '中央', '実用', 1400, 6, '2025-12-01'];
const seaside = [6, '海辺の町', '青木', '小説', 1600, 2, '2026-02-14'];
const garden = [7, '庭づくり入門', '江川', '実用', 1800, 4, '2024-05-10'];

// 田中さんは1冊も借りていない。
const loans = `${books}
CREATE TABLE members (id integer PRIMARY KEY, name text NOT NULL);
INSERT INTO members VALUES (1,'佐藤'),(2,'鈴木'),(3,'高橋'),(4,'田中');
CREATE TABLE loans (id integer PRIMARY KEY, member_id integer NOT NULL REFERENCES members(id), book_id integer NOT NULL REFERENCES books(id), loaned_on date NOT NULL, returned_on date);
INSERT INTO loans VALUES
  (1,1,1,'2026-11-02','2026-11-10'),
  (2,1,3,'2026-11-20',NULL),
  (3,2,1,'2026-11-15','2026-11-29'),
  (4,3,4,'2026-12-01',NULL),
  (5,2,6,'2026-12-05',NULL);`;

const likeProducts = `CREATE TABLE products (id integer PRIMARY KEY, name text NOT NULL, code text NOT NULL, price integer NOT NULL);
INSERT INTO products VALUES
  (1,'ボールペン黒','PEN-BK',120),
  (2,'ボールペン赤','PEN-RD',120),
  (3,'ノートA5','NOTE-A5',300),
  (4,'ノートB5','NOTE-B5',350),
  (5,'蛍光ペン','pen-yl',150),
  (6,'割引券（10%）','SALE_10',500),
  (7,'割引券（10円）','SALE-10',100);`;
const likeColumns = ['id', 'name', 'code', 'price'];

const products = `CREATE TABLE products (id integer PRIMARY KEY, name text NOT NULL, price integer NOT NULL, stock integer NOT NULL DEFAULT 0);
INSERT INTO products VALUES (1,'ノート',200,50),(2,'ペン',120,100),(3,'消しゴム',80,0),(4,'定規',150,30),(5,'付箋',100,0);`;
const productColumns = ['id', 'name', 'price', 'stock'];

const memoProducts = `CREATE TABLE products (id integer PRIMARY KEY, name text NOT NULL, price integer NOT NULL, stock integer NOT NULL DEFAULT 0, memo text);
INSERT INTO products VALUES (1,'ノート',200,50,'入荷待ち'),(2,'ペン',120,100,NULL),(3,'消しゴム',80,0,'入荷待ち'),(4,'定規',150,30,NULL);`;
const memoColumns = [...productColumns, 'memo'];
const memoNote = [1, 'ノート', 200, 50, '入荷待ち'];
const memoPen = [2, 'ペン', 120, 100, null];
const memoEraser = [3, '消しゴム', 80, 0, '入荷待ち'];
const memoRuler = [4, '定規', 150, 30, null];

const datedProducts = `CREATE TABLE products (id integer PRIMARY KEY, name text NOT NULL, price integer NOT NULL, released_on date);
INSERT INTO products VALUES (1,'ノート',200,'2025-04-01'),(2,'ペン',120,'2025-10-15');`;

const stateQuery = 'SELECT * FROM products ORDER BY id';

const extras: Extra[] = [
  {
    category: 'select', after: 'select-04', tags: ['SELECT'], setup: books,
    exercises: [
      {
        number: 7, slug: 'multiply-two-columns', title: '列どうしの計算', level: 2,
        description: '本の表（books）から、題名（title）と、価格（price）に在庫数（stock）を掛けた在庫金額を取得してください。在庫金額の列名はstock_valueとします。行順は問いません。',
        sql: 'SELECT title, price * stock AS stock_value\nFROM books;',
        starter: 'SELECT title, price\nFROM books;',
        columns: ['title', 'stock_value'],
        rows: [['夜の図書室', 4800], ['星を数える', 0], ['家庭料理の基本', 9000], ['旅の写真', 2400], ['冬の献立', 8400], ['海辺の町', 3200], ['庭づくり入門', 7200]],
        hint: '計算式には、数値だけでなく列名も書けます。掛け算は*です。',
        explanation: 'price * stockは、行ごとにその行の価格と在庫数を掛けます。星を数えるは在庫が0なので、在庫金額も0です。ASを付けないと、PostgreSQLでは計算した列の名前が?column?になります。',
      },
      {
        number: 8, slug: 'parentheses-in-expression', title: '計算式とカッコ', level: 2,
        description: 'どの本も1冊100円引きにして、在庫をすべて売ったときの金額を求めてください。題名（title）と、その金額をsale_totalという列名で取得します。初期SQLは計算の順番が違うので、修正してください。行順は問いません。',
        sql: 'SELECT title, (price - 100) * stock AS sale_total\nFROM books;',
        starter: 'SELECT title, price - 100 * stock AS sale_total\nFROM books;',
        columns: ['title', 'sale_total'],
        rows: [['夜の図書室', 4500], ['星を数える', 0], ['家庭料理の基本', 8500], ['旅の写真', 2300], ['冬の献立', 7800], ['海辺の町', 3000], ['庭づくり入門', 6800]],
        hint: '掛け算は引き算より先に計算されます。先に計算したい部分をカッコで囲みます。',
        explanation: 'カッコを付けると、1冊の値引き後の価格を出してから在庫数を掛けます。カッコがないと100 * stockが先に計算されます。夜の図書室なら1600 - 300で1300になり、正しい4500になりません。',
      },
    ],
  },
  {
    category: 'select', after: 'select-05', tags: ['SELECT', 'DISTINCT'], setup: books,
    exercises: [
      {
        number: 9, slug: 'distinct-two-columns', title: '複数列のDISTINCT', level: 2,
        description: '本の表（books）から、ジャンル（genre）と著者（author）の組み合わせを、重複を除いてこの列順で取得してください。行順は問いません。',
        sql: 'SELECT DISTINCT genre, author\nFROM books;',
        starter: 'SELECT genre, author\nFROM books;',
        columns: ['genre', 'author'],
        rows: [['小説', '青木'], ['小説', '北野'], ['実用', '中央'], ['写真', '大和'], ['実用', '江川']],
        hint: 'DISTINCTはSELECTの直後に1回だけ書き、その後ろに列を並べます。',
        explanation: '7冊のうち、小説の青木さんと実用の中央さんが2冊ずつあるので、組み合わせは5行になります。DISTINCTは後ろに並べた列すべての組み合わせを比べるため、小説や実用という値そのものは何度か出てきます。',
      },
    ],
  },
  {
    category: 'order-by', after: 'order-by-01', tags: ['ORDER BY'], setup: books,
    exercises: [
      {
        number: 7, slug: 'stock-descending', title: 'DESC', level: 1, ordered: true,
        description: '本の表（books）の全列を、在庫数（stock）の多い順に取得してください。',
        sql: 'SELECT *\nFROM books\nORDER BY stock DESC;',
        starter: 'SELECT *\nFROM books\nORDER BY stock;',
        columns: bookColumns, rows: [winter, cooking, garden, library, seaside, photos, stars],
        hint: '大きい値から並べるときは、列名の後ろにDESCを付けます。',
        explanation: '在庫6冊の冬の献立から、0冊の星を数えるまで順に並びます。DESCを書かないと昇順（ASC）になり、在庫の少ない順に並びます。',
      },
    ],
  },
  {
    category: 'order-by', after: 'order-by-04', tags: ['ORDER BY'], setup: books,
    exercises: [
      {
        number: 8, slug: 'limit-one-cheapest', title: 'ORDER BYとLIMIT 1', level: 2, ordered: true,
        description: '本の表（books）から、価格（price）がいちばん安い本を1冊だけ、全列で取得してください。',
        sql: 'SELECT *\nFROM books\nORDER BY price ASC\nLIMIT 1;',
        starter: 'SELECT *\nFROM books\nLIMIT 1;',
        columns: bookColumns, rows: [stars],
        hint: '先に安い順に並べてから、先頭の1行だけを残します。',
        explanation: '安い順に並べると、1200円の星を数えるが先頭に来ます。ORDER BYのないLIMIT 1は、どの行が返るか決まっていません。いちばん安い本が2冊あるときも、この書き方では1冊しか返らない点に注意します。',
      },
      {
        number: 9, slug: 'order-by-expression', title: '計算式で並べ替える', level: 2, ordered: true,
        description: '本の表（books）の全列を、在庫金額（priceとstockを掛けた値）の大きい順に取得してください。在庫金額の列は表示しません。',
        sql: 'SELECT *\nFROM books\nORDER BY price * stock DESC;',
        starter: 'SELECT *\nFROM books\nORDER BY price DESC;',
        columns: bookColumns, rows: [cooking, winter, garden, library, seaside, photos, stars],
        hint: 'ORDER BYの後ろには、列名の代わりに計算式も書けます。',
        explanation: '在庫金額は、家庭料理の基本が9000円、冬の献立が8400円、庭づくり入門が7200円と続きます。価格がいちばん高い旅の写真は、在庫が1冊なので後ろから2番目です。並べ替えに使う式は、SELECTに書かなくてもかまいません。',
      },
    ],
  },
  {
    category: 'where', after: 'where-01', tags: ['WHERE'], setup: books,
    exercises: [
      {
        number: 9, slug: 'greater-than-or-equal', title: '>=で絞り込む', level: 1,
        description: '本の表（books）から、価格（price）が1800円以上の本の全列を取得してください。行順は問いません。',
        sql: 'SELECT *\nFROM books\nWHERE price >= 1800;',
        starter: 'SELECT *\nFROM books\nWHERE price > 1800;',
        columns: bookColumns, rows: [cooking, photos, garden],
        hint: '「以上」はその値を含みます。「より大きい」の>とは結果が変わります。',
        explanation: '1800円ちょうどの2冊と、2400円の旅の写真が残ります。price > 1800だと1800円の2冊が落ちて、旅の写真だけになります。数値はシングルクォートで囲まずに書きます。',
      },
      {
        number: 10, slug: 'not-equal', title: '<>で除く', level: 1,
        description: '本の表（books）から、ジャンル（genre）が「小説」ではない本の全列を取得してください。行順は問いません。',
        sql: "SELECT *\nFROM books\nWHERE genre <> '小説';",
        starter: "SELECT *\nFROM books\nWHERE genre = '小説';",
        columns: bookColumns, rows: [cooking, photos, winter, garden],
        hint: '「等しくない」は<>と書きます。',
        explanation: '小説の3冊を除いた4冊です。PostgreSQLでは!=と書いても同じ意味になりますが、標準SQLの書き方は<>です。',
      },
    ],
  },
  {
    category: 'where', after: 'where-02', tags: ['WHERE'], setup: books,
    exercises: [
      {
        number: 11, slug: 'or-condition', title: 'OR', level: 1,
        description: '本の表（books）から、ジャンル（genre）が「写真」の本と、在庫数（stock）が0の本の全列を取得してください。どちらか片方に当てはまれば対象です。行順は問いません。',
        sql: "SELECT *\nFROM books\nWHERE genre = '写真' OR stock = 0;",
        starter: "SELECT *\nFROM books\nWHERE genre = '写真' AND stock = 0;",
        columns: bookColumns, rows: [stars, photos],
        hint: 'どちらか一方でも満たせばよい条件は、ORでつなぎます。',
        explanation: '写真の本である旅の写真と、在庫が0の星を数えるの2冊です。日本語では「写真の本と在庫0の本」と言いますが、ANDでつなぐと両方を同時に満たす本を探すことになり、0行になります。',
      },
    ],
  },
  {
    category: 'where', after: 'where-04', tags: ['WHERE'], setup: books,
    exercises: [
      {
        number: 12, slug: 'not-in-list', title: 'NOT IN', level: 2,
        description: '本の表（books）から、ジャンル（genre）が「小説」でも「写真」でもない本の全列を取得してください。行順は問いません。',
        sql: "SELECT *\nFROM books\nWHERE genre NOT IN ('小説', '写真');",
        starter: "SELECT *\nFROM books\nWHERE genre IN ('小説', '写真');",
        columns: bookColumns, rows: [cooking, winter, garden],
        hint: 'INの前にNOTを付けると、候補のどれとも一致しない行が残ります。',
        explanation: "残るのは実用の3冊です。genre <> '小説' AND genre <> '写真'と書いても同じ結果になります。このANDをORに変えると、どの本も片方の条件は満たすので、7冊すべてが残ります。",
      },
    ],
  },
  {
    category: 'where', after: 'where-06', tags: ['WHERE'], setup: books,
    exercises: [
      {
        number: 13, slug: 'date-comparison', title: '日付の比較', level: 2,
        description: '本の表（books）から、発売日（published_on）が2025年12月1日以降の本の全列を取得してください。12月1日も含みます。行順は問いません。',
        sql: "SELECT *\nFROM books\nWHERE published_on >= '2025-12-01';",
        starter: "SELECT *\nFROM books\nWHERE published_on > '2025-12-01';",
        columns: bookColumns, rows: [photos, winter, seaside],
        hint: "日付は'2025-12-01'のようにシングルクォートで囲み、数値と同じ比較演算子を使います。",
        explanation: '12月1日に発売した冬の献立と、2026年2月14日に発売した2冊です。日付は新しいほど大きい値として比べるので、「以降」は>=になります。>だと12月1日の本が落ちます。',
      },
      {
        number: 14, slug: 'expression-in-where', title: '計算式で絞り込む', level: 2,
        description: '本の表（books）から、在庫金額（priceとstockを掛けた値）が4800円以上の本の全列を取得してください。行順は問いません。',
        sql: 'SELECT *\nFROM books\nWHERE price * stock >= 4800;',
        starter: 'SELECT *\nFROM books\nWHERE price >= 4800;',
        columns: bookColumns, rows: [library, cooking, winter, garden],
        hint: 'WHEREの条件にも計算式を書けます。',
        explanation: '4800円ちょうどの夜の図書室を含む4冊です。SELECTで付けた別名はWHEREでは使えないので、条件には計算式をそのまま書きます。',
      },
    ],
  },
  {
    category: 'like', after: 'like-02', tags: ['LIKE'], setup: likeProducts,
    exercises: [
      {
        number: 7, slug: 'suffix-match', title: 'LIKE・後方一致', level: 2,
        description: '商品名（name）が「ペン」で終わる商品の全列を取得してください。行順は問いません。',
        sql: "SELECT *\nFROM products\nWHERE name LIKE '%ペン';",
        starter: "SELECT *\nFROM products\nWHERE name LIKE '%ペン%';",
        columns: likeColumns, rows: [[5, '蛍光ペン', 'pen-yl', 150]],
        hint: '前は何文字でもよく、最後が「ペン」と決まっています。%を付けるのは片側だけです。',
        explanation: '蛍光ペンの1行だけです。後ろにも%を付けると、ペンの後ろに「黒」や「赤」が続くボールペン2種も一致します。',
      },
      {
        number: 8, slug: 'not-like', title: 'NOT LIKE', level: 2,
        description: '商品名（name）が「割引券」で始まらない商品の全列を取得してください。行順は問いません。',
        sql: "SELECT *\nFROM products\nWHERE name NOT LIKE '割引券%';",
        starter: "SELECT *\nFROM products\nWHERE name LIKE '割引券%';",
        columns: likeColumns,
        rows: [[1, 'ボールペン黒', 'PEN-BK', 120], [2, 'ボールペン赤', 'PEN-RD', 120], [3, 'ノートA5', 'NOTE-A5', 300], [4, 'ノートB5', 'NOTE-B5', 350], [5, '蛍光ペン', 'pen-yl', 150]],
        hint: 'LIKEの前にNOTを付けると、パターンに合わない行が残ります。',
        explanation: '割引券の2行を除いた5行です。%を忘れてNOT LIKE \'割引券\'と書くと、名前がちょうど「割引券」の商品だけを除く条件になり、7行すべてが残ります。',
      },
    ],
  },
  {
    category: 'group-by', after: 'group-by-05', tags: ['group-by'], setup: books,
    exercises: [
      {
        number: 13, slug: 'aggregate-whole-table', title: 'GROUP BYなしの集計', level: 2,
        description: '本の表（books）全体について、本の種類の数と在庫数の合計を、COUNT(*)、SUM(stock)の順に1行で取得してください。',
        sql: 'SELECT COUNT(*), SUM(stock)\nFROM books;',
        starter: 'SELECT COUNT(*), SUM(stock)\nFROM books\nGROUP BY genre;',
        columns: ['count', 'sum'], rows: [[7, 21]],
        hint: '表全体を1つのまとまりとして集計するときは、GROUP BYを書きません。',
        explanation: 'GROUP BYを書かないと、表の全行が1つのグループになり、結果は1行です。COUNT(*)は行の数なので7、SUM(stock)は在庫数を足した21です。GROUP BY genreがあると、ジャンルごとの3行に分かれます。',
      },
      {
        number: 14, slug: 'count-with-where', title: 'WHERE・COUNT(*)', level: 2,
        description: '本の表（books）のうち、在庫数（stock）が3以上の本が何種類あるかを、COUNT(*)で1行取得してください。',
        sql: 'SELECT COUNT(*)\nFROM books\nWHERE stock >= 3;',
        starter: 'SELECT COUNT(*)\nFROM books;',
        columns: ['count'], rows: [[4]],
        hint: 'WHEREで行を絞ると、残った行だけをCOUNT(*)が数えます。',
        explanation: '在庫が3、5、6、4の4種類です。WHEREは集計より先に働くので、COUNT(*)が数えるのは条件に合う行だけです。',
      },
      {
        number: 15, slug: 'sum-of-expression', title: 'SUMと計算式', level: 2,
        description: '本の表（books）から、ジャンルごとの在庫金額の合計を求めてください。在庫金額はpriceとstockを掛けた値です。genre、合計の順に取得し、別名は付けません。行順は問いません。',
        sql: 'SELECT genre, SUM(price * stock)\nFROM books\nGROUP BY genre;',
        starter: 'SELECT genre, SUM(price) * SUM(stock) AS sum\nFROM books\nGROUP BY genre;',
        columns: ['genre', 'sum'], rows: [['小説', 8000], ['実用', 24600], ['写真', 2400]],
        hint: '1冊ごとの在庫金額を先に計算し、それを足します。計算式はSUMのカッコの中に書けます。',
        explanation: '小説は4800 + 0 + 3200で8000円です。価格の合計と在庫数の合計を掛けると、小説は4400 * 5で22000円になり、正しい金額になりません。',
      },
    ],
  },
  {
    category: 'join', after: 'join-02', tags: ['join'], setup: loans,
    exercises: [
      {
        number: 9, slug: 'join-with-where', title: 'JOIN・WHERE', level: 2,
        description: '図書の貸出（loans）のうち、まだ返却されていない（returned_onがNULLの）ものについて、貸出id、会員名（membersのname）、貸出日（loaned_on）をこの順で取得してください。行順は問いません。',
        sql: 'SELECT l.id, m.name, l.loaned_on\nFROM loans l\nJOIN members m ON m.id = l.member_id\nWHERE l.returned_on IS NULL;',
        starter: 'SELECT l.id, m.name, l.loaned_on\nFROM loans l\nJOIN members m ON m.id = l.member_id;',
        columns: ['id', 'name', 'loaned_on'], rows: [[2, '佐藤', '2026-11-20'], [4, '高橋', '2026-12-01'], [5, '鈴木', '2026-12-05']],
        hint: '2つの表を結ぶ条件はON、残す行の条件はWHEREに書きます。',
        explanation: '貸出5件に会員名を付けてから、返却日がNULLの3件を残します。WHEREはJOINとONの後ろに書きます。',
      },
      {
        number: 10, slug: 'join-with-group-by', title: 'JOIN・GROUP BY', level: 2,
        description: '会員ごとの貸出件数を求めてください。会員id、会員名、COUNT(*)の順に取得し、1冊も借りていない会員は含めません。行順は問いません。',
        sql: 'SELECT m.id, m.name, COUNT(*)\nFROM members m\nJOIN loans l ON l.member_id = m.id\nGROUP BY m.id, m.name;',
        starter: 'SELECT m.id, m.name, COUNT(*)\nFROM members m\nLEFT JOIN loans l ON l.member_id = m.id\nGROUP BY m.id, m.name;',
        columns: ['id', 'name', 'count'], rows: [[1, '佐藤', 2], [2, '鈴木', 2], [3, '高橋', 1]],
        hint: 'JOINで会員と貸出を結んでから、会員ごとに行をまとめます。',
        explanation: 'JOINの結果は貸出1件につき1行なので、会員ごとに数えると貸出件数になります。LEFT JOINに変えると、貸出のない田中さんも1行残ります。その行もCOUNT(*)が数えるため、0件のはずが1件と表示されます。',
      },
      {
        number: 11, slug: 'join-three-tables', title: '3つの表のJOIN', level: 2,
        description: 'すべての貸出について、貸出id（loansのid）、会員名（membersのname）、本の題名（booksのtitle）をこの順で取得してください。行順は問いません。',
        sql: 'SELECT l.id, m.name, b.title\nFROM loans l\nJOIN members m ON m.id = l.member_id\nJOIN books b ON b.id = l.book_id;',
        starter: 'SELECT l.id, m.name\nFROM loans l\nJOIN members m ON m.id = l.member_id;',
        columns: ['id', 'name', 'title'],
        rows: [[1, '佐藤', '夜の図書室'], [2, '佐藤', '家庭料理の基本'], [3, '鈴木', '夜の図書室'], [4, '高橋', '旅の写真'], [5, '鈴木', '海辺の町']],
        hint: '1つ目のJOINの後ろに、もう1つJOINとONを続けて書きます。',
        explanation: 'loansが会員のidと本のidの両方を持っているので、membersともbooksとも結べます。JOINを1つ書くたびに、その表を結ぶONも1つ書きます。',
      },
    ],
  },
  {
    category: 'insert', after: 'insert-02', tags: ['INSERT'], setup: memoProducts, stateQuery,
    exercises: [
      {
        number: 7, slug: 'insert-null', title: 'INSERT・NULL', level: 2,
        description: 'productsに、id 5、名前「付箋」、価格100、在庫20の商品を追加してください。メモ（memo）はまだ決まっていないので、NULLを入れます。初期SQLには間違いがあります。',
        sql: "INSERT INTO products (id, name, price, stock, memo)\nVALUES (5, '付箋', 100, 20, NULL);",
        starter: "INSERT INTO products (id, name, price, stock, memo)\nVALUES (5, '付箋', 100, 20, 'NULL');",
        columns: memoColumns, rows: [memoNote, memoPen, memoEraser, memoRuler, [5, '付箋', 100, 20, null]],
        hint: 'NULLは文字列ではないので、シングルクォートで囲みません。',
        explanation: "'NULL'と囲むと、NULLという4文字の文字列が入ります。その行は、IS NULLで探しても見つかりません。この表のmemoには既定値がないので、列名のリストからmemoを外しても同じ結果になります。",
      },
      {
        number: 8, slug: 'insert-date', title: 'INSERT・日付', level: 2, setup: datedProducts,
        description: 'productsに、id 3、名前「手帳」、価格900、発売日（released_on）が2027年1月15日の商品を追加してください。初期SQLには間違いがあります。',
        sql: "INSERT INTO products (id, name, price, released_on)\nVALUES (3, '手帳', 900, '2027-01-15');",
        starter: "INSERT INTO products (id, name, price, released_on)\nVALUES (3, '手帳', 900, 2027-01-15);",
        columns: ['id', 'name', 'price', 'released_on'],
        rows: [[1, 'ノート', 200, '2025-04-01'], [2, 'ペン', 120, '2025-10-15'], [3, '手帳', 900, '2027-01-15']],
        hint: '日付は、文字列と同じようにシングルクォートで囲みます。',
        explanation: '囲まずに2027-01-15と書くと、2027から1と15を引く計算になります。結果は2011という整数なので、日付の列には入れられず、エラーになります。',
      },
    ],
  },
  {
    category: 'update', after: 'update-04', tags: ['UPDATE'], setup: products, stateQuery,
    exercises: [
      {
        number: 7, slug: 'update-in-list', title: 'UPDATE・IN', level: 2,
        description: 'productsのid 2（ペン）とid 4（定規）の在庫を、それぞれ現在の値から10増やしてください。1つのUPDATE文で更新します。',
        sql: 'UPDATE products\nSET stock = stock + 10\nWHERE id IN (2, 4);',
        starter: 'UPDATE products\nSET stock = stock + 10\nWHERE id = 2;',
        columns: productColumns, rows: [[1, 'ノート', 200, 50], [2, 'ペン', 120, 110], [3, '消しゴム', 80, 0], [4, '定規', 150, 40], [5, '付箋', 100, 0]],
        hint: '更新する行を、WHEREのINに並べて選びます。',
        explanation: 'ペンは110、定規は40になります。stock + 10は行ごとに計算されるので、元の在庫が違う商品もまとめて更新できます。',
      },
      {
        number: 8, slug: 'update-set-null', title: 'UPDATE・NULLにする', level: 2, setup: memoProducts,
        description: 'productsのid 1（ノート）が入荷したので、メモ（memo）をNULLに戻してください。空文字ではなくNULLにします。',
        sql: 'UPDATE products\nSET memo = NULL\nWHERE id = 1;',
        starter: "UPDATE products\nSET memo = ''\nWHERE id = 1;",
        columns: memoColumns, rows: [[1, 'ノート', 200, 50, null], memoPen, memoEraser, memoRuler],
        hint: 'SETでは、NULLを入れるときも=を使います。',
        explanation: 'ノートのメモだけがNULLになります。値を入れるSETではmemo = NULLと書き、NULLの行を探すWHEREではmemo IS NULLと書きます。空文字を入れた行は、IS NULLでは見つかりません。',
      },
    ],
  },
  {
    category: 'delete', after: 'delete-02', tags: ['DELETE'], setup: products, stateQuery,
    exercises: [
      {
        number: 7, slug: 'delete-less-than-or-equal', title: 'DELETE・<=', level: 2,
        description: 'productsのうち、価格が100円以下の商品をすべて削除してください。100円ちょうどの商品も削除します。',
        sql: 'DELETE FROM products\nWHERE price <= 100;',
        starter: 'DELETE FROM products\nWHERE price < 100;',
        columns: productColumns, rows: [[1, 'ノート', 200, 50], [2, 'ペン', 120, 100], [4, '定規', 150, 30]],
        hint: '「以下」はその値を含むので、<=を使います。',
        explanation: '80円の消しゴムと100円の付箋が消えます。price < 100だと付箋が残ります。先に同じ条件でSELECTを実行すると、消える行を確かめられます。',
      },
      {
        number: 8, slug: 'delete-is-null', title: 'DELETE・IS NULL', level: 2, setup: memoProducts,
        description: 'productsのうち、メモ（memo）がNULLの商品をすべて削除してください。',
        sql: 'DELETE FROM products\nWHERE memo IS NULL;',
        starter: 'DELETE FROM products\nWHERE memo = NULL;',
        columns: memoColumns, rows: [memoNote, memoEraser],
        hint: 'NULLかどうかは、=ではなくIS NULLで調べます。',
        explanation: 'ペンと定規の2行が消えます。memo = NULLはどの行でもtrueにならないので、エラーは出ませんが、1行も削除されません。',
      },
    ],
  },
];

/** 初級の追加問題を、指定した既存の問題の直後に差し込む。 */
export function withBeginnerExtras(entries: Entry[]): Entry[] {
  const following = new Map(extras.map((extra) => [extra.after, buildExerciseEntries(extra)]));
  const ids = new Set(entries.map((entry) => entry.core.id));
  for (const after of following.keys()) if (!ids.has(after)) throw new Error(`追加する位置の問題が見つかりません: ${after}`);
  return entries.flatMap((entry) => [entry, ...(following.get(entry.core.id) ?? [])]);
}
