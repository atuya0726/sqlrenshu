import { questions } from '../questions/catalog';
import { difficulties, difficultyOf } from '../lib/difficulty';
import type { Faq } from '../lib/jsonLd';

/**
 * SQL練習サイトの比較（/practice/sites/）の中身。
 *
 * 載せるのは、sitesCheckedOn の日に各サイトの画面で自分で確かめたことだけにする。ほかの記事の情報や推測は書かない。
 * 登録やログインはせず、普通に開いて見られる範囲で確かめる。見つからなかったことは「未確認」「記載なし」と書く。
 * 見直したら日付を直し、sitemap.xml.ts の updatedPaths も直す。
 */
export const sitesCheckedOn = '2026-12-25';
export const practiceSitesHref = '/practice/sites/';

export type PracticeSite = {
  /** ページ内の見出しのid。公開後は変えない。 */
  id: string;
  name: string;
  url: string;
  /** 登録なしで解ける、SQLを書く問題の数。並び順に使う。 */
  free: number;
  /** free が0のときに、代わりに出す言葉。 */
  freeNote?: string;
  total: string;
  database: string;
  /** 自動採点の表示。 */
  grading: string;
  levels: string;
  phone: string;
  price: string;
  note: string;
};

const GRADES_WITH_REASON = '違う所も表示';
const GRADES_ONLY = '正誤だけ';
const LEVELS = '初級・中級・上級';

/** ほかのサイト。登録なしで解ける問題数の多い順に並べる。 */
export const otherSites: PracticeSite[] = [
  {
    id: 'sqlmanabiba', name: 'SQLまなび場', url: 'https://sqlmanabiba.com/',
    free: 331, total: '331問', database: 'MySQLかBigQuery（書き方をブラウザで再現）', grading: GRADES_WITH_REASON, levels: '章の順', phone: '○', price: '無料',
    note: '説明と練習問題が交互に並ぶ、教材型のサイトです。入門コースは52レッスンで、同じ問題をMySQLとBigQueryのどちらの書き方でも解けます。Googleアナリティクス（GA4）のデータをBigQueryで集計するコースと、MySQLの実務コースもあります。PostgreSQLの書き方は選べません。',
  },
  {
    id: 'sqlzoo', name: 'SQLZoo（日本語版）', url: 'https://sqlzoo.net/wiki/SQL_Tutorial/ja',
    free: 162, total: '162問', database: 'MySQL、PostgreSQL、SQL Server、Oracleから選択', grading: GRADES_WITH_REASON, levels: '章の順', phone: '○（文字は小さい）', price: '無料',
    note: '英語のサイトSQLZooの日本語ページです。国、ノーベル賞、映画などの表を使い、設問のすぐ下の入力欄で解きます。同じ問題を4種類のデータベースで動かせます。訳されているのは練習問題が中心で、採点の表示やリファレンスは英語です。',
  },
  {
    id: 'commanddojo', name: 'コマンド道場', url: 'https://commanddojo.com/sql/drill',
    free: 123, total: '123問', database: 'PostgreSQL 18', grading: GRADES_WITH_REASON, levels: '★の数', phone: '○（記号のボタンあり）', price: '無料',
    note: 'SELECT句から正規化まで、41項目に3問ずつ問題があります。難しさは★の数で示されます。データベーススペシャリスト試験の午前Ⅱの過去問も、7回分175問を解説つきで載せています。',
  },
  {
    id: 'sql-practice-classroom', name: 'SQL演習教室', url: 'https://sql-practice-classroom.com/',
    free: 73, total: '73問', database: 'SQLite', grading: GRADES_WITH_REASON, levels: '初級20・中級29・上級24', phone: '○', price: '無料',
    note: '生徒、クラス、試験の成績といった学校のデータを使う問題集です。INSERT、UPDATE、DELETEの問題では、どの行がどう変わったかを差分で見せてくれます。表やインデックスを作る問題もあります。',
  },
  {
    id: 'aidev-sql-dojo', name: 'SQL道場（AI Dev Lab）', url: 'https://aidev-lab.org/services/sql-dojo',
    free: 62, total: '62問', database: 'SQLite', grading: GRADES_WITH_REASON, levels: '入門・中級・上級・実務', phone: '○', price: '無料',
    note: '解説を読み、その横の入力欄でSQLを書く21レッスンです。最後のコースでは、90日分の売上データで月次推移、移動平均、前月比などを出します。下のsql-dojo.comとは、名前が似ていますが別のサイトです。',
  },
  {
    id: 'sqlhiroba', name: 'SQLひろば', url: 'https://sqlhiroba.dev/',
    free: 56, total: '56問', database: 'PostgreSQL 16', grading: GRADES_WITH_REASON, levels: LEVELS, phone: '○', price: '無料',
    note: 'SELECTの基本、結合、集約、サブクエリの4分野です。分野ごとに、構文を学ぶ「基礎」と、力を試す「チャレンジ」に分かれています。GitHubのアカウントでログインすると、解いた記録が残ります。',
  },
  {
    id: 'site-ql', name: 'site.ql', url: 'https://site-ql.com/learn/sql',
    free: 32, total: '703問', database: 'PostgreSQL 17', grading: GRADES_WITH_REASON, levels: LEVELS, phone: '○（記号のボタンあり）', price: '登録なしの分は無料。ログイン後は記載なし',
    note: '索引、正規化、制約まで、24分野に703問があります。登録なしで解けるのは32問で、残りにはログインが必要です。コンピューターの仕組みとデータベースの知識を問う別の問題1,472問は、登録なしで解けます。',
  },
  {
    id: 'sql-dojo', name: 'SQL道場（sql-dojo.com）', url: 'https://sql-dojo.com/',
    free: 30, total: '30問', database: 'DuckDB', grading: 'なし', levels: LEVELS, phone: '△（左右2列のままで狭い）', price: '無料',
    note: '小売りの売上データなどを使う30問です。実行すると結果は出ますが、正解かどうかの判定はありません。ヒントと解答例は、問題を開いてすぐに見られます。',
  },
  {
    id: 'sql-kouryaku', name: 'SQL攻略', url: 'https://sql.main.jp/',
    free: 23, total: '23問', database: 'SQLite', grading: GRADES_ONLY, levels: '章の順', phone: '○（解説と入力欄を切り替える）', price: '無料',
    note: '2004年からある、解説が中心のサイトです。16章の解説を読みながら、途中の23問をその場で解きます。正規化だけを7章に分けた説明もあります。INSERT、UPDATE、DELETEの章には、解く問題がありません。',
  },
  {
    id: 'sql-everyone', name: 'SQL Everyone', url: 'https://sql-everyone.com/',
    free: 16, total: '156問', database: 'PostgreSQL 17', grading: '有料の問題だけ',
    levels: '文法16・初級40・中級60・上級40', phone: '○', price: '16問は無料。残りの140問は2,980円の買い切り',
    note: 'SQLの入門書の著者が作った、データ分析向けのサイトです。'
      + '文法の解説8本に2問ずつ付いた演習問題は、登録なしで解けます。正誤の判定は無く、解答例と実行結果を開いて見比べます。'
      + '顧客数、退会率、商品別の売上など、仕事の場面に沿った140問は有料で、自動で判定すると案内しています。',
  },
  {
    id: 'sqllearn', name: 'SQLLearn', url: 'https://www.sql-learning.net/lessons',
    free: 15, total: '127問', database: 'SQLite', grading: GRADES_WITH_REASON, levels: '初級・中級', phone: '○（構文のボタンあり）', price: '27問は無料。残りの100問は月額100円',
    note: '無料のレッスンは1回3問で、短く区切って進められます。登録なしで解けるのは初級の15問です。中級の12問には無料登録、その先の100問には有料プランが必要です。',
  },
  {
    id: 'sqlab', name: 'SQLab', url: 'https://sqlab.net/works/',
    free: 10, total: '43問', database: 'PostgreSQL 14', grading: GRADES_ONLY, levels: '初級・中級・チャレンジ', phone: '×（対応していないと記載）', price: '無料',
    note: '問題、入力欄、元の表が1画面に並びます。登録なしで開けたのは、トライアル編の4問と、初級編とチャレンジ編の最初の3問ずつです。残りは、GoogleかGitHubのアカウントでログインすると解けます。PC版のGoogle Chromeを使うように案内されています。',
  },
  {
    id: 'sql-quest', name: 'SQL Quest', url: 'https://sql-quest.com/',
    free: 3, total: '725問', database: 'SQLite', grading: GRADES_WITH_REASON, levels: LEVELS, phone: '○', price: '無料（広告あり。月額300円で消せる）',
    note: 'この表の中では、問題の総数が一番多いサイトです。登録なしで解けるのは3問ですが、無料のアカウントを作ると全725問を解けます。SQLを全部書く問題のほかに、空欄を埋める問題もあります。表の作成や更新、トランザクションも扱います。',
  },
  {
    id: 'webterm-learn', name: 'WebTerm Learn', url: 'https://learn.webterm.app/ja/databases',
    free: 0, freeNote: '3レッスン', total: '37レッスン', database: 'PostgreSQL 17の動きを再現したもの', grading: 'あり', levels: '入門・基礎', phone: '×（対応していないと記載）', price: '無料',
    note: 'スライドで仕組みを見てから、自分でSQLを書くコースです。データベース入門編、SQL入門編、SQL基礎編の3つがあり、それぞれ最初のレッスンは登録なしで学べます。その先は無料のアカウントで進めます。',
  },
  {
    id: 'progate', name: 'Progate', url: 'https://progate.com/courses/feature/sql',
    free: 0, freeNote: '0問（登録が必要）', total: '138演習', database: 'PostgreSQL', grading: '未確認', levels: '基礎・設計・分析', phone: '未確認', price: '最初の14演習は無料。その先は月990円から（年払い）',
    note: 'SELECTの基礎から、表の設計、データ分析まで、23レッスンのコースです。始めるには登録が必要です。コースの一覧で有料の印が付いていないのは、最初の2レッスン（14演習）です。',
  },
  {
    id: 'paiza', name: 'paizaラーニング', url: 'https://paiza.jp/works/languages/sql',
    free: 0, freeNote: '0問（登録が必要）', total: '314問', database: 'MySQL', grading: '未確認', levels: 'スキルチェックはレベル別', phone: '未確認', price: '一部が無料',
    note: '動画の入門講座、その内容を練習するドリル298問、実力を測る「SQLスキルチェック」16問があります。SQLを書いて解くには登録が必要です。スキルチェックは、受けた人数、正解率、解答時間の中央値を、解く前に見られます。',
  },
];

/** このサイト。問題数はカタログから数える。運営者のサイトなので、数に関わらず最後に置く。 */
export const ownSite: PracticeSite = {
  id: 'sqlrenshu', name: 'SQL練習室（このサイト）', url: '/practice/',
  free: questions.length, total: `${questions.length}問`, database: 'PostgreSQL 17', grading: GRADES_WITH_REASON,
  levels: difficulties.map(({ slug, label }) => `${label}${questions.filter((question) => difficultyOf(question) === slug).length}`).join('・'),
  phone: '○', price: '無料',
  note: '構文ごとに短い問題を並べた問題集で、全問にヒント、解答例、解説があります。動画や、順番に受ける講座はありません。MySQLやBigQueryの書き方も練習できません。解いた記録は使っているブラウザに残るだけで、別の端末には引き継げません。',
};

export const practiceSites: PracticeSite[] = [...otherSites, ownSite];

/** 目的別のおすすめ。site は practiceSites の id。 */
export const sitePurposes: { title: string; picks: { site: string; reason: string }[] }[] = [
  {
    title: 'SQLが初めてで、説明を読みながら進めたい',
    picks: [
      { site: 'sqlmanabiba', reason: '1つのことを読むたびに練習問題があり、登録なしで最後まで進めます。' },
      { site: 'aidev-sql-dojo', reason: '1レッスンが短く、解説の横ですぐに書けます。' },
    ],
  },
  {
    title: '文法は読んだので、問題を多く解きたい',
    picks: [
      { site: 'sqlrenshu', reason: `${questions.length}問を登録なしで解けます。苦手な構文だけを選べます。` },
      { site: 'sql-quest', reason: '無料の登録をしてもよければ、725問あります。' },
    ],
  },
  {
    title: '仕事でMySQLやBigQueryを使う',
    picks: [{ site: 'sqlmanabiba', reason: '同じ問題を、MySQLとBigQueryのどちらの書き方でも解けます。' }],
  },
  {
    title: 'PostgreSQLで練習したい',
    picks: [
      { site: 'commanddojo', reason: 'PostgreSQL 18で、設計や正規化の問題まであります。' },
      { site: 'sqlrenshu', reason: 'PostgreSQL 17で、JSONBや配列など固有の機能の問題もあります。' },
    ],
  },
  {
    title: 'データの追加、更新、削除を練習したい',
    picks: [{ site: 'sql-practice-classroom', reason: '実行の前後で変わった行を、差分で確かめられます。' }],
  },
  {
    title: '売上や顧客のデータを分析したい',
    picks: [
      { site: 'sql-everyone', reason: '仕事で頼まれる集計の形をした140問です（2,980円）。' },
      { site: 'aidev-sql-dojo', reason: '無料なら、90日分の売上データを使う6レッスンがあります。' },
    ],
  },
  {
    title: '試験に備えたい',
    picks: [
      { site: 'commanddojo', reason: 'データベーススペシャリスト試験の午前Ⅱの過去問が175問あります。' },
      { site: 'sqlmanabiba', reason: '基本情報技術者試験のSQLを扱うレッスンがあります。' },
    ],
  },
  {
    title: 'スマートフォンで解きたい',
    picks: [
      { site: 'site-ql', reason: 'カッコや記号のボタンがあり、入力の手間が減ります。' },
      { site: 'sqllearn', reason: 'SELECTやWHEREなどをボタンで入力できます。' },
    ],
  },
  {
    title: '自分の実力を測りたい',
    picks: [{ site: 'paiza', reason: 'レベル別のスキルチェックがあり、ほかの人の正解率も見られます（登録が必要）。' }],
  },
];

const ungroupedSql = 'SELECT category, name, COUNT(*) AS items\nFROM products\nGROUP BY category;';

/** データベースで結果が変わる例。SQLiteは sqlite3 3.51.0 で、PostgreSQLは practiceSites.test.ts で実行して確かめた。 */
export const databaseDifference = {
  setup: "CREATE TABLE products (category TEXT, name TEXT, price INTEGER);\nINSERT INTO products VALUES ('文具', 'ノート', 200), ('文具', 'ペン', 120), ('家具', '椅子', 8000);",
  sql: ungroupedSql,
  /** 実行環境のネットショップのデータにも products があり、同じエラーを見られる。 */
  sandboxHref: `/playground/#data=shop&sql=${encodeURIComponent(ungroupedSql)}`,
  sqlite: { headers: ['category', 'name', 'items'], rows: [['家具', '椅子', '1'], ['文具', 'ノート', '2']] },
  postgresqlError: 'column "products.name" must appear in the GROUP BY clause or be used in an aggregate function',
};

const allFree = otherSites.filter((site) => site.total === `${site.free}問`);
const namesOf = (sites: PracticeSite[]) => sites.map((site) => site.name).join('、');

export const siteFaqs: Faq[] = [
  {
    question: '登録なしで、全問を無料で解けるSQL練習サイトはどれですか？',
    answer: `確かめた中では、${namesOf(allFree)}と、このSQL練習室です。どれも、会員登録やログインをしなくても、載っている問題を全部解けるサイトです。`,
  },
  {
    question: 'SQLが初めての人は、どのサイトから始めるとよいですか？',
    answer: '説明と練習問題が交互に並ぶサイトが向いています。登録なしなら、SQLまなび場か、SQL道場（AI Dev Lab）です。一通り読み終えたら、問題集型のサイトで、何も見ずに書ける構文を増やしてください。',
  },
  {
    question: 'スマートフォンだけでも練習できますか？',
    answer: 'できます。多くのサイトは、スマートフォンの幅でもSQLの実行と採点まで動きました。SQLabとWebTerm Learnは、対応していないと案内しています。長いSQLはどのサイトでも打つのが大変なので、短い問題を選ぶと続けやすいです。',
  },
  {
    question: 'どのデータベースで練習しても、身に付くことは同じですか？',
    answer: 'SELECT、WHERE、JOIN、GROUP BYなどの基本は共通です。日付や文字列の関数、エラーになる条件は、データベースによって違います。使うデータベースが決まっているなら、同じものを使うサイトを選ぶと、覚えた書き方をそのまま使えます。',
  },
];
