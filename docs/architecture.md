# SQL練習 初期設計

## 1. 全体アーキテクチャ

Astroの静的HTMLをCloudflare Workers Static Assetsから配信し、SQL実行だけをブラウザ側へ分離する。

```text
Astro SSG (build time)
  ├─ SQL解説HTML / JSON-LD / 内部リンク
  ├─ 演習一覧・問題HTML
  └─ 問題データをページ単位でJSへ埋め込む
             │
Cloudflare Workers Static Assets（API Workerなし）
             │
Browser
  ├─ CodeMirror 6
  ├─ テーブルスキーマの表示（表名と列名の一覧）
  ├─ Web Worker上のPGlite（問題ごとのin-memory DB）
  ├─ 実行結果ベースのgrader
  └─ localStorage（この端末の進捗・下書きだけ）
```

サーバーに認証・API・DBを置かない。PGliteのWASM処理はWeb Workerへ隔離し、UIスレッドをSQL実行で塞がない。初期段階ではDB自体を永続化せず、ページを離れた後に残るのはlocalStorageの問題IDとSQLだけとする。

ページの責務は次のように分ける。

- `/sql/{syntax}/`: 検索流入と理解。PostgreSQL公式資料を簡略化した解説、節ごとのコード例（「実行環境で開く」から`/playground/`で動かせる）、対応カテゴリがある場合はその場で動く1エディタと本格演習リンク。
- `/practice/`: 難易度、構文、総合問題からの問題選択。全問題名、使い方、FAQもここに置く。
- `/practice/beginner/`、`/practice/intermediate/`、`/practice/advanced/`: 初級・中級・上級の受け皿。向いている人、進め方、埋め込みの1問、その級の問題一覧、FAQ。
- `/practice/100-knock/`: SQL100本ノック。公開中の問題から100問を選び、10問ずつ10組に並べる。問題を新しく作らず、問題ページへ`#knock`を付けてリンクする。`#knock`で開いた問題ページは、何本目かの案内と「次へ」がノックの順番に切り替わる（`global.css`の`.knock-only`。JavaScriptは使わない）。
- `/practice/sites/`: ほかのSQL練習サイトとの比較。画面で確かめた事実だけを、確かめた日付つきで載せる。自分のサイトは数に関わらず最後に置く。
- `/practice/{category}/`: 問題選択。長文SEO解説を置かない。
- `/practice/{category}/{id}/`: SQLを書くプロダクト本体。
- `/playground/`: 設問のない実行環境。サンプルデータ、使い方、できること・できないこと、ほかのデータベースからの書き換え、FAQもここに置く。
- `/postgresql/{feature}/`: PostgreSQL固有構文。一般SQLと分類を混ぜない。

## 2. ディレクトリ構成

```text
src/
  components/                 # Astro UI。エディタ、出典、広告、書籍、進捗
  questions/
    catalog.ts                # 全問題の公開窓口、初歩20問（追加構文は questions/topics/ から自動登録）
    advanced.ts               # GROUP BY以降の要素別・復習47問とCASEの取り込み
    case.ts                   # CASEの基礎・要素・章末・まとめ9問
    coalesce.ts               # NULL・COALESCEの10問
    with.ts                   # WITH（CTE）の6問
    union.ts                  # UNION・UNION ALLの6問
    dateFilter.ts             # 日付で絞り込む6問
    dateTrunc.ts              # 月別集計・DATE_TRUNCの6問
    stringFunctions.ts        # 文字列の連結・切り出し6問
    exists.ts                 # EXISTS・NOT EXISTSの6問
    intersectExcept.ts        # INTERSECT・EXCEPTの6問
    like.ts                   # LIKE（あいまい検索）の6問
    insert.ts                 # INSERT（table-state採点）の6問
    update.ts                 # UPDATE（table-state採点）の6問
    delete.ts                 # DELETE（table-state採点）の6問
    beginnerExtras.ts         # 公開済みの9カテゴリの途中に足した初級26問。既存の問題のidを変えずに差し込む
    exerciseEntries.ts        # like・insert・update・delete・beginnerExtrasが共有するエントリ生成
  data/
    sqlTopics.ts              # 解説ページの静的コンテンツ・SEO情報
    advancedSqlTopics.ts      # GROUP BY以降のガイド掲載順
    caseSqlTopic.ts           # CASEの元の表・SQL・結果表
    coalesceSqlTopic.ts       # NULL・COALESCEの元の表・SQL・結果表
    withSqlTopic.ts           # WITH（CTE）の元の表・SQL・結果表
    unionSqlTopic.ts          # UNION・UNION ALLの元の表・SQL・結果表
    dateFilterSqlTopic.ts     # 日付で絞り込む元の表・SQL・結果表
    dateTruncSqlTopic.ts      # 月別集計・DATE_TRUNCの元の表・SQL・結果表
    stringFunctionsSqlTopic.ts # 文字列操作の元の表・SQL・結果表
    existsSqlTopic.ts         # EXISTS・NOT EXISTSの元の表・SQL・結果表
    intersectExceptSqlTopic.ts # INTERSECT・EXCEPTの元の表・SQL・結果表
    likeSqlTopic.ts           # LIKEの元の表・SQL・結果表
    difficultyPages.ts        # 難易度別ページの文章と、載せる問題
    knockSets.ts              # SQL100本ノックの組、選んだ100問、見出し
    guideFixtures.ts          # ガイドの例で使う表。テストと実行環境で共用
    guideSamples.ts           # ガイドの表と例文を、実行環境で開く形にしたもの
    sampleDatabases.ts        # SQL実行環境のサンプルデータと例文
    playgroundPage.ts         # SQL実行環境のページの文章。できること・書き換え例はテストで実行する
    practiceSites.ts          # SQL練習サイトの比較。確かめた日付、各サイトの事実、目的別のおすすめ
    insertSqlTopic.ts         # INSERTの元の表・SQL・結果表
    updateSqlTopic.ts         # UPDATEの元の表・SQL・結果表
    deleteSqlTopic.ts         # DELETEの元の表・SQL・結果表
  layouts/
    BaseLayout.astro          # canonical / OGP / JSON-LD
  lib/
    types.ts                  # 言語共通coreと翻訳可能copy
    pglite.ts                 # 問題DB lifecycle
    queryResult.ts            # 問題の実行結果の形（同じ名前の列も分けて持つ）
    textParsers.ts            # 日時とJSONを、PostgreSQLが返した文字のまま受け取る
    sandboxRunner.ts          # SQL実行環境の実行と表の一覧。Workerとテストで共用
    sandboxDatabase.ts        # SQL実行環境のWorkerの開始・実行・停止
    sandboxShare.ts           # SQL実行環境の共有リンク（URLの # より後ろ）
    sqlEditor.ts              # 問題と実行環境で共通のCodeMirror
    sqlErrorHelp.ts           # PostgreSQLのエラー文に添える日本語の説明
    grader.ts                 # 結果・将来の状態採点
    progress.ts               # localStorage唯一の窓口
    progressView.ts           # 一覧ページの進捗表示（正解数、正解済みの印）
    difficulty.ts             # 初級・中級・上級の分け方
    knock.ts                  # SQL100本ノックの何本目か、前後の問題
    jsonLd.ts                 # FAQとパンくずの構造化データ
    questionText.ts           # 設問の文の見せ方と、問題ページのmeta description
    tableCell.ts              # 表のセルの折り返し方。ガイドと実行結果で共用
    affiliateOffers.ts        # 商品情報の一元管理
  pages/
    sql/[slug].astro
    practice/beginner.astro ほか  # 難易度別。中身は components/DifficultyPage.astro
    practice/100-knock.astro  # SQL100本ノック
    practice/[category].astro
    practice/[category]/[id].astro
    postgresql/[slug].astro
    playground.astro          # SQL実行環境。中身は components/SqlSandbox.astro
    playground/guides.json.ts # ガイドの表と例文。実行環境が、初めて使うときに読み込む
  workers/
    pglite.worker.ts          # 練習問題のDB
    sandbox.worker.ts         # SQL実行環境のDB
docs/
  architecture.md
```

ガイドと演習の公開窓口はそれぞれ`sqlTopics.ts`と`catalog.ts`に保ち、GROUP BY以降のコンテンツは別ファイルから取り込む。CMSや独自ローダーは導入しない。演習一覧の件数とmeta descriptionの合計はカタログから算出する。

## 3. 主要な型

`QuestionCore`は言語共通で、`QuestionTranslation`は翻訳対象である。ビルド時にロケールを解決し、UIが使う`Question`へ平坦化する。

```ts
type QuestionCore = {
  id: string;
  slug: string;
  category: QuestionCategory;
  level: 1 | 2 | 3 | 4 | 5;
  setupSql: string;
  starterSql?: string;
  expectedResult: { columns: string[]; rows: Record<string, unknown>[] };
  grading: Grading;
  tags: string[];
  compatibility: SqlCompatibility;
  source: QuestionSource;
};

type QuestionTranslation = {
  title: string;
  description: string;
  requirements?: string[];
  hints: string[];
  explanation: string;
  solutionSql: string;
};
```

`setupSql`、期待結果、採点、互換性、出典は翻訳に重複させない。英語展開時は`translations.en`を増やし、`/en/`用ページ生成に渡す。

## 4. PGlite初期化方針

- 問題画面に入ったときにWeb Workerと`memory://` PGliteを作る。
- `DROP SCHEMA public CASCADE; CREATE SCHEMA public;`の後に`setupSql`を実行する。
- ユーザーSQLの実行直前にも必ず同じリセットを行う。連続試行やDMLの副作用を持ち越さない。
- 「DBをリセット」でも同じ処理を呼ぶ。
- ページ離脱時にPGlite接続を閉じる。
- IndexedDB / OPFSは使わない。PGlite DBは一時データ、SQL下書きはlocalStorageという境界を維持する。

MVPでは1問題画面に1エディタ・1 Worker。複数ミニ問題の同時表示でWASMインスタンスを増やさない。

### SQL実行環境（`/playground/`）のDB

- 練習問題と違い、表と変更は「表を最初に戻す」を押すまで残す。
- `execProtocol`で応答を1件ずつ受け取り、文ごとの結果、通知、エラーの位置、トランザクションの状態を画面に渡す。1つの結果で画面に出すのは1,000行まで。
- 止める手段は、Workerごと終わらせて作り直すこと。「停止」「表を最初に戻す」「データの切り替え」と、60秒の時間切れ、`COPY ... FROM STDIN`などでPGliteが落ちたときは、すべてこの作り直しで復帰する。
- 共有リンクのSQLは自動では実行しない。結果、表名、エラーは`textContent`で出し、HTMLとして解釈させない。
- 時刻の表示は日本時間（`SET TIME ZONE 'Asia/Tokyo'`）。
- ガイドのSQLは`/playground/#data=sql-{slug}&example={番号}`で開く。番号は`guideSamples.ts`の並びから自動で決まり、データにないSQLへリンクしようとするとビルドが止まる。ガイドの例文はどれも最初の表から始めるため、例文のボタンは、前の実行で表が変わっているときだけ作り直してから実行する。

## 5. SQL採点ロジック

1. 初期DBへ戻す。
2. ユーザーSQLをPGliteで実行する。
3. `mode: result`は最終結果セット、`mode: table-state`はユーザーSQLの実行後に`stateQuery`（例：`SELECT * FROM products ORDER BY id`）を実行した結果を採点対象にする。`SqlPlayground.astro`は同じ結果を実行結果欄に「更新後：N行」として表示し、`catalog.test.ts`も同じ手順で全模範解答と誤答を検証する。`stateQuery`が失敗するのは、採点で読むビューがまだ無いときである。このときはSQLのエラーとして扱わず、結果を表示したまま「「open_lessons」がまだありません」と伝える（`grader.ts`の`explainStateError`）。
4. 列、行数、各値を比較する。
5. 設定に応じて行順・列順を無視し、数値許容誤差を適用する。
6. `acceptableResults`のいずれかに一致すれば正解とする。

文字列として返るPostgreSQLの`numeric`や`bigint`と期待値のnumberは、比較時だけ正規化する。表示値やDB値は変更しない。順序が問題の要件なら`compareRowOrder: true`にし、ORDER BYを書かない偶然の並びを正解にしない。

SQL文字列解析による構文強制はMVPではしない。同じ結果を返す妥当な別解を受け入れる。特定構文の利用を学習上必須にしたい場合は、将来`constraints`を別軸で追加し、結果採点と混ぜない。

## 6. AstroでのSEOページ生成

`sqlTopics`を`getStaticPaths()`に渡し、1構文1静的ページを生成する。`BaseLayout`へページ別title、description、canonical、OGP、ArticleとBreadcrumbListのJSON-LDを渡す。

解説ページは基本構文、具体例、節ごとのコード例、必要な場合だけ間違い、関連構文、FAQ、公式参考文献を持つ。本格演習と同じ文章を複製せず、演習側は問題文と作業UIに絞る。詳細な編集ルールと追加手順は`docs/sql-guide.md`を参照する。canonicalの本番originは公開ドメイン確定時に`astro.config.mjs`の`site`を変更する。

## 7. 演習ページ

カテゴリ一覧 → 問題一覧 → 個別問題の3層。カテゴリ一覧と個別問題からは、難易度別の3ページへもリンクする。個別問題の見出し（h1）は「WHEREのSQL練習問題1：=で絞り込む」の形で、ガイドなどに埋め込むときは問題名だけのh2にする。個別画面は、PCでは左にコンパクトなCodeMirrorと実行結果、右にテーブルスキーマを並べ、ヒント・解説・次問題をその下へ置く。スマートフォンでは縦に積む。スキーマはPGliteの`information_schema`から取得し、全テーブル・全列を常時表示するため、問題データと表示内容がずれない。サンプル行は表示せず、SQLを書く領域を主役にする。

URLクエリで問題を切り替えず、`/{id}/`をSSGする。これによりリロード、履歴、静的配信が単純になる。個別問題は当初`noindex,follow`としていたが、検索の入口を増やすため2026-11-13にインデックス対象へ変更し、sitemapにも含めた。同名の問題があるため、titleはカテゴリ名と問題番号を含めて一意にする（表示名は`src/lib/categories.ts`で一元管理）。

出題順・難易度構成・タイトルの付け方の編集ルールは`docs/practice-guide.md`を参照する。

## 8. localStorage

練習問題の記録は`sqlrenshu:progress:v1`、SQL実行環境の書きかけのSQLは`sqlrenshu:playground:v1`に保存する。キーはこの2個に限る。

```ts
type ProgressState = {
  version: 1;
  solvedIds: string[];
  lastSqlByQuestion: Record<string, string>;
  lastQuestionId?: string;
  theme?: 'light' | 'dark' | 'system';
};
```

CodeMirrorの変更は500ms debounceで保存する。メール、氏名、IPなどの個人情報は保存しない。UI文言は常に「この端末での進捗」とし、同期を期待させない。スキーマ変更時はversionを上げ、明示的な移行関数を追加する。

## 9. Cloudflare Workers Static Assets

Astroは`output: static`、Cloudflare adapterなし。`pnpm build`の`dist/`を`wrangler.jsonc`のassets.directoryへ指定し、Worker entrypointやbindingsは置かない。D1、KV、R2は使わない。

```jsonc
{
  "name": "sqlrenshu",
  "compatibility_date": "2026-09-04",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "404-page"
  }
}
```

本番のデプロイは GitHub の `main` への push を受けた Cloudflare Workers Builds が行う。Build command は `pnpm test && pnpm build`、Deploy command は `pnpm exec wrangler deploy`。解析タグ用の `PUBLIC_CF_ANALYTICS_TOKEN` は Cloudflare のビルド変数に登録する。ハッシュ付き `/_astro/*` は `_headers` で immutable cache にする。

## 10. MVP実装順序

1. 型、共通fixture、PGlite Worker、DBリセット。
2. CodeMirror、実行結果表、PostgreSQLエラー、キーボード実行。
3. grader単体テスト、結果順序あり・なし、numeric正規化。
4. SELECT・ORDER BY各5問で問題追加フローを確定。
5. 全29通常問題。
6. 7つの解説SSGとカテゴリ・個別演習導線。
7. localStorage進捗、下書き、トップの即時演習。
9. AdSlot、BookRecommendation、BookListと商品一元管理。
10. モバイル、アクセシビリティ、全静的ルート、Cloudflare previewを確認して公開。

初期実装は上記1〜9の薄い縦切りを含む。現在はSQLガイド63本、PostgreSQL固有機能のガイド5本、練習問題465問。全問の模範解答をPGliteで検証する。INSERT・UPDATE・DELETEは実行後の行を、CREATE TABLE・ALTER TABLE・CREATE INDEXはカタログの定義を、CREATE VIEWは作ったビューをSELECTした結果を、`stateQuery`で取得して採点する。EXPLAINは、返った実行計画の行、またはインデックス作成後の実行計画（`stateQuery`にEXPLAINを置く）で採点する。PGliteは`enable_seqscan = off`で起動するため、ブラウザ・ビルド・テストのDBは`src/lib/createDatabase.ts`でPostgreSQLの既定値（on）に戻してから使う。GROUP BY以降のガイドも基本構文・本文・Tips・間違いの各SQLを実行検証する。実ブラウザでの編集・採点操作のE2Eと正式ドメイン設定は公開前の確認事項である。
