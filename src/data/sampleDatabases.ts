// SQL実行環境（/playground/）で切り替えるサンプルデータと例文。
// 手元のデータベースへ写して使えるように、表の定義は標準的な型だけで書く。全SQLは sampleDatabases.test.ts で実行する。

export type SampleSlug = 'shop' | 'company' | 'school' | 'empty';

/** 実行環境が必要とする、1組のデータ。サンプルデータのほかに、ガイドの表（guideSamples.ts）も同じ形で開く。 */
export interface SandboxSample {
  slug: string;
  label: string;
  setupSql: string;
  /** hidden は、リンクからだけ開く例文。 */
  examples: { title: string; sql: string; hidden?: boolean }[];
  /** ガイドの表なら、そのガイドのパス。 */
  href?: string;
}

export interface SampleDatabase extends SandboxSample {
  slug: SampleSlug;
  /** 何の練習に向いているか。ページのサンプルデータの節に出す。 */
  lead: string;
  tables: { name: string; row: string; count: number }[];
  /** 1つ目を、エディタの初めの内容にする。 */
  examples: { title: string; sql: string }[];
}

export const sampleDatabases: SampleDatabase[] = [
  {
    slug: 'shop',
    label: 'ネットショップ（顧客・商品・注文）',
    lead: '4つの表をつなぐ結合と、売上の集計を練習できます。注文のない顧客、一度も売れていない商品、都道府県が未入力（NULL）の顧客、取り消された注文を入れてあるので、結合や条件の書き方で結果が変わります。',
    tables: [
      { name: 'customers', row: '顧客1人', count: 8 },
      { name: 'products', row: '商品1つ。price は税込みの円', count: 9 },
      { name: 'orders', row: '注文1件。status は paid（支払済み）、pending（未払い）、cancelled（取り消し）', count: 12 },
      { name: 'order_items', row: '注文1件の中の商品1つ。quantity は個数', count: 19 },
    ],
    setupSql: `CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  prefecture VARCHAR(10),
  registered_on DATE NOT NULL
);
CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  category VARCHAR(20) NOT NULL,
  price INTEGER NOT NULL
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  ordered_on DATE NOT NULL,
  status VARCHAR(10) NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers (id)
);
CREATE TABLE order_items (
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  PRIMARY KEY (order_id, product_id),
  FOREIGN KEY (order_id) REFERENCES orders (id),
  FOREIGN KEY (product_id) REFERENCES products (id)
);

INSERT INTO customers VALUES
  (1, '青木 さくら', '東京都', '2025-10-03'),
  (2, '井上 健', '大阪府', '2025-10-18'),
  (3, '上田 真理', '東京都', '2025-11-05'),
  (4, '遠藤 大輔', '北海道', '2025-12-12'),
  (5, '小川 由美', '福岡県', '2026-01-08'),
  (6, '加藤 翔', NULL, '2026-01-20'),
  (7, '木村 恵', '大阪府', '2026-02-14'),
  (8, '久保 拓也', '東京都', '2026-03-01');
INSERT INTO products VALUES
  (1, 'ノート', '文具', 200),
  (2, 'ボールペン', '文具', 150),
  (3, '万年筆', '文具', 8000),
  (4, 'マグカップ', '食器', 1200),
  (5, '平皿', '食器', 1800),
  (6, 'タオル', '日用品', 900),
  (7, '傘', '日用品', 2500),
  (8, 'デスクライト', '家電', 6800),
  (9, '電気ケトル', '家電', 5400);
INSERT INTO orders VALUES
  (101, 1, '2026-01-10', 'paid'),
  (102, 2, '2026-01-15', 'paid'),
  (103, 1, '2026-01-28', 'cancelled'),
  (104, 3, '2026-02-03', 'paid'),
  (105, 4, '2026-02-14', 'paid'),
  (106, 5, '2026-02-20', 'paid'),
  (107, 1, '2026-03-05', 'paid'),
  (108, 6, '2026-03-09', 'cancelled'),
  (109, 3, '2026-03-21', 'paid'),
  (110, 7, '2026-04-02', 'paid'),
  (111, 2, '2026-04-18', 'paid'),
  (112, 1, '2026-04-30', 'pending');
INSERT INTO order_items VALUES
  (101, 1, 5), (101, 2, 10), (101, 4, 1),
  (102, 8, 1),
  (103, 3, 1),
  (104, 4, 2), (104, 5, 4),
  (105, 7, 1), (105, 6, 2),
  (106, 1, 10),
  (107, 3, 1), (107, 1, 3),
  (108, 8, 1),
  (109, 5, 2), (109, 6, 3),
  (110, 4, 2),
  (111, 2, 20), (111, 8, 1),
  (112, 6, 1);`,
    examples: [
      {
        title: '絞り込みと並べ替え',
        sql: `-- 1,000円以上の商品を、高い順に並べる
SELECT name, category, price
FROM products
WHERE price >= 1000
ORDER BY price DESC;`,
      },
      {
        title: '結合と集計',
        sql: `-- 支払済みの注文から、商品ごとの販売数と売上を出す
SELECT p.name, SUM(i.quantity) AS sold, SUM(i.quantity * p.price) AS sales
FROM orders o
JOIN order_items i ON i.order_id = o.id
JOIN products p ON p.id = i.product_id
WHERE o.status = 'paid'
GROUP BY p.id, p.name
ORDER BY sales DESC;`,
      },
      {
        title: '注文のない顧客',
        sql: `-- 相手が見つからない行も残し、見つからなかった行だけを選ぶ
SELECT c.name, c.registered_on
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;`,
      },
      {
        title: '月別の売上と前月との差',
        sql: `-- 月ごとに合計してから、1つ前の月と比べる
WITH monthly AS (
  SELECT DATE_TRUNC('month', o.ordered_on)::date AS month,
         SUM(i.quantity * p.price) AS sales
  FROM orders o
  JOIN order_items i ON i.order_id = o.id
  JOIN products p ON p.id = i.product_id
  WHERE o.status = 'paid'
  GROUP BY 1
)
SELECT month, sales, sales - LAG(sales) OVER (ORDER BY month) AS difference
FROM monthly
ORDER BY month;`,
      },
      {
        title: '更新して取り消す',
        sql: `-- 文具を1割引きにして確かめ、最後に元へ戻す
BEGIN;
UPDATE products SET price = price * 0.9 WHERE category = '文具';
SELECT id, name, price FROM products WHERE category = '文具' ORDER BY id;
ROLLBACK;
SELECT id, name, price FROM products WHERE category = '文具' ORDER BY id;`,
      },
    ],
  },
  {
    slug: 'company',
    label: '社員と部署',
    lead: '部署ごとの集計、上司と部下をたどる自己結合、給与の順位を練習できます。社員のいない部署、部署に属さない社員、給与が未入力（NULL）の社員、給与が同じ2人を入れてあります。',
    tables: [
      { name: 'departments', row: '部署1つ', count: 5 },
      { name: 'employees', row: '社員1人。manager_id は上司の id、salary は月給の円', count: 13 },
    ],
    setupSql: `CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  name VARCHAR(20) NOT NULL,
  city VARCHAR(20) NOT NULL
);
CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  department_id INTEGER,
  manager_id INTEGER,
  hired_on DATE NOT NULL,
  salary INTEGER,
  FOREIGN KEY (department_id) REFERENCES departments (id),
  FOREIGN KEY (manager_id) REFERENCES employees (id)
);

INSERT INTO departments VALUES
  (1, '営業部', '東京'),
  (2, '開発部', '東京'),
  (3, '人事部', '大阪'),
  (4, '経理部', '大阪'),
  (5, '新規事業部', '福岡');
INSERT INTO employees VALUES
  (1, '佐々木 明', NULL, NULL, '2010-04-01', 900000),
  (2, '高橋 優子', 1, 1, '2012-04-01', 620000),
  (3, '田中 一郎', 2, 1, '2013-07-01', 680000),
  (4, '中村 綾', 3, 1, '2015-04-01', 560000),
  (5, '西田 誠', 1, 2, '2018-04-01', 420000),
  (6, '野口 彩', 1, 2, '2020-10-01', 380000),
  (7, '橋本 隆', 2, 3, '2017-04-01', 520000),
  (8, '平野 葵', 2, 3, '2021-04-01', 450000),
  (9, '藤田 涼', 2, 7, '2023-04-01', 360000),
  (10, '松本 直樹', 3, 4, '2022-04-01', 350000),
  (11, '三浦 香織', 4, 1, '2016-04-01', 540000),
  (12, '森 大地', 2, 7, '2024-04-01', 360000),
  (13, '山口 光', 1, 5, '2026-04-01', NULL);`,
    examples: [
      {
        title: '部署ごとの人数と平均',
        sql: `-- 社員のいない部署も残して集計する
SELECT d.name, COUNT(e.id) AS members, ROUND(AVG(e.salary)) AS average_salary
FROM departments d
LEFT JOIN employees e ON e.department_id = d.id
GROUP BY d.id, d.name
ORDER BY d.id;`,
      },
      {
        title: '社員と上司の名前',
        sql: `-- 同じ表を2回使い、片方を上司として結合する
SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON m.id = e.manager_id
ORDER BY e.id;`,
      },
      {
        title: '部署の中の給与順位',
        sql: `-- 給与が同じ2人は、同じ順位になる
SELECT d.name AS department, e.name, e.salary,
       RANK() OVER (PARTITION BY d.id ORDER BY e.salary DESC) AS salary_rank
FROM employees e
JOIN departments d ON d.id = e.department_id
WHERE e.salary IS NOT NULL
ORDER BY d.id, salary_rank, e.id;`,
      },
      {
        title: '部署の平均より高い社員',
        sql: `-- 1人ずつ、自分の部署の平均と比べる
SELECT e.name, e.salary
FROM employees e
WHERE e.salary > (
  SELECT AVG(x.salary) FROM employees x WHERE x.department_id = e.department_id
)
ORDER BY e.salary DESC;`,
      },
      {
        title: '組織図をたどる',
        sql: `-- 社長から始めて、部下を1段ずつたどる
WITH RECURSIVE tree AS (
  SELECT id, name, 1 AS depth, name::text AS path
  FROM employees
  WHERE manager_id IS NULL
  UNION ALL
  SELECT e.id, e.name, t.depth + 1, t.path || ' > ' || e.name
  FROM employees e
  JOIN tree t ON e.manager_id = t.id
)
SELECT depth, path FROM tree ORDER BY path;`,
      },
    ],
  },
  {
    slug: 'school',
    label: '学校の成績',
    lead: '平均や最高点の集計、教科を横に並べる表、1学期から2学期への伸びを練習できます。欠席した試験の点は NULL です。0点と区別して集計する練習にもなります。',
    tables: [
      { name: 'students', row: '生徒1人', count: 6 },
      { name: 'subjects', row: '教科1つ', count: 3 },
      { name: 'scores', row: '生徒1人の、1教科・1学期分の点。欠席は NULL', count: 36 },
    ],
    setupSql: `CREATE TABLE students (
  id INTEGER PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  class_name VARCHAR(5) NOT NULL
);
CREATE TABLE subjects (
  id INTEGER PRIMARY KEY,
  name VARCHAR(10) NOT NULL
);
CREATE TABLE scores (
  student_id INTEGER NOT NULL,
  subject_id INTEGER NOT NULL,
  term INTEGER NOT NULL,
  score INTEGER,
  PRIMARY KEY (student_id, subject_id, term),
  FOREIGN KEY (student_id) REFERENCES students (id),
  FOREIGN KEY (subject_id) REFERENCES subjects (id)
);

INSERT INTO students VALUES
  (1, '秋山 陽', 'A'),
  (2, '石川 結衣', 'A'),
  (3, '内田 蓮', 'A'),
  (4, '江口 楓', 'B'),
  (5, '岡本 湊', 'B'),
  (6, '川上 紬', 'B');
INSERT INTO subjects VALUES
  (1, '国語'), (2, '数学'), (3, '英語');
INSERT INTO scores VALUES
  (1, 1, 1, 72), (1, 2, 1, 85), (1, 3, 1, 64),
  (2, 1, 1, 91), (2, 2, 1, 78), (2, 3, 1, 88),
  (3, 1, 1, 55), (3, 2, 1, NULL), (3, 3, 1, 60),
  (4, 1, 1, 80), (4, 2, 1, 92), (4, 3, 1, 75),
  (5, 1, 1, 68), (5, 2, 1, 70), (5, 3, 1, 95),
  (6, 1, 1, 84), (6, 2, 1, 66), (6, 3, 1, 79),
  (1, 1, 2, 78), (1, 2, 2, 82), (1, 3, 2, 71),
  (2, 1, 2, 89), (2, 2, 2, 84), (2, 3, 2, 90),
  (3, 1, 2, 62), (3, 2, 2, 58), (3, 3, 2, 57),
  (4, 1, 2, 80), (4, 2, 2, 95), (4, 3, 2, 81),
  (5, 1, 2, NULL), (5, 2, 2, 77), (5, 3, 2, 93),
  (6, 1, 2, 88), (6, 2, 2, 74), (6, 3, 2, 76);`,
    examples: [
      {
        title: '教科ごとの平均点',
        sql: `-- 欠席（NULL）は人数にも平均にも入らない
SELECT s.name AS subject, COUNT(c.score) AS examinees,
       ROUND(AVG(c.score), 1) AS average, MAX(c.score) AS highest
FROM scores c
JOIN subjects s ON s.id = c.subject_id
WHERE c.term = 1
GROUP BY s.id, s.name
ORDER BY s.id;`,
      },
      {
        title: '教科を横に並べる',
        sql: `-- 1人1行にして、教科ごとの点を列に分ける
SELECT t.name,
       MAX(CASE WHEN c.subject_id = 1 THEN c.score END) AS japanese,
       MAX(CASE WHEN c.subject_id = 2 THEN c.score END) AS math,
       MAX(CASE WHEN c.subject_id = 3 THEN c.score END) AS english
FROM students t
JOIN scores c ON c.student_id = t.id
WHERE c.term = 1
GROUP BY t.id, t.name
ORDER BY t.id;`,
      },
      {
        title: '合計点の順位',
        sql: `-- 1人ずつ合計してから、合計の高い順に順位を付ける
SELECT t.name, t.class_name, SUM(c.score) AS total,
       RANK() OVER (ORDER BY SUM(c.score) DESC) AS total_rank
FROM students t
JOIN scores c ON c.student_id = t.id
WHERE c.term = 2
GROUP BY t.id, t.name, t.class_name
ORDER BY total_rank;`,
      },
      {
        title: '1学期からの伸び',
        sql: `-- 同じ生徒・同じ教科の1学期と比べ、点が上がったものを選ぶ
SELECT name, subject, term1, term2, term2 - term1 AS growth
FROM (
  SELECT t.name, s.name AS subject, c.term, c.score AS term2,
         LAG(c.score) OVER (PARTITION BY t.id, s.id ORDER BY c.term) AS term1
  FROM scores c
  JOIN students t ON t.id = c.student_id
  JOIN subjects s ON s.id = c.subject_id
) x
WHERE term = 2 AND term2 > term1
ORDER BY growth DESC, name;`,
      },
      {
        title: '欠席した試験',
        sql: `-- 点が入っていない行は、= ではなく IS NULL で探す
SELECT t.name, s.name AS subject, c.term
FROM scores c
JOIN students t ON t.id = c.student_id
JOIN subjects s ON s.id = c.subject_id
WHERE c.score IS NULL
ORDER BY c.term;`,
      },
    ],
  },
  {
    slug: 'empty',
    label: '空のデータベース（自分の表を作る）',
    lead: '表が1つもない状態です。手元の CREATE TABLE と INSERT を貼り付けて、自分のデータで試せます。',
    tables: [],
    setupSql: '',
    examples: [
      {
        title: '表を作って入れる',
        sql: `-- 表を作り、3行入れて、中身を見る
CREATE TABLE tasks (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  done BOOLEAN NOT NULL DEFAULT FALSE,
  due_on DATE
);
INSERT INTO tasks (id, title, done, due_on) VALUES
  (1, '見積もりを送る', TRUE, '2026-04-03'),
  (2, '会議室を予約する', FALSE, '2026-04-10'),
  (3, '資料を直す', FALSE, NULL);
SELECT * FROM tasks ORDER BY due_on;`,
      },
      {
        title: '連番と日付の一覧',
        sql: `-- 表がなくても、GENERATE_SERIES で行を作れる
SELECT day::date AS day, TO_CHAR(day, 'Dy') AS weekday
FROM GENERATE_SERIES(DATE '2026-04-01', DATE '2026-04-07', INTERVAL '1 day') AS day;`,
      },
      {
        title: 'JSONを表にする',
        sql: `-- JSONの配列を、1要素1行の表として読む
SELECT *
FROM JSONB_TO_RECORDSET('[
  {"name": "ノート", "price": 200},
  {"name": "傘", "price": 2500}
]'::jsonb) AS item(name TEXT, price INTEGER)
ORDER BY price DESC;`,
      },
    ],
  },
];

export const sampleDatabaseBySlug = Object.fromEntries(sampleDatabases.map((sample) => [sample.slug, sample])) as Record<SampleSlug, SampleDatabase>;
