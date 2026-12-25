import { buildExerciseEntries } from '../exerciseEntries';

const lessons = `CREATE TABLE lessons (
  id integer PRIMARY KEY,
  title text NOT NULL,
  weekday text NOT NULL,
  fee integer NOT NULL,
  capacity integer NOT NULL,
  is_open boolean NOT NULL
);
INSERT INTO lessons VALUES
  (1, '陶芸', '月', 3000, 6, true),
  (2, 'ヨガ', '火', 1500, 10, true),
  (3, '英会話', '月', 2000, 8, false),
  (4, '写真', '木', 2500, 5, true);`;

const setup = `${lessons}
CREATE TABLE bookings (
  id integer PRIMARY KEY,
  lesson_id integer NOT NULL REFERENCES lessons(id),
  member text NOT NULL,
  booked_on date NOT NULL
);
INSERT INTO bookings VALUES
  (11, 1, '青木', '2026-11-28'),
  (12, 1, '北野', '2026-12-02'),
  (13, 1, '大和', '2026-12-05'),
  (14, 2, '青木', '2026-12-03'),
  (15, 3, '中央', '2026-11-20'),
  (16, 2, '恵比寿', '2026-12-10');`;

const openLessons = `CREATE VIEW open_lessons AS
SELECT id, title, fee
FROM lessons
WHERE is_open = true;`;

const bookingCounts = (kind: string, name: string) => `CREATE ${kind} ${name} AS
SELECT l.id, l.title, COUNT(b.id) AS booked_count
FROM lessons AS l
LEFT JOIN bookings AS b
  ON b.lesson_id = l.id
GROUP BY l.id, l.title;`;

// 採点は、作ったビューをSELECTした結果で行う。CREATE TABLE AS で同じ中身の表を作っても0行になるよう、種類も確かめる。
// 並びは1列目の順。書いた列が違っても、並べ替えの列が無いというエラーにならない。
const contentOf = (name: string, kind: 'v' | 'm' = 'v') => `SELECT * FROM ${name}
WHERE (SELECT relkind FROM pg_class WHERE oid = 'public.${name}'::regclass) = '${kind}'
ORDER BY 1;`;

// WITH CHECK OPTION が付いているかを、中身の左に1列足して見せる。
const contentWithCheckOption = (name: string) => `SELECT v.check_option <> 'NONE' AS has_check_option, c.*
FROM information_schema.views AS v
CROSS JOIN ${name} AS c
WHERE v.table_schema = 'public' AND v.table_name = '${name}'
ORDER BY 2;`;

export const entries = buildExerciseEntries({
  category: 'create-view',
  tags: ['CREATE VIEW', 'DDL'],
  setup,
  exercises: [
    {
      slug: 'create-open-lessons-view',
      title: 'ビューを作る',
      description: '講座の表lessonsから、受付中（is_openがtrue）の講座だけを見せるビュー open_lessons を作ってください。列は順にid、title、feeです。採点は、作ったビューをSELECTした結果を比べます。',
      setup: lessons,
      starter: 'CREATE VIEW open_lessons AS\n',
      sql: openLessons,
      stateQuery: contentOf('open_lessons'),
      columns: ['id', 'title', 'fee'],
      rows: [[1, '陶芸', 3000], [2, 'ヨガ', 1500], [4, '写真', 2500]],
      hint: 'ASの後ろに、見せたい行と列を選ぶSELECT文をそのまま書きます。',
      explanation: 'CREATE VIEW ビュー名 AS の後ろに書いたSELECT文が、open_lessonsという名前で保存されます。受付を終えた英会話と、SELECTに書かなかった列は、ビューには出ません。',
    },
    {
      slug: 'view-join-and-count',
      title: 'ビューに結合と集計をまとめる',
      description: '講座ごとの予約の件数を見せるビュー lesson_bookings を作ってください。列は順にid、title、booked_countで、予約のない講座も0件として残します。採点は、作ったビューをSELECTした結果を比べます。',
      sql: bookingCounts('VIEW', 'lesson_bookings'),
      stateQuery: contentOf('lesson_bookings'),
      columns: ['id', 'title', 'booked_count'],
      rows: [[1, '陶芸', 3], [2, 'ヨガ', 2], [3, '英会話', 1], [4, '写真', 0]],
      hint: 'lessonsを左に置いてLEFT JOINし、COUNTには予約側の列を渡します。件数の列名はASで付けます。',
      explanation: 'COUNT(b.id)の列にASで付けた名前が、そのままビューの列名になります。使う側は、結合と集計を書かずに、SELECT * FROM lesson_bookings だけで件数を見られます。',
    },
    {
      slug: 'replace-view-add-column',
      title: 'CREATE OR REPLACE VIEW',
      description: 'ビュー open_lessons には、id、title、feeの3列があります。最後にweekday（曜日）の列を足してください。受付中の講座だけを出す条件は変えません。採点は、変更後のビューをSELECTした結果を比べます。',
      setup: `${lessons}\n${openLessons}`,
      starter: openLessons.replace('CREATE VIEW', 'CREATE OR REPLACE VIEW'),
      sql: `CREATE OR REPLACE VIEW open_lessons AS
SELECT id, title, fee, weekday
FROM lessons
WHERE is_open = true;`,
      stateQuery: contentOf('open_lessons'),
      columns: ['id', 'title', 'fee', 'weekday'],
      rows: [[1, '陶芸', 3000, '月'], [2, 'ヨガ', 1500, '火'], [4, '写真', 2500, '木']],
      hint: '今ある3列は、名前と順番を変えずに残します。新しい列は、その後ろに書きます。',
      explanation: 'CREATE OR REPLACE VIEWは、同じ名前のビューの中身を入れ替えます。列を足せるのは最後だけです。weekdayをfeeの前に書くと、「cannot change name of view column」というエラーになります。',
    },
    {
      slug: 'update-through-view',
      title: 'ビューを通したUPDATE',
      description: 'ビュー open_lessons を使って、受付中の講座の受講料（fee）を、すべて500円上げてください。受付を終えた英会話の受講料は変えません。採点は、元の表lessonsの中身を比べます。',
      setup: `${lessons}\n${openLessons}`,
      sql: 'UPDATE open_lessons\nSET fee = fee + 500;',
      stateQuery: 'SELECT * FROM lessons ORDER BY id;',
      columns: ['id', 'title', 'weekday', 'fee', 'capacity', 'is_open'],
      rows: [[1, '陶芸', '月', 3500, 6, true], [2, 'ヨガ', '火', 2000, 10, true], [3, '英会話', '月', 2000, 8, false], [4, '写真', '木', 3000, 5, true]],
      hint: 'UPDATEの後ろに、表の名前の代わりにビューの名前を書きます。',
      explanation: '表が1つだけの単純なビューは、UPDATEの対象にできます。書き換わるのは元の表です。ビューの条件（is_open = true）が更新にも効くので、WHEREを書かなくても、英会話の受講料は変わりません。',
    },
    {
      slug: 'view-with-check-option',
      title: 'WITH CHECK OPTION',
      description: '月曜日の講座だけを見せるビュー monday_lessons を作ってください。列は順にid、title、weekdayです。このビューを通して、曜日をほかの曜日へ変える更新は、エラーになるようにします。採点は、ビューの中身と、WITH CHECK OPTIONが付いているか（has_check_option）を比べます。',
      setup: lessons,
      sql: `CREATE VIEW monday_lessons AS
SELECT id, title, weekday
FROM lessons
WHERE weekday = '月'
WITH CHECK OPTION;`,
      stateQuery: contentWithCheckOption('monday_lessons'),
      columns: ['has_check_option', 'id', 'title', 'weekday'],
      rows: [[true, 1, '陶芸', '月'], [true, 3, '英会話', '月']],
      hint: 'WITH CHECK OPTIONは、SELECT文の最後、セミコロンの前に書きます。',
      explanation: 'WITH CHECK OPTIONを付けると、ビューの条件に合わなくなるINSERTとUPDATEがエラーになります。付けないと、曜日を「火」に変えた講座は、エラーにならずにビューから消えます。',
    },
    {
      slug: 'refresh-materialized-view',
      title: 'REFRESH MATERIALIZED VIEW',
      description: '講座ごとの予約の件数を保存したマテリアライズドビュー booking_totals があります。作った後に写真の予約が2件入りましたが、件数は0件のままです。中身を、今の予約に合わせてください。採点は、booking_totalsをSELECTした結果を比べます。',
      setup: `${setup}
${bookingCounts('MATERIALIZED VIEW', 'booking_totals')}
INSERT INTO bookings VALUES
  (17, 4, '中央', '2026-12-12'),
  (18, 4, '大和', '2026-12-14');`,
      sql: 'REFRESH MATERIALIZED VIEW booking_totals;',
      stateQuery: contentOf('booking_totals', 'm'),
      columns: ['id', 'title', 'booked_count'],
      rows: [[1, '陶芸', 3], [2, 'ヨガ', 2], [3, '英会話', 1], [4, '写真', 2]],
      hint: 'REFRESH MATERIALIZED VIEWの後ろに、更新するマテリアライズドビューの名前を書きます。',
      explanation: 'マテリアライズドビューは、作ったときの結果を行として保存します。元の表が変わっても中身はそのままなので、REFRESHでSELECT文をもう一度実行し、保存した行を入れ替えます。ふつうのビューなら、この操作は要りません。',
    },
    {
      slug: 'chapter-recreate-view',
      title: '章末問題：DROP VIEW・CREATE VIEW・CHECK OPTION',
      description: '定員の少ない講座を見せるビュー small_lessons を、要件に合う形へ作り直してください。今のビューはid、title、fee、capacityの4列で、定員8人の英会話も出ています。初期SQLはエラーになります。採点は、ビューの中身と、WITH CHECK OPTIONが付いているか（has_check_option）を比べます。',
      review: 'chapter review',
      requirements: ['列は順にid、title、capacityの3つにする（受講料の列を外す）', '定員が6人以下の講座だけを出す', 'ビューを通して、定員を7人以上に変える更新はエラーになるようにする'],
      setup: `${lessons}
CREATE VIEW small_lessons AS
SELECT id, title, fee, capacity
FROM lessons
WHERE capacity <= 8;`,
      starter: `CREATE OR REPLACE VIEW small_lessons AS
SELECT id, title, capacity
FROM lessons
WHERE capacity <= 6;`,
      sql: `DROP VIEW small_lessons;

CREATE VIEW small_lessons AS
SELECT id, title, capacity
FROM lessons
WHERE capacity <= 6
WITH CHECK OPTION;`,
      stateQuery: contentWithCheckOption('small_lessons'),
      columns: ['has_check_option', 'id', 'title', 'capacity'],
      rows: [[true, 1, '陶芸', 6], [true, 4, '写真', 5]],
      hint: '途中の列を外す変更は、CREATE OR REPLACE VIEWではできません。DROP VIEWで消してから、CREATE VIEWで作ります。',
      explanation: 'CREATE OR REPLACE VIEWは、今ある列を同じ名前と順番で残す必要があるので、途中の受講料を外せません。DROP VIEWで消してから作り直します。最後にWITH CHECK OPTIONを付けると、定員を7人以上に変えて、この一覧から外してしまう更新を防げます。',
    },
    {
      slug: 'cumulative-december-bookings-view',
      title: 'まとめ問題：ビュー・JOIN・GROUP BY・HAVING',
      description: '2026年12月に入った予約を講座ごとにまとめるビュー december_bookings を、要件に合わせて作ってください。採点は、作ったビューをSELECTした結果を比べます。',
      review: 'cumulative review',
      requirements: ['2026年12月に入った予約だけを数える', '12月の予約が2件以上ある講座だけを出す', '列は順にid、title、booked_count（件数）、total_fee（受講料の合計）にする'],
      setup: `${setup}
INSERT INTO bookings VALUES
  (17, 3, '大和', '2026-12-01'),
  (18, 4, '北野', '2026-12-31'),
  (19, 4, '青木', '2027-01-01');`,
      sql: `CREATE VIEW december_bookings AS
SELECT l.id, l.title,
       COUNT(*) AS booked_count,
       SUM(l.fee) AS total_fee
FROM lessons AS l
JOIN bookings AS b
  ON b.lesson_id = l.id
WHERE b.booked_on >= '2026-12-01'
  AND b.booked_on < '2027-01-01'
GROUP BY l.id, l.title
HAVING COUNT(*) >= 2;`,
      stateQuery: contentOf('december_bookings'),
      columns: ['id', 'title', 'booked_count', 'total_fee'],
      rows: [[1, '陶芸', 2, 6000], [2, 'ヨガ', 2, 3000]],
      hint: 'まずSELECT文だけを実行して結果を確かめ、合っていたら前にCREATE VIEW december_bookings ASを付けます。',
      explanation: '予約日で12月に絞ってから講座ごとに数え、HAVINGで2件以上の講座を残します。写真の予約は2件ありますが、1件は1月1日なので出ません。ビューにしておくと、次からはSELECT * FROM december_bookings だけで同じ一覧を出せます。',
    },
  ],
});
