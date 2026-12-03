# 調査ノート

検索語と競合を調べた結果を置く場所。調べ方は `.claude/skills/pdca/deep-dive.md`、運用の状態は `docs/operations.md` にある。

月曜の「調査の回」で更新し、木曜の「実装の回」で「仕様」を上から実装する。

## 仕様と実装状況

12/3 に EXISTS、INSERT、CREATE INDEX を実装した。LATERAL は最新注文・未注文の顧客・絞り込みの位置・同額時の順序・期間指定・集計の6問を追加した。仕様4の EXPLAIN は実装待ち。以下に各テーマの調査時の仕様を残す。

### 仕様1: `/sql/exists/` に6節を足す

- 優先度: 高
- 種類: 既存ページの加筆。title と description は変えない
- 対象の検索語: not exists（表示40、順位10.3）、postgresql not exists（7、6.6）、sql not exists（3、11.3）。ページ全体は表示82、順位11.5（10/31〜11/27）。表示のあるガイドの中で、まだ手を入れていない最大のページ
- 根拠: 11/30 に競合7本を読んだ。自分のページは h2 が4節で、CASE（11/21 に7節を足した）や UNION より薄い。競合が扱い自分に無いのは、UPDATE・DELETE での EXISTS（4本）、IN との違い（5本、どれも浅い）、JOIN との比較（3本）と LEFT JOIN ... IS NULL への書き換え（2本）、SELECT 句や CASE の中の EXISTS（2〜3本）、性能（深いのは RJC の1本）。サジェストに「not exists 遅い」「not exists left join パフォーマンス」「not exists not in 違い」「sql exists select句」「sql exists in」がある。NOT IN と NULL の実例、相関を外した場合、演習は自分のほうが強い
- 足すもの:
  - h2「NOT EXISTS・NOT IN・LEFT JOIN ... IS NULL の3つの書き方を比べる」: 注文のない顧客を3通りで書き、結果が同じになる例。続けて、サブクエリ側に NULL があると NOT IN だけ0件になる例（今の「よくある間違い」の内容をここへ移し、結果表を付ける）。使い分けを1段落
  - h2「EXISTS と IN の違い」: 同じ結果になる例を並べる。複数の列で突き合わせるとき、相関条件に等号以外を使うときは EXISTS、値のリストなら IN
  - h2「NOT EXISTS は遅いのか：実行計画で確かめる」: NOT EXISTS と LEFT JOIN ... IS NULL の EXPLAIN を並べる。PostgreSQL がどちらも Anti Join にするかを PGlite で実行して確かめ、実際の出力を載せる。表が小さいので時間の比較はせず、計画の形だけを見せると断る。NOT IN の計画も実行して確かめ、違いがあれば書く
  - h2「SELECT 句と CASE の中で EXISTS を使う」: 顧客ごとに「注文あり」の真偽の列を出す例、CASE で文字に変える例
  - h2「UPDATE・DELETE の WHERE で EXISTS を使う」: 例を各1つ（節は同じ初期状態から始まる）。`/sql/update-from/` と `/sql/delete-using/` へリンク
  - h2「NOT EXISTS の入れ子で『すべて〜である』を表す」: 「注文がすべて支払済みの顧客」。今の3節目（EXISTS は「すべてが paid」ではない）から続ける。注文が0件の顧客も条件を満たす点を結果表で見せる
  - FAQ 2件: 「SELECT 1 と SELECT * で結果は変わるか」「EXISTS と IN はどちらが速いか」（計画は PostgreSQL が決める。断定しない）
  - `related` に `not-in`、`update-from`、`delete-using` を足す（今は `/sql/not-in/` へのリンクが無い）
- 入れないもの: 他製品の構文の違い、時間の実測、HAVING と INSERT での EXISTS
- 確かめること: 公式の「サブクエリ式」（EXISTS、IN、NOT IN）で、NOT IN と NULL の評価と、EXISTS のサブクエリの出力リストが無視されることを確かめる。Anti Join になるかは PGlite の EXPLAIN の実物で確かめる（UNION のガイドで EXPLAIN の出力を載せた前例がある）。演習に問題を足すかは、`src/questions/exists.ts` の ID の採番を見てから決める（途中に足すと章末問題の URL が変わるなら足さない）
- 評価: 実施の28日後に、`/sql/exists/` の表示と「not exists」の順位、「遅い」「left join」「not in」「select」を含む検索語が出るかを見る

### 仕様2: `/sql/insert/` に5節を足す

- 優先度: 中
- 種類: 既存ページの加筆。title と description は変えない
- 対象の検索語: sql insert文（表示5、順位9.6）、insert into values（4、8.0）、sql insert into values（1、10.0）、insert into 書き方（1、17.0）。ページ全体は表示20、順位9.0（10/31〜11/27 でも同じ）
- 根拠: 11/23 に読んだ競合9本のうち、列名省略の危険は4本、NULL は3本が明確に扱う。エラーを実際の文面で見せるのは3本、自動採番を詳しく扱うのは1本、引用符のエスケープは2本、日付の書き方は0本。自分のページは「よくある間違い」が文章だけで、エラーの実物が無い。サジェストに「sql insert文 null」「nullを入れる」「省略」「自動採番」がある。複数行、INSERT ... SELECT、RETURNING、DEFAULT は扱い済み
- 足すもの:
  - h2「列名のリストを省略する書き方と、その危険」: 全列を定義順に書けば通る例。値が足りないとき PostgreSQL がどう扱うかを実行で確かめて書く（競合の RJC の記述に食い違いがあるという報告があり、ここは正確に書けば差になる）
  - h2「NULL を入れる」: VALUES に NULL と書く形と、列を省略する形。NOT NULL の列に入れたときのエラー例
  - h2「連番の列（SERIAL、GENERATED ... AS IDENTITY）は省略して自動で振る」: 例で使う表に連番の列が無ければ、節の中で小さな表を作る。DEFAULT キーワードを書く形も
  - h2「文字列と日付の書き方」: 単引用符、文字列の中の単引用符は2つ重ねる、日付は 'YYYY-MM-DD'
  - 「よくある間違い」を `failing` のエラー例に置き換える: 主キーの重複、列数と値の数の不一致、型の不一致（文面は PGlite の実物）
  - FAQ 1件: 複数行の INSERT は1行でも失敗すると全行が入らない（本文にあるが FAQ に無ければ）
- 入れないもの: 速度の実測、COPY、他製品の UPSERT（ON CONFLICT は `/postgresql/on-conflict/` へのリンクで足りる）
- 確かめること: 公式の INSERT のページで、列リストを省略したときの値の対応（「先頭から N 列」）と DEFAULT VALUES、IDENTITY 列への明示的な値（OVERRIDING）を確かめる。PGlite で SERIAL と IDENTITY が動くこと
- 評価: 実施の28日後に、`/sql/insert/` の表示と「sql insert文」の順位、「null」「自動採番」「省略」を含む検索語が出るかを見る

### 仕様3: `/sql/create-index/`（新規）と演習

- 優先度: 中
- 種類: 新しいガイド1本と、演習カテゴリ `create-index`（8問が目安）。URL は `/sql/index/` にしない（一覧の `index.html` と紛らわしい）
- 対象の検索語: Search Console にはまだ出ていない。サジェストは「sql インデックス」とは、わかりやすく、確認、使い方、仕組み、作り方、削除、デメリット、貼り方（11語）。11/21 の品ぞろえ比較で、競合9サイト中5サイトが持ち自分に無いテーマ
- 根拠: 11/30 に競合12本を読んだ。入門の記事は実行結果が無いものが多く（EXPLAIN の実物をテキストで載せるのは4本で、どれも「効かない条件」に絞った記事）、MySQL 前提か製品不明が半分。PostgreSQL での確認方法は1本、DROP INDEX は3本、UNIQUE は3本、主キーで自動で作られることは2本（一言）。「貼る → EXPLAIN で Seq Scan が Index Scan に変わる」を1本の流れで見せる日本語の記事は、読んだ範囲に無い。実行環境は0本、練習問題は0本
- 足すもの（h2）:
  - 「インデックスとは：探す列の索引」: 仕組みは短く（B-tree は名前と「並び順を持つ」まで）
  - 「CREATE INDEX でインデックスを作る」
  - 「作ったインデックスを確認する」: `pg_indexes` を SELECT する（psql の `\d` は PGlite で使えないので、使えないと書く）
  - 「主キーと UNIQUE には自動でインデックスが付く」: CREATE TABLE 直後の `pg_indexes` を見せる
  - 「EXPLAIN で使われているか確かめる」: 作る前の Seq Scan と作った後の計画を並べる。行数が少ないと作っても Seq Scan のままになるので、`generate_series` で行を増やした表を節の中で作る。必要なら ANALYZE を実行する。出力が安定する条件を PGlite で先に確かめる
  - 「複数の列のインデックスと列の順序」: 先頭の列で絞る条件には使われ、2列目だけの条件では使われにくいことを EXPLAIN で見せる
  - 「UNIQUE インデックスで重複を防ぐ」: 重複を入れたときの `failing` のエラー例
  - 「インデックスが使われない書き方」: 列に関数をかける、前方一致でない LIKE、型の変換。それぞれ EXPLAIN の実物で確かめ、実際に使われなかったものだけを書く（競合の記事に不正確の疑いがある箇所。照合順序によって前方一致の LIKE でも使われないことがあるので、PGlite の挙動をそのまま書く）
  - 「式インデックスと部分インデックス」: 各1例
  - 「DROP INDEX で削除する」
  - 「インデックスのデメリットと、どの列に作るか」: 更新のたびに保守が要る、容量。WHERE、JOIN、ORDER BY に使う列、値の種類が多い列
  - FAQ: 何個まで作ってよいか（数の目安は書かず、判断のしかたを書く）、外部キーの列に自動で付くか（付かない。公式で確かめる）
- 演習: 採点が「変更後の表の定義」の比較なら、インデックスを比べられるかを先に確かめる。比べられなければ、`pg_indexes` の結果で採点する形にする
- 入れないもの: GIN、GiST、BRIN などの種類の解説（名前を挙げて公式へリンク）、INCLUDE、CONCURRENTLY、REINDEX、他製品の構文
- 確かめること: 公式の「インデックス」の章（複数列、一意、式、部分）と CREATE INDEX。外部キーにインデックスが自動で作られないこと。計画はすべて PGlite の実物
- 評価: 実施の28日後に、インデックスされるか、表示回数、出る検索語（インデックス、貼り方、create index、確認、削除）を見る

### 仕様4: `/sql/explain/`（新規）と演習

- 優先度: 中（仕様3の後。仕様3の「EXPLAIN で確かめる」節から送る）
- 種類: 新しいガイド1本と、演習カテゴリ `explain`。インデックスと1本にまとめない（競合は別のページで扱い、検索語も「貼り方、削除」と「見方、コスト」で分かれる）
- 対象の検索語: Search Console にはまだ出ていない。サジェストは「sql 実行計画」とは、見方、コスト、コスト 目安、読み方、確認方法。「postgresql explain」analyze、analyze 見方、buffers、cost 目安、実行時間、オプション
- 根拠: 11/30 に競合8本を読んだ（うち2本はスライド、1本は Oracle、1本は機械翻訳のベンダー文書）。Seq Scan は8本すべてが扱うが、Index Scan は4本、結合方式は4本（説明があるのは3本）、Sort は1〜2本、Aggregate は1本、見積もりと実測のずれは3〜4本、EXPLAIN ANALYZE が実際に実行される注意は4本。出力の例は1〜2ノードに偏る。PostgreSQL 向けの練習問題は0本、実行環境は0本
- 足すもの（h2）:
  - 「EXPLAIN で実行計画を見る」: 1行の Seq Scan から始める
  - 「cost、rows、width の意味」: cost は時間ではなく見積もりの単位、最初の数字と2つ目の数字。「目安」の数字は書かず、同じ問い合わせの書き換え前後で比べるものだと書く
  - 「字下げの深いところから読む」: 2〜3段の計画で読む順を示す
  - 「Seq Scan、Index Scan、Index Only Scan、Bitmap Scan」: それぞれが出る問い合わせを PGlite で作る。出せなかったものは名前と説明だけにする
  - 「結合の方式：Nested Loop、Hash Join、Merge Join」: 同上
  - 「Sort と Aggregate」: ORDER BY、GROUP BY の計画。`/sql/union/` の実行計画の節へリンク
  - 「EXPLAIN ANALYZE で実際の行数と時間を見る」: actual time、rows、loops。時間は実行ごとに変わるので、結果表は時間を出さない形（`EXPLAIN (ANALYZE, TIMING OFF, SUMMARY OFF)` が PGlite で動くか確かめる）にするか、「実行するたびに変わる」と断って載せる
  - 「EXPLAIN ANALYZE は文を実際に実行する」: UPDATE や DELETE は BEGIN と ROLLBACK で囲む。実行して行が戻ることを見せる
  - 「見積もりと実際の行数がずれるとき」: ANALYZE で統計を更新する前後の rows を比べる（PGlite で差が出る例を作れた場合だけ載せる）
  - FAQ: cost の目安はいくつか、BUFFERS とは（1段落。PGlite で動くか確かめる）
- 演習: 答えが計画の文字列だと採点しにくい。「計画が Index Scan になるようにインデックスを作る」（仕様3の採点を流用）か、「同じ結果で Sort の無い書き方にする」の形を検討する。採点できる形が作れなければ、演習は付けずにガイドだけ出し、仕様3の演習へ送る
- 入れないもの: work_mem などの設定、auto_explain、JSON 形式の出力、他製品の実行計画
- 確かめること: 公式の「EXPLAIN の利用」と EXPLAIN のリファレンス（オプション、cost の定義）。出力はすべて PGlite の実物で、版（17 系）を本文に書く
- 評価: 実施の28日後に、インデックスされるか、表示回数、出る検索語（実行計画、explain、見方、cost）を見る

次に仕様にする候補（上から）。

- ビュー（新しいガイド）: 競合9サイト中6サイトが持つ。サジェスト5語（とは、作成、テーブル 違い、更新、確認）
- DISTINCT ON の競合調査: `/postgresql/distinct-on/` は表示20、順位8.1で変わらず
- LATERAL の演習は12/3に追加。ガイドは「postgresql lateral」「left join lateral」系の検索表示と、演習ページへの訪問を追う
- NULL と空文字: 「postgresql null 空文字」（表示4、順位11.2）が問題ページ coalesce-03 に出ている。`/sql/coalesce/` に「空文字はNULLではない」の節はあるが、サジェストの「判定」「変換」「置き換え」（NULLIF と COALESCE の組み合わせ）を扱っているかは未確認。`/sql/nullif/` と合わせて読む
- COUNT、BETWEEN の専用ページ: `/sql/distinct/` の評価（2026-12-19）を見てから
- CASE の演習に AND・OR の問題を足す: `case` カテゴリは問題の ID が並び順で決まるため、途中に足すと章末問題の URL が変わる。足すなら採番の仕組みを先に直す

## 検索語の機会

Search Console の直近28日（2026-10-22〜11-18）のページ別と検索語別から。11/23 に 10/24〜11/20 の数字で見直した行は「状態」に日付を入れた。表示は 11/15 から1日50〜100に増えており（それまでは10前後）、多くのページは4日分の数字である。

| テーマ | ページ | 28日の表示、順位 | 主な検索語（表示、順位） | 型 | 見立て | 状態 |
|---|---|---|---|---|---|---|
| CASE | `/sql/case/` | 133、8.9 | sql case文（15、10.3）、sql case 文（3、18.3）、sql case null（3、13.7）、oracle sql case（3、23.0） | 伸ばせる、派生の検索語 | 11/21 に競合調査し、複数条件、LIKE、入れ子、WHERE、ORDER BY、UPDATE の7節を足した | 評価待ち（12/19） |
| UNION ALL | `/sql/union/` | 53、9.9 | union all（19、8.0）、union union all 違い 系（各2、約10）、sql union all order by（2、10.0） | 伸ばせる、派生の検索語 | 11/21 に競合調査し、出所の列、GROUP BY、重複の件数、実行計画の4節とエラー例を足した | 評価待ち（12/19） |
| INNER JOIN | `/sql/inner-join/` | 53、6.8 | inner join（19、9.3） | 伸ばせる | 11/13 に LEFT JOIN との比較を足した。12/11 の評価まで触らない | 評価待ち |
| SELECT | `/sql/select/` | 35、6.8 | 検索語は匿名化されていて見えない | 伸ばせる | 前回は順位50より下で見送りにしたが、ページの平均順位は6.8に上がった。どの語で出ているかを次回確かめる | 未調査 |
| ON CONFLICT | `/postgresql/on-conflict/` | 28、6.0 | on conflict do nothing（4、7.2） | 伸ばせる | DO NOTHING、DO UPDATE、MERGE を扱い済み。内容の不足は見当たらない。順位の推移を見る | 様子見 |
| RETURNING | `/postgresql/returning/` | 28、7.1 | postgresql returning（4、7.5）、returning postgres（3、6.0）、postgresql update returning（2、8.0） | 伸ばせる | INSERT、UPDATE、DELETE の例を扱い済み。同上 | 様子見 |
| DISTINCT ON | `/postgresql/distinct-on/` | 20、8.1 | sql distinct on（2、9.5） | 伸ばせる | 表示は 11/15 以降に出た。競合調査の候補 | 未調査 |
| NOT EXISTS | `/sql/exists/` | 82、11.5（11/30） | not exists（40、10.3）、postgresql not exists（7、6.6）、sql not exists（3、11.3） | 伸ばせる、派生の検索語 | 11/30 に競合7本を読んだ。h2 は4節だけで、LEFT JOIN ... IS NULL との比較、IN との違い、性能、SELECT 句と CASE、UPDATE・DELETE が無い。11/21 の「不足は見当たらない」は競合を読まずに出した判断で、誤りだった | 仕様1（11/30） |
| INSERT | `/sql/insert/` | 20、9.0 | sql insert文（5、9.6）、insert into values（4、8.0） | 伸ばせる、派生の検索語 | 11/23 に競合9本を読んだ。列名省略の危険、NULL、連番、リテラル、エラーの実物が無い | 仕様2（11/23） |
| LATERAL、FILTER | `/postgresql/lateral/`、`/postgresql/filter/` | 14、7.3／10、6.8 | postgresql join lateral（1、4.0）、sql count filter（1、9〜10） | 伸ばせる | PostgreSQL 固有機能は順位6〜8にそろっている | 未調査 |
| 文字列関数 | `/sql/string-functions/` | 11、14.2 | postgresql substring（1、89） | 意図に合っていない | 関数ごとのページを求められている可能性がある | 未調査 |
| NULL と空文字 | `/sql/coalesce/`（出ているのは問題 coalesce-03） | — | postgresql null 空文字（4、11.2） | 派生の検索語 | `/sql/coalesce/` に「空文字はNULLではない」の節がある（11/23 に見出しで確認）。判定、変換、置き換えまで扱うかは未確認 | 候補（11/23） |
| DELETE USING、IS DISTINCT FROM | `/sql/delete-using/`、`/sql/is-distinct-from/` | — | is distinct from（6、8.5）、sql delete using（2、3.5） | 伸ばせる | ガイドは両方ある（11/23 に確認）。検索に出ているのは一覧と問題ページで、ガイドはまだ出ていない。インデックス待ち | 様子見（11/23） |
| ウィンドウ関数 | `/sql/window-functions/` | 11、4.7 | 検索語は見えない | 伸ばせる | 前回の順位55〜65から上がった。表示が少ないので様子を見る | 様子見 |
| SQL の練習（サイト全体） | `/`、`/practice/` | 31、1.7／22、5.4 | 見えない（トップのクリック25は指名検索と思われるが未確認） | 受け皿が無い | サジェストに「sql 練習サイト」「sql 練習問題 初心者／上級」「sql 練習 ブラウザ」がある。`/practice/` が順位5.4で出始めた | 未調査 |

気づいたこと。

- クリック29のうち25はトップページ。ガイドは表示が付き始めた段階で、クリックはほぼ0。順位6〜10に固まっているので、1ページ目の上半分に上げることが当面の課題。
- 表示の件数が少なく（多くのページは4日分）、CTR の低さから title の良し悪しは判断できない。title と description は今回変えない。
- EXISTS、RETURNING、ON CONFLICT は、検索語に出ている論点をすでに扱っている。足すものが無いページは、インデックスが進むのを待つ。
- `http://` の URL が検索結果に約9件出ている。`http://sqlrenshu.com/` が 200 を返し、`https://` へ転送されていない（canonical は `https://`）。Cloudflare の設定変更をユーザーに依頼した。
- 直近7日の訪問は Bing 37、直接32、Google 10。Bing の検索語は見えていない。

- （11/23）表示は 11/16〜17 の1日約105を山に、11/18 が76、11/19 が54に下がった（11/20 の16は集計途中の可能性）。順位は8〜9で変わらない。新版のインデックス直後の一時的な山か、定着するかは次週に見る。
- （11/23）検索語は73行に増えた（11/13 は90日で約50行）。上位は union all（27、8.0）、inner join（23、9.5）、sql case文（20、10.2）、not exists（8、10.0）。どれも順位8〜10で、クリックは0。
- （11/23）直近7日でよく読まれたのは `/practice/`（111 PV、訪問42）と select、order-by、like、group-by の問題。訪問の入口は `/practice/` がトップページ（21）の2倍。

- （11/30）検索（10/31〜11/27）は表示1240、クリック39、平均順位9.0。表示は 11/23 の614から2倍。日別では 11/24〜26 が125、154、192で、11/16〜17 の山（約105）を超えた。11/20〜22 の谷（12〜23）は一時的だった。
- （11/30）検索語は139行（11/23 は73行）。上位は union all（128、7.2、クリック1）、inner join（93、10.2）、sql case文（53、9.6）、not exists（40、10.3）、sql distinct（26、12.0）。ページ別は `/sql/union/` 239、`/sql/case/` 203、`/sql/inner-join/` 131、`/sql/distinct/` 103、`/sql/exists/` 82、`/postgresql/lateral/` 60。クリック39のうち26はトップで、ガイドは合計6。
- （11/30）`/sql/distinct/`（11/21 公開）は9日で表示103、順位17.0。「sql distinct」は12.0だが、「select distinct」（10、20.3）「sql select distinct」（5、27.8）が低い。見出しには「SELECT DISTINCT」が1つある。公開直後なので 12/19 の評価まで触らない。
- （11/30）個別の問題ページが検索に出始めた（ページ別102行のうち約50行、どれも表示1〜7）。create-table、alter-table、delete-using、is-distinct-from、insert の問題が多い。`http://` の URL はまだ15行ある（11/21 に HTTPS へ転送済み。再クロール待ち）。
- （11/30）直近7日の訪問は直接110、Bing 65、Google 19、classroom.google.com 14（11/22〜29 の8日）。classroom の14はすべてトップページへの流入（11/25 の1日だけ）。Bing は65のうち39が `/practice/`。よく読まれたのは select、order-by、where、like、group-by の問題を順に解く流れ（各20〜38 PV）で、授業で使われた可能性がある（未確認）。

次の競合調査の候補（上から）: LATERAL、DISTINCT ON、ビュー、SQL の練習（トップと `/practice/`）。

## 競合

2026-11-21 に CASE と UNION の2テーマで、計18ページを読んだ。WebSearch は日本での Google の順位を返さないので、順位は記録していない。

| サイト | 種類 | 強いテーマ | 弱いところ | 最後に見た日 |
|---|---|---|---|---|
| RJC（r-jc.jp） | 企業ブログ | CASE、UNION の両方で最も深い。PostgreSQL と MySQL で実行した結果、エラー文、落とし穴、早見表、FAQ | 長い。実行環境と練習問題が無い。採用の案内が入る | 2026-11-21 |
| 覚え書き.com（write-remember.com） | 個人ブログ | CASE の複数条件、UNION の判断基準。Q&A 形式 | 表も実行結果も無い。Oracle 表記 | 2026-11-21 |
| 侍エンジニアブログ（sejuku.net） | スクールのメディア | CASE、UNION の入門。知名度がある | 浅い（NULL、集計が無い）。2024年から更新なし。誘導が多い | 2026-11-21 |
| CodingLS（codingls.com） | 個人ブログ | UNION の論点が広い（性能、NULL、JOIN、製品別の表） | 結果表がほぼ無い。記述に食い違いがある | 2026-11-21 |
| ぽこの日常（poko-everyday.com） | 個人ブログ | UNION の性能差を EXPLAIN で説明。更新が新しい | MySQL だけ。論点が狭い | 2026-11-21 |
| TECH PLAY、ENGINEER.CLUB、SE学院、ITSakura | メディア、個人サイト | CASE の入門。UPDATE、入れ子、LIKE を扱う | 結果表が無い、または例に誤りがある。古い | 2026-11-21 |

| アナリティクス沖縄、JavaDrive（PostgreSQL 講座）、Kemmy's Blog、smpl-rfrns、Qiita の2本 | 個人、企業ブログ | ALTER TABLE の構文の一覧 | 結果もエラー文もほぼ無い。誤りがある（smpl-rfrns は「PostgreSQL は型を変更できない」と書く）。2016〜2023年のものが多い | 2026-11-23 |
| SINT、@IT、sql-reference、Qiita のドリル | 企業ブログ、メディア | INSERT の入門。Qiita のドリルだけ練習10問つき | 基本形だけ、または古い（2010、2012年） | 2026-11-23 |
| techmania、sejuku、pointsandlines、sqlhub（Oracle）、TECHSCORE、Qiita の1本、RJC（サブクエリの記事） | メディア、個人、企業ブログ | EXISTS の入門。techmania と Qiita は UPDATE・DELETE・CASE での利用まで。RJC は NOT IN の NULL、JOIN への書き換え、EXPLAIN ANALYZE の比較 | NULL を扱うのは2本。性能は RJC 以外は一般論。MySQL か Oracle、または製品不明。練習問題は0本 | 2026-11-30 |
| クラスメソッド（DevelopersIO）の4本、issoh.co.jp の2本、ちょげぶろぐの2本、Zenn の2本、Qiita の3本、gihyo、Heroku、Guru99、AWS、スライド2本、@IT | 企業ブログ、個人、ベンダー文書 | インデックスと実行計画。クラスメソッドは PostgreSQL 17 の EXPLAIN の実物を載せる。issoh は複合インデックスと実行計画の読み方が広い | インデックスの入門は実行結果が無いものが多い。実行計画は1〜2ノードの例に偏る。MySQL、Oracle、製品不明が混じる。2009〜2017年のものがある | 2026-11-30 |

11/21 に読んだ18ページのどれにも、その場で実行できる環境と練習問題は無かった。11/23 に INSERT と ALTER TABLE で各9本を読んだ（RJC と CodingLS は両方で最も広い）。実行環境は0本、練習問題は Qiita のドリル1本だけ。読み取りは Sonnet に任せ、WebFetch の要約越しなので、見出しの階層と「載っていない」という判定には漏れがありうる。11/30 に EXISTS で7本、インデックスで12本、実行計画で8本を読んだ（ほかに2本は 403 で取得できず）。実行環境は0本、PostgreSQL 向けの練習問題は0本。WebSearch は日本での順位を返さず、指定した検索語では日本語のページがあまり出なかったため、読んだ27本が実際の上位とは限らない。

### サイト全体の品ぞろえの差（2026-11-21）

目次か sitemap を読めた日本語の9サイト（javadrive の MySQL 講座、sql-reference.com、guru99 日本語版、ITSakura、Wikibooks、侍エンジニアブログ、SQL攻略、sql-learning.net、sql-quest.com）と比べた。目次の見出しの有無で数えており、各ページの深さは見ていない。WebSearch は日本語の結果が弱く、Progate、paiza、SQLab は取得できていない。

| テーマ | 持つ競合（9のうち） | サジェスト | 自分 | PGlite で動くか（11/21 に確認） | 扱い |
|---|---|---|---|---|---|
| CREATE TABLE、ALTER、DROP、制約 | 6 | create table 9、alter table 9、外部キー 12、制約 12 | 無い | 動く（制約違反のエラーも出る） | 2026-11-21 に `/sql/create-table/` と演習8問、11/26 に `/sql/alter-table/` と演習10問を公開 |
| ビュー | 6 | 6 | 無い | 動く | 候補 |
| インデックス | 5 | 12 | 無い | 動く（EXPLAIN で Index Scan が出る） | 候補。EXPLAIN と組にする |
| 実行計画（EXPLAIN） | 1 | 7 | 無い | 動く（EXPLAIN ANALYZE も） | 候補。競合が少ない |
| 正規化、DB 設計、ER | 5 | 6（「練習問題」を含む） | 無い | — | 候補。実行環境が生きにくい |
| ストアド、トリガー | 5 | 各10 | 無い | PL/pgSQL の関数とトリガーは動く | 見送り寄り。検索する人の多くは Oracle や MySQL の構文を探していると見る（未確認） |
| DISTINCT の専用ページ | 5前後 | 11 | 節のみ | 動く | 2026-11-21 に `/sql/distinct/` と演習8問を公開 |
| COUNT など集計関数の専用ページ | 5前後 | 11 | 節のみ | 動く | 仕様5の結果を見て |
| BETWEEN、IN の専用ページ | 4前後 | between 10 | 節のみ | 動く | 同上 |
| 数値関数（ROUND など） | 5 | 未取得 | 専用ページ無し | 動く | 候補 |
| トランザクション | 3 | 3 | 無い | 動く（BEGIN、ROLLBACK、SAVEPOINT） | 候補 |
| データ型 | 1〜2 | 10 | cast のみ | 動く | 候補 |
| 権限（GRANT） | 3 | 2 | 無い | 動く（ロールを切り替えて拒否される） | 見送り。需要が小さい |
| 製品別の違い、環境構築 | 4、3 | 環境構築 8 | 無い | — | 見送り。強みが生きない |
| エラーメッセージの解説 | 0 | 11（他製品の語が混じる可能性） | 無い | 実際のエラー文を出せる | 候補。競合が無く、需要は未確認 |
| チートシート、用語集、資格、面接 | 各1〜2 | 0〜5 | 無い | — | 見送り |

自分のほうが広いところ: ウィンドウ関数の細目（LAG／LEAD、フレーム、NTILE）、ROLLUP、JSONB、配列、MERGE、generate_series、PERCENTILE_CONT、PostgreSQL 固有機能。問題数353は、見た練習サイトの中で上位（sql-quest.com は sitemap 上で数百、sql-learning.net は132問でうち無料27問）。

見立て: 競合に多くて自分に無いのは「表を作る側」（DDL、制約、インデックス、ビュー、トランザクション）と、基礎の語の専用ページ（DISTINCT、COUNT、BETWEEN）。今のサイトは「SELECT を書く側」に偏っている。DDL はブラウザで表を作って壊せるので、実行環境と相性が良い。

## テーマごとの差

競合調査をしたテーマごとに、論点の比較表を置く。実装して評価が済んだものは消す。

### CASE（2026-11-21、競合9本）

| 論点 | 競合 | 自分 |
|---|---|---|
| 単純 CASE、検索 CASE | 8本、9本 | あり |
| NULL の扱い | 7本 | あり（IS NULL、IS NOT NULL の節） |
| UPDATE での利用 | 6本 | 無い → 11/21 に追加 |
| 入れ子 | 6本 | 無い → 11/21 に追加 |
| ELSE を省いたとき | 5本 | あり |
| 評価順 | 5本 | あり |
| AND・OR の複数条件 | 4本 | 無い → 11/21 に追加 |
| WHERE の中 | 4本 | 無い → 11/21 に追加 |
| LIKE | 4本 | 無い → 11/21 に追加 |
| AS 別名 | 4本 | あり |
| ORDER BY の中 | 1本 | 無い → 11/21 に追加 |
| 条件付き集計（SUM と CASE） | 1本 | あり |
| その場で実行、練習問題 | 0本 | あり（問題9本） |

サジェスト: 「sql case文」複数条件、where句、elseなし、null、like、書き方。「sql case」when、複数条件、when 複数、入れ子、null、or、null判定。「sql case when」複数、複数 カラム、複数条件、入れ子、and、or。

### UNION（2026-11-21、競合9本）

| 論点 | 競合 | 自分 |
|---|---|---|
| UNION と UNION ALL の違い | 9本 | あり |
| 列数と型をそろえる | 8本 | あり |
| ORDER BY は最後に1つ | 8本 | あり |
| 性能差 | 7本 | 無い → 11/21 に追加 |
| LIMIT、括弧 | 4本、3本 | あり |
| ORDER BY の列名のエラー例 | 3本 | 無い → 11/21 に追加 |
| NULL の扱い | 3本 | 無い → 11/21 に追加 |
| WHERE、GROUP BY との組み合わせ | 3本 | ガイドに無い（問題 union-06 にはある）→ 11/21 に追加 |
| 列名は最初の SELECT で決まる | 3本 | あり（FAQ） |
| 出所を示す列 | 2本 | 無い → 11/21 に追加 |
| JOIN との違い | 2本 | あり（FAQ） |
| INTERSECT、EXCEPT | 2本 | 関連リンクのみ |
| その場で実行、練習問題 | 0本 | あり（問題6本） |

サジェスト: 「union all」union 違い、とは、使い方、order by、order by 結合後、重複、group by、遅い。「union union all 違い」パフォーマンス、速度、製品名（sqlserver、oracle、postgresql、mysql、access）。

### INSERT（2026-11-23、競合9本）

| 論点 | 競合 | 自分 |
|---|---|---|
| 基本構文（列名あり） | 9本 | あり |
| 複数行の VALUES | 5本 | あり |
| INSERT ... SELECT | 4本 | あり |
| 列名の省略とその危険 | 4本（書き方だけは別に2本） | 無い → 仕様1 |
| NULL を入れる | 3本（部分的に5本） | 列の省略で NULL になる説明だけ → 仕様1 |
| DEFAULT | 3本 | あり |
| エラーの実物 | 3本 | 文章だけ → 仕様1 |
| 製品ごとの違い | 3本 | 無い（入れない） |
| 重複時の処理 | 2本 | あり（ON CONFLICT、別ガイドへリンク） |
| RETURNING | 2本 | あり |
| 性能、バルク、COPY | 2本 | 無い（入れない） |
| 引用符のエスケープ | 2本 | 無い → 仕様1 |
| 自動採番 | 1本（一言は3本） | 無い → 仕様1 |
| 日付の書き方 | 0本 | 無い → 仕様1 |
| その場で実行、練習問題 | 0本、1本 | あり |

サジェスト: 「sql insert」複数、select、書き方、複数行、into values、update、nullを入れる。「sql insert文」複数、書き方、select、null、省略、自動採番。「insert into」select、values、複数行、構文、意味。

### ALTER TABLE（2026-11-23、競合9本）

| 論点 | 競合 | 自分 |
|---|---|---|
| 列の追加、列の削除 | 9本、9本 | 無かった → 11/26 に追加 |
| 型や桁数の変更 | 8本（エラー文まで3本） | 11/26 に追加 |
| 列名の変更、表名の変更 | 7本、7本 | 11/26 に追加 |
| DEFAULT の設定と削除 | 7本 | 11/26 に追加 |
| NOT NULL の追加と削除 | 5本 | 11/26 に追加 |
| 追加位置の指定 | 5本（PostgreSQL では不可と明記は1本） | 11/26 に追加 |
| 変更後の定義の確認 | 5本（結果を本文で見せるのは1本） | 11/26 に追加 |
| 制約の追加と削除 | 4本（主キーは2本） | 11/26 に追加 |
| 製品ごとの構文の違い | 4本 | 11/26 に FAQ で追加 |
| DEFAULT や NOT NULL 付きの追加と既存行 | 3本 | 11/26 に追加 |
| 既存データが制約に反するエラー例 | 3本 | 11/26 に追加 |
| ロック、本番での注意 | 3本 | 入れない（FAQ のみ） |
| 複数の変更を1文で | 2本 | 11/26 に追加（演習10問） |
| その場で実行、練習問題 | 0本 | 11/26 に追加（演習10問） |

サジェスト: 「sql alter table」とは、カラム追加、add column、桁数変更、alter column、add constraint、drop column、primary key。「postgresql alter table」add column、型変更、add column 複数、drop column、not null、add column 位置。

### EXISTS（2026-11-30、競合7本）

| 論点 | 競合 | 自分 |
|---|---|---|
| EXISTS の基本、NOT EXISTS | 7本、6本 | あり |
| 相関サブクエリの仕組み | 4本（薄く3本） | あり（相関を外した場合も） |
| SELECT 1 と SELECT * | 2本（薄く3本） | SELECT 1 と SELECT NULL はあり。SELECT * との比較は無い → 仕様1（FAQ） |
| IN との違い | 5本（どれも浅い） | NOT IN だけ → 仕様1 |
| UPDATE・DELETE での利用 | 4本 | 無い → 仕様1 |
| JOIN との比較 | 3本 | FAQ に INNER JOIN の行の重複だけ |
| LEFT JOIN ... IS NULL への書き換え | 2本 | 無い（`/sql/left-join/` にはある）→ 仕様1 |
| SELECT 句、CASE の中 | 2〜3本 | 無い → 仕様1 |
| NOT IN と NULL | 2本 | あり（実例つき）。結果表を付けて節にする → 仕様1 |
| 性能、実行計画 | 深いのは1本（薄く3本） | 無い → 仕様1 |
| 製品ごとの違い | 1本 | 無い（入れない） |
| NOT EXISTS の入れ子（すべて〜である） | 0本 | 無い → 仕様1 |
| その場で実行、練習問題 | 0本、0本 | あり（問題6本） |

サジェスト: 「sql exists」使い方、とは、複数 条件、in、not、where句、select 1、select句、戻り値。「not exists」意味、使い方、遅い、select 1、left join パフォーマンス、not in 違い、使わない、oracle。

### インデックス（2026-11-30、競合12本）

| 論点 | 競合 | 自分 |
|---|---|---|
| CREATE INDEX の構文 | 10本（主題として解説は2本） | ガイドが無い → 仕様3 |
| 効く条件と効かない条件 | 9本（関数3、LIKE 4、型変換2、OR 1、否定1） | 同上 |
| 仕組み、B-tree | 8本（深いのは2本） | 同上（短く） |
| デメリット | 7本 | 同上 |
| EXPLAIN で確かめる | 7本（テキストの実物は4本） | 同上 |
| カーディナリティ | 6本 | 同上（「値の種類が多い列」として） |
| 複合インデックスと列の順序 | 5本 | 同上 |
| どの列に作るか | 5本 | 同上 |
| 確認方法、DROP INDEX、UNIQUE、式インデックス、統計情報 | 各3本 | 同上（統計情報は ANALYZE を実行する程度） |
| 主キーの自動インデックス、部分インデックス、カバリング | 各2本 | 同上（カバリングは入れない） |
| その場で実行、練習問題 | 0本、0本 | 仕様3 で付ける |

### 実行計画（2026-11-30、競合8本）

| 論点 | 競合 | 自分 |
|---|---|---|
| Seq Scan | 8本 | ガイドが無い（`/sql/union/` に1節）→ 仕様4 |
| cost、rows | 各7本 | 同上 |
| EXPLAIN と EXPLAIN ANALYZE の違い | 6本 | 同上 |
| 遅い問い合わせの直し方 | 6本（体系的なのは3本） | 同上（仕様3へ送る） |
| 読む順、width、actual time、loops、Bitmap Scan | 各5本 | 同上 |
| Index Scan、結合の方式、ANALYZE が実行される注意 | 各4本 | 同上 |
| Index Only Scan、統計情報、見積もりと実測のずれ | 各3本 | 同上 |
| BUFFERS などのオプション | 2本 | FAQ で1段落 |
| Sort、Aggregate | 1〜2本、1本 | 同上 |
| その場で実行、練習問題 | 0本、Oracle 向け1本 | 仕様4 で付ける |

サジェストは「仕様」の3と4に書いた。
