import type { DifficultySlug } from '@/lib/difficulty';

/**
 * 難易度別ページ（/practice/beginner/ など）の文章。
 * 問題数は公開中の件数を引数で受け取り、文中に手書きしない。
 */
export type DifficultyPageCopy = {
  title: (count: number) => string;
  description: (count: number) => string;
  heading: string;
  lead: (count: number) => string;
  /** 一覧ページのカードに出す1文。 */
  summary: string;
  audience: string[];
  goals: string[];
  /** ページ上部のボタンの行き先。最初に解くことを勧める問題。 */
  start: { id: string; label: string };
  /** ページ内に埋め込んで、その場で解ける1問。 */
  featured: { id: string; note: string };
  tracksHeading: string;
  /** 進め方。categories は演習カテゴリ、questions は個別の問題へのリンクになる。 */
  tracks: { title: string; body: string; categories?: string[]; questions?: { id: string; label: string }[] }[];
  faqs: { question: string; answer: string }[];
};

export const difficultyPages: Record<DifficultySlug, DifficultyPageCopy> = {
  beginner: {
    title: (count) => `SQL練習問題【初級】${count}問｜初心者向け・登録不要でブラウザ実行`,
    description: (count) => `SQL初心者向けの練習問題${count}問。SELECT、WHERE、ORDER BYから、GROUP BYの集計、JOINの基本、INSERT・UPDATE・DELETEまで。登録も環境構築も不要で、ブラウザ内のPostgreSQLで実行して自動採点。全問にヒントと解答例つきです。`,
    heading: 'SQL練習問題 初級（初心者向け）',
    lead: (count) => `SQLを書くのが初めての人に向けた${count}問です。1つの表から必要な行と列を取り出すところから始め、集計、2つの表の結合、データの追加・更新・削除の基本まで進みます。扱う構文は原則として1問に1つなので、どこでつまずいたかが分かります。`,
    summary: '1つの表の検索から、集計、結合、データの更新の基本まで。SQLが初めての人はここから。',
    audience: [
      'SQLを自分で書くのが初めての人',
      '研修や入門書で読んだ構文を、手を動かして確かめたい人',
      'Excelの表計算には慣れていて、データの取り出し方をSQLで覚えたい人',
    ],
    goals: [
      '条件に合う行を取り出し、決めた順に並べる',
      '部署や顧客ごとに、件数、合計、平均を出す',
      '条件によって表示する値を変え、NULLを別の値に置き換える',
      '顧客と注文のような2つの表を結合する',
      '行を追加し、条件に合う行だけを更新、削除する',
    ],
    start: { id: 'select-01', label: 'SELECTの1問目から始める' },
    featured: { id: 'where-01', note: '社員の表から1行だけを取り出す問題です。SQLを書いて「実行」を押すと、その場で採点します。' },
    tracksHeading: '初級の進め方',
    tracks: [
      { title: '1. 1つの表から取り出す', body: '列を選び、並べ替え、条件で絞ります。ほかの構文の土台になるので、最初に全問解くことを勧めます。', categories: ['select', 'order-by', 'where', 'like'] },
      { title: '2. まとめて数える', body: 'グループごとに件数や合計を出し、集計した結果を絞り込みます。', categories: ['group-by', 'having'] },
      { title: '3. 値を整える', body: '条件で値を切り替え、未入力（NULL）を扱います。', categories: ['case', 'null', 'coalesce'] },
      { title: '4. 2つの表をつなぐ', body: '一致する行だけを残す結合と、相手のない行も残す結合の違いを確かめます。', categories: ['join'] },
      { title: '5. データを変更する', body: '行の追加、更新、削除です。実行のたびに元の表に戻るので、消しすぎても心配は要りません。', categories: ['insert', 'update', 'delete'] },
    ],
    faqs: [
      { question: 'SQLの初心者は、何から解けばよいですか？', answer: 'SELECT、ORDER BY、WHERE の順です。どれも1つの表だけを使うので、行と列を取り出す感覚をつかんでから、集計と結合に進めます。構文の説明を先に読みたいときは、各見出しの「解説を読む」からガイドを開いてください。' },
      { question: '解けないときはどうすればよいですか？', answer: '各問題の「ヒント」を開いてから、もう一度書いてみてください。それでも分からなければ「解説・解答例」を読み、解答例を見ずに同じSQLを書き直すと、書き方が身に付きます。実行しただけで不利になることはないので、途中のSQLを何度でも試せます。' },
      { question: 'どこまで解けたら中級に進めますか？', answer: 'INNER JOIN と LEFT JOIN、GROUP BY を、解答例を見ずに書けることが目安です。中級のサブクエリやウィンドウ関数は、この3つを使えると理解しやすくなります。' },
    ],
  },
  intermediate: {
    title: (count) => `SQL練習問題【中級】${count}問｜サブクエリ・ウィンドウ関数・集計`,
    description: (count) => `SQLの中級者向け練習問題${count}問。サブクエリ、WITH、EXISTS、ウィンドウ関数、月別集計から、再帰、JSON、MERGE、インデックスまで構文別に練習できます。登録不要で、ブラウザ内のPostgreSQLで実行して自動採点。全問に解答例と解説つきです。`,
    heading: 'SQL練習問題 中級',
    lead: (count) => `SELECTとJOINの基本を書ける人が、次に覚える構文を1つずつ練習する${count}問です。サブクエリ、WITH、EXISTS、ウィンドウ関数、日付の集計を中心に、再帰、配列とJSON、表の定義とインデックスまで扱います。`,
    summary: 'サブクエリ、WITH、ウィンドウ関数、日付の集計など。基本の検索と結合を書ける人向け。',
    audience: [
      'SELECT、GROUP BY、JOIN の基本は書ける人',
      'ほかの人が書いたSQLに出てくる WITH や OVER を読めるようになりたい人',
      '仕事で使う構文だけを選んで、短い問題で練習したい人',
    ],
    goals: [
      '問い合わせを段階に分け、サブクエリやWITHで組み立てる',
      '順位、累計、前後の行との差をウィンドウ関数で求める',
      '日付の範囲を正しく区切り、月ごとに集計する',
      '対応する行の有無で絞り込み、NULLによる結果の抜けを避ける',
      '別の表をもとに、まとめて追加、更新、削除する',
    ],
    start: { id: 'subquery-01', label: 'サブクエリの1問目から始める' },
    featured: { id: 'window-functions-04', note: '給与に順位を付ける、ウィンドウ関数の問題です。SQLを書いて「実行」を押すと、その場で採点します。' },
    tracksHeading: '目的から選ぶ',
    tracks: [
      { title: 'データを抽出する', body: '条件が複雑になったときの書き方です。ほかの表に対応する行があるかどうかで絞り込みます。', categories: ['subquery', 'with', 'exists', 'not-in', 'correlated-subquery'] },
      { title: '集計して報告する', body: '順位、累計、月別の推移、小計と総計など、レポートでよく使う形です。', categories: ['window-functions', 'date-trunc', 'lag-lead', 'rollup', 'percentile-cont'] },
      { title: '表どうしを比べる、つなぐ', body: '差分の確認、片方にしかない行、同じ表どうしの結合を練習します。', categories: ['full-outer-join', 'self-join', 'union', 'intersect-except'] },
      { title: 'データを更新する', body: '別の表の値を使って、追加、更新、削除を1文で行います。', categories: ['insert-select', 'update-from', 'delete-using', 'merge'] },
      { title: '表とビューを作り、検索を速くする', body: '列と制約を決めて表を作り、よく使うSELECTをビューにまとめ、インデックスの効果を実行計画で確かめます。', categories: ['create-table', 'alter-table', 'create-view', 'create-index', 'explain'] },
      { title: 'データベースを設計する', body: '主キーと外部キーを決め、重複のない形に表を分けます。ER図の説明から表を作る問題もあります。', categories: ['primary-key-foreign-key', 'normalization', 'er-diagram'] },
    ],
    faqs: [
      { question: '中級はどの構文から始めればよいですか？', answer: 'サブクエリ、WITH、ウィンドウ関数の順を勧めます。サブクエリで問い合わせを入れ子にする考え方をつかむと、それを読みやすく書き直すWITHと、集計しても行をまとめないウィンドウ関数の違いが分かりやすくなります。' },
      { question: '全部の問題を解く必要がありますか？', answer: 'ありません。構文ごとに独立しているので、使う予定のある構文だけを選べます。各構文の最後には、その章の内容を組み合わせた章末問題があります。' },
      { question: 'ほかのデータベースでも同じように書けますか？', answer: 'サブクエリ、WITH、EXISTS、ウィンドウ関数の基本は標準SQLにある構文で、考え方は共通です。JSONB、generate_series、UPDATE … FROM のようにPostgreSQL特有の書き方もあり、該当する構文のガイドで説明しています。' },
    ],
  },
  advanced: {
    title: (count) => `SQL練習問題【上級】${count}問｜実務に近い総合問題を自動採点`,
    description: (count) => `SQLの上級者向け練習問題${count}問。前月比、名寄せ、欠けた日付の補完、小計と総計、在庫への反映など、複数の構文を1つのSQLに組み立てる総合問題が中心です。登録不要で、ブラウザ内のPostgreSQLで実行して自動採点。解答例と解説つき。`,
    heading: 'SQL練習問題 上級（総合問題）',
    lead: (count) => `複数の構文を1つのSQLに組み立てる${count}問です。集計してから順位を付ける、欠けた日付を補って合計する、表記の揺れをそろえてから数えるなど、仕事のデータで出会う形の問題を集めました。設問には満たすべき要件が並び、書き方は自由です。`,
    summary: '前月比、名寄せ、欠けた日付の補完など、複数の構文を組み合わせる総合問題。',
    audience: [
      '構文は一通り知っていて、組み合わせて書く練習をしたい人',
      '設問の要件を読み、自分で処理の順序を組み立てたい人',
      '仕事や面接の前に、手を動かして力を確かめたい人',
    ],
    goals: [
      '集計、結合、順位付けを、段階に分けて1つのSQLに組み立てる',
      '同額、NULL、データの無い日のような例外を落とさずに扱う',
      '階層データをたどり、小計と総計を付けた集計表を作る',
      '集計した結果をもとに、別の表をまとめて更新する',
    ],
    start: { id: 'date-trunc-06', label: '月別集計の総合問題から始める' },
    featured: { id: 'window-functions-11', note: '担当者別に集計してから、地域の中で順位を付ける問題です。要件をすべて満たすと正解になります。' },
    tracksHeading: '実務に近い問題',
    tracks: [
      { title: '売上を集計する', body: '期間の区切り、データの無い日、前月との比較を扱います。', questions: [
        { id: 'date-trunc-06', label: '月別に、注文の件数と金額を集計する' },
        { id: 'lag-lead-08', label: '前月より売上が増えた月を、店舗ごとに数える' },
        { id: 'generate-series-08', label: '注文のない日を0円で埋めて、日別の合計を出す' },
        { id: 'rollup-08', label: '地域とカテゴリの合計に、小計と総計を付ける' },
      ] },
      { title: '顧客と社員を分析する', body: '結合してから、条件に合うグループだけを残します。', questions: [
        { id: 'date-filter-06', label: '期間内の合計が基準以上の顧客を選ぶ' },
        { id: 'string-functions-06', label: '表記の揺れた顧客名をそろえて集計する（名寄せ）' },
        { id: 'percentile-cont-08', label: '部署ごとの給与の中央値を比べる' },
        { id: 'with-recursive-08', label: '組織図をたどり、配下の社員を部署別に数える' },
      ] },
      { title: '集計した結果で表を更新する', body: '更新する行を間違えないように、集計と条件を組み立てます。', questions: [
        { id: 'merge-08', label: '入荷記録を商品別に合計し、在庫に反映する' },
        { id: 'update-from-07', label: '部署の平均より低い給与を、平均まで引き上げる' },
      ] },
    ],
    faqs: [
      { question: 'このサイトの上級は、どんな基準で選んでいますか？', answer: '複数の構文を組み合わせる問題だけを集めています。サブクエリ、WITH、日付の集計、ウィンドウ関数と、応用の構文（自己結合、再帰、小計と総計、JSONなど）の章末問題とまとめ問題です。' },
      { question: '解答例と違うSQLでも正解になりますか？', answer: 'なります。採点はSQLの文字ではなく、実行した結果で行います。要件を満たして結果が一致すれば、JOINの代わりにEXISTSを使うような別の書き方でも正解です。' },
      { question: '難しくて手が止まるときは、どうすればよいですか？', answer: '最終的な結果から逆に考え、必要な途中の表を1つずつ作るのが近道です。まず絞り込みと結合だけを実行し、結果を見てから集計や順位付けを足してください。途中のSQLも何度でも実行できます。' },
    ],
  },
};
