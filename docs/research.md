# 調査ノート

検索語と競合を調べた結果を置く場所。調べ方は `.claude/skills/pdca/deep-dive.md`、運用の状態は `docs/operations.md` にある。

月曜の「調査の回」で更新し、木曜の「実装の回」で「仕様」を上から実装する。

## 仕様

実装待ちは10件（2026-12-25）。12/25 にユーザーの指示でラルフループ（同じ指示を繰り返して自律的に進める方式）を始めたため、一時的に5件を超えている。実装の順は 仕様8 → 仕様9 → 仕様10 → 仕様11 → 仕様7 → 仕様12 → 仕様6 → 仕様3 → 仕様4 → 仕様13。手順と進み具合は `docs/seo-loop.md`。番号は付けた順で、優先の順ではない。

仕様8〜11 と 13 は「SQL を練習したい人」の受け皿づくりで、根拠は共通している（12/25 の調査）。

- 日本の Google で「SQL 練習問題」を検索すると、自分のサイトは上位40位以内に出ない（12/25 にブラウザで40位まで確認）。「SQL 練習」「SQL 練習サイト」「SQL 練習問題 初心者」「SQL 練習問題 上級」も1ページ目に出ない。Search Console では「sql 練習」が表示4、順位27.5（11/25〜12/22）で、「練習問題」を含む一般の検索語は0。同じ日の Bing では「SQL 練習問題」で `/practice/` が1位、トップが4位。
- 訪問1回あたりの PV が大きい。直近28日（11/28〜12/25、12/25 は途中まで）は PV 約17,200、訪問約1,740。PV の62%は個別の問題ページで、入口の半分（860訪問）は `/practice/` とトップ。ガイドは訪問560に対して PV 2,300。
- 「inner join」「union all」「sql case文」の3語とも、Google の検索結果の一番上に「AI による概要」が出て、書き方までその場で示す（12/25 に画面で確認）。書き方を知りたいだけの検索は、順位が上がってもクリックになりにくいと見る（因果は未確認）。一方「SQL 練習」では、練習サイト3件が先に並び、その下の「AI による概要」も SQL Quest や SQL道場 を名前を挙げて勧めている。実際に書いて試す場所は、その場の回答では置き換わらない。
- Google の1ページ目は、個人や小さなチームが作った練習サイト（SQLab 43問、SQL Quest 725問で登録なしは3問、SQL道場 30問、青の統計学、siteql 703問で登録なしは32問）と、練習サイトのまとめ記事。登録なしで全問を解けて自動採点まであるのは、読んだ7サイトでは SQLひろば（約56問）だけ。
- 7サイトのうち6サイトが「初級・中級・上級」の語と入口を持ち、5サイトが一覧に個別の問題名を出し、5サイトが総合問題の入口を持つ。自分にはどれも無い。FAQ は4サイト。
- まとめ記事など14本を読み、自分のサイトを載せているものは0本。評価の軸は、無料、環境構築が要らない、日本語、難易度別、解答と解説つき。
- サジェスト: 「sql 練習問題」上級、初心者、中級、ブラウザ、無料、サイト。「sql 練習」サイト、一覧 まとめ、環境、サンプル データ。「sql 100本ノック」解説、問題、環境構築、colab。「sql 実行環境」フリー、ブラウザ、おすすめ。「sql オンライン」実行環境、実行。「sql ブラウザ」練習、上 で 実行。「sql 試す サイト」「sql 実行 できる サイト」。

### 仕様8: `/practice/` の作り直しと難易度別の3ページ、問題ページの h1

- 優先度: 最優先
- 対象の検索語: sql 練習問題、同 初心者、中級、上級、一覧 まとめ、無料、ブラウザ
- 足すもの:
  - 難易度の分け方を1か所で決める（`src/lib/difficulty.ts`）。初級: select、order-by、where、like は全問、group-by、having、case、coalesce、join、insert、update、delete は Lv.1〜2。上級: 応用カテゴリの Lv.3 以上と、入門カテゴリ（初級に挙げたもの以外）の Lv.4 以上。残りが中級。今の401問で初級75、中級251、上級75。全問がちょうど1つの級に入ることをテストにする
  - `/practice/beginner/`、`/practice/intermediate/`、`/practice/advanced/`: 誰向けか、解けるようになること、その場で解ける代表の1問、構文ごとの問題一覧（問題名と設問）、進め方、次の級への導線、その級だけの FAQ
  - `/practice/`: 難易度の入口、総合問題の入口、構文ごとに個別の問題名を開ける一覧、進め方、FAQ。進捗と構文の一覧は今の位置に近いまま残す（訪問の4分の1がこのページから始まるため）
  - 問題ページ401本の題名を h2 から h1 にし、下の見出しの段を合わせる。ガイドとトップに埋め込む場合は h2 のまま
- title と description: `/practice/` は 11/13 から変えていない。「初級〜上級」を足す。ほかの語は残す（Bing で1位のため）
- 評価: 28日後に、Search Console の「練習」を含む検索語の表示と順位、3ページの登録状況、`/practice/` への Google と Bing の訪問を見る

### 仕様9: トップページを「SQL 練習サイト」の受け皿にする

- 優先度: 高
- 対象の検索語: sql 練習、sql 練習サイト、sql 練習サイト 無料、sql 学習サイト
- 根拠: 本文は1,232字。title、description、h1 のどこにも「練習サイト」「無料」が無い。上位のサイトのトップは、特長、対象者、FAQ を持つ
- 足すもの: 難易度の入口、できること（問題数、登録、採点、DB、解答例を事実だけで）、向いている人、最初の1問（今の位置から大きく動かさない）、FAQ。title と description に「無料」「SQL練習サイト」を入れる（11/13 から変えていない）
- 評価: 28日後に「sql 練習」「sql 練習サイト」の表示と順位

### 仕様10: `/playground/`（SQL の実行環境）

- 優先度: 高
- 対象の検索語: sql 実行環境 ブラウザ、sql オンライン 実行、sql 試す サイト、sql 練習 環境、sql 練習 サンプルデータ、sql fiddle 使い方（代わりを探す人）
- 根拠: 設問なしで自由に SQL を書ける場所が自分に無い。PGlite と CodeMirror は既にあり、少ない手間で作れる。SQL を URL で共有できると、質問サイトや社内の資料、記事から自然にリンクされる
- 足すもの: サンプルデータの切り替え（2〜3組）、実行（表と行はリセットするまで残る）、複数の結果の表示、エラーの表示、DB のリセット、SQL を URL の `#` 以降に入れて共有（サーバーには送らない）、例文の挿入、サンプルデータの表と CREATE TABLE・INSERT 文、できることとできないこと、FAQ
- 確かめること: 共有された SQL は自動で実行しない。結果と表名は textContent で出し、HTML として解釈させない。長い処理を止められること
- 評価: 28日後に、登録、表示、訪問、外部からの参照元

### 仕様11: `/practice/100-knock/`（SQL100本ノック）

- 優先度: 高
- 対象の検索語: sql 100本ノック、同 環境構築、問題、解説
- 根拠: サジェストが6件あり、「環境構築」「colab」は準備でつまずく人がいることを示す。自分は環境構築が要らず、401問から100問を選べる
- 足すもの: 10問×10組。各組の狙い、問題名、進捗。問題ページで「100本ノック 12/100」と次の問題への導線（`?knock=` で切り替え。canonical はパラメータなし）。データサイエンティスト協会の「データサイエンス100本ノック」とは別の教材だと書く
- 評価: 28日後に、登録、表示、訪問

### 仕様12: PostgreSQL 固有機能のガイドへの内部リンク

- 優先度: 中
- 根拠: 12/25 の点検で、本文からのリンクが on-conflict、returning、filter は各1本、distinct-on は2本しか無い（SQL ガイドは最低でも10本）
- 足すもの: 関連の深いガイド（insert、update、delete、merge、group-by、case、distinct、row-number を扱う window-functions など）の関連構文と本文から、文脈の合う所だけにリンクする
- 評価: 28日後に、4ページの表示と順位

### 仕様13: SQL 練習サイトの比較記事

- 優先度: 中
- 対象の検索語: sql 練習サイト、同 おすすめ、無料、sql 学習サイト おすすめ
- 根拠: 「SQL 練習サイト」の1ページ目は9件中4件がまとめ記事。どれも2025年以前か、自社サービスを1番目に置く
- 足すもの: 日本語で使える練習サイトの比較表（問題数、登録なしで解ける範囲、DB、採点、難易度、スマートフォン）と、目的別の選び方。確認した日付、自分が運営者であることを冒頭に書く。事実は各サイトの画面で自分で確かめたものだけを載せる。他サイトのほうが向いている場合は、そう書く
- 評価: 28日後に「sql 練習サイト」の表示と順位

### 仕様3: `/sql/full-outer-join/` に5節を足す

- 優先度: 中
- 種類: 既存ページの加筆。title と description は変えない
- 対象の検索語: full outer join（表示13、順位9.0）、sql full outer join（5、10.6）、full outer join とは（3、14.3、クリック2）、postgresql full outer join（1、7.0）。ページ全体は表示82、順位6.8、クリック3（11/7〜12/4）。ガイドの中で CTR が最も高い（3.7%）。11/30 までの記録には出ていなかったページ
- 根拠: 12/7 に競合7本を読んだ（ほかに2本は 403）。最も強いのは RJC（2026-10 更新、PostgreSQL・MySQL・SQLite で実行、製品別の表、MySQL での代替2通り）。自分は差分の取り出し（IS NULL の2節）と COALESCE が競合より厚いが、UNION での代替（競合3本）、CROSS JOIN との違い（3本）、製品ごとの対応（3本）、集計（3本）、USING（2本）、3つ以上の表（1本）が無い。サジェストは「cross join 違い」「使い道」「3つ以上」「using」「vs union」「mysql」「完全外部結合 union」
- 足すもの:
  - h2「FULL OUTER JOIN の使い道」: 2つの名簿や月ごとの集計を突き合わせる、予定と実績を比べる。今は FAQ に1問だけなので、例を1つ付けて節にする
  - h2「USING で書くとキーの列が1つにまとまる」: COALESCE の節の次に置く。USING の出力列がどうなるかを実行で確かめる
  - h2「LEFT JOIN と UNION で同じ結果を作る」: FULL OUTER JOIN を使えない製品（MySQL）での書き方として、LEFT JOIN と RIGHT JOIN（または向きを入れ替えた LEFT JOIN）を UNION でつなぐ。UNION が重複行を消すので結果が変わる場合があることを、UNION ALL と IS NULL の形と並べて見せる。PGlite で FULL OUTER JOIN と同じ結果になることを確かめる。`/sql/union/` へリンク
  - h2「CROSS JOIN との違い」: 行数を並べる（FULL OUTER JOIN は一致と未一致、CROSS JOIN は全部の組み合わせ）。`/sql/cross-join/` へリンクし、`related` に足す
  - h2「3つ以上の表を FULL OUTER JOIN でつなぐ」: 3つ目の表をつなぐとき、ON に COALESCE でまとめたキーを使わないと行が分かれることを結果で見せる（実行して確かめてから書く）
  - FAQ 1件: 「MySQL で FULL OUTER JOIN は使えるか」（対応の有無は各製品の公式で確かめられた範囲だけを書く。確かめられなければ MySQL だけにする）
- 入れないもの: 製品別の対応表（公式で確かめる手間に対して PostgreSQL のサイトとしての価値が小さい。FAQ にとどめる）、ベン図の画像、集計との組み合わせ
- 確かめること: 公式の「結合テーブル」（FULL JOIN、USING）。MySQL が FULL OUTER JOIN を持たないことは MySQL の公式 JOIN 構文で確かめる
- 評価: 実施の28日後に、ページの表示と「full outer join」の順位、「union」「cross join」「using」「3つ」を含む検索語が出るかを見る

### 仕様4: `/sql/create-view/`（新規）と演習

- 優先度: 中
- 種類: 新しいガイド1本と、演習カテゴリ `create-view`（6〜8問）
- 対象の検索語: Search Console にはまだ出ていない。サジェストは「sql ビュー」とは、作成、テーブル 違い、確認、更新。「sql view」更新、作成、使いどころ、create or replace。「postgresql view」削除、一覧、確認、更新、drop、定義 確認、更新 タイミング。「create view」as select、構文、select 違い。11/21 の品ぞろえ比較で競合9サイト中6サイトが持ち、12/7 の点検でも sql-reference と sql-learning が持つ
- 根拠: 12/7 に競合8本を読んだ。8本とも実行環境が無く、結果表があるのは4本、PostgreSQL を対象にするのは1本（2019年、PostgreSQL 11）。CREATE OR REPLACE VIEW、ビューの一覧と定義の確認、WITH CHECK OPTION は0本、DROP VIEW は2本、更新できる条件を具体的に書くのは2本。サジェストの「確認」「定義 確認」「削除」「create or replace」「更新」に答えるページが読んだ範囲に無い
- 足すもの（h2）:
  - 「ビューとは：SELECT 文に名前を付けて保存したもの」: データは持たない。テーブルとの違いを表で
  - 「CREATE VIEW でビューを作る」「ビューを SELECT する」: 結合と集計を隠す例。元の表を更新するとビューの結果も変わることを見せる
  - 「ビューの一覧と定義を確認する」: `pg_views`、`information_schema.views`、`pg_get_viewdef`（PGlite で動くものだけ。psql の `\d+` は使えないと書く）
  - 「CREATE OR REPLACE VIEW で定義を変える」: 列を末尾に足すのは通り、列を消す・順序や型を変えるとエラーになることを `failing` で見せる（公式と実行で確かめる）
  - 「DROP VIEW で削除する」: 元の表を DROP しようとすると依存のエラーになる例、CASCADE
  - 「ビューを通して更新する」: 単純なビューは INSERT、UPDATE、DELETE できる。集計や DISTINCT を含むビューはできないことをエラーの実物で。更新できる条件は公式の CREATE VIEW の「更新可能ビュー」をそのまま確かめて書く
  - 「WITH CHECK OPTION でビューの条件から外れる更新を防ぐ」
  - 「ビュー、WITH（CTE）、サブクエリの使い分け」: `/sql/with/`、`/sql/subquery/` へリンク
  - 「マテリアライズドビューとの違い」: CREATE MATERIALIZED VIEW と REFRESH が PGlite で動けば例を載せる。動かなければ説明だけ
  - FAQ: ビューは遅いのか（断定しない。問い合わせのたびに元の SELECT が実行される）、ビューにインデックスは作れるか（公式で確かめる）
- 演習: 採点は create-table の「作った定義で採点」を流用できるか先に確かめる。できなければ、ビューを作ったうえで `SELECT * FROM ビュー` の結果で採点する
- 入れないもの: 権限（GRANT。PGlite で試しにくい）、他製品のアルゴリズムや SQL SECURITY、再帰ビュー
- 確かめること: 公式の CREATE VIEW（更新可能ビューの条件、CHECK OPTION、OR REPLACE の制約）、DROP VIEW、「ルールとビュー」は読まなくてよい。出力とエラー文はすべて PGlite の実物
- 評価: 実施の28日後に、インデックスされるか、表示回数、出る検索語（ビュー、create view、確認、更新、削除）を見る

### 仕様6: `/sql/null/`（新規）と演習

- 優先度: 中（仕様7の次）
- 種類: 新しいガイド1本と、演習カテゴリ `null`（6〜8問）
- 対象の検索語: 専用ページが無く、ほかのページに散って出ている。nullif（19、9.6）、sql nullif（16、7.5）、postgresql null 空文字（5、10.6。問題 coalesce-03）、sql null 以外（4、78.0。問題 not-in-02）、sql notnull（2、40.0）、sql case null（4、8.8）、is distinct from（26、7.6）。「sql null 以外」が順位78で、合うページが無い（受け皿が無い）。サジェストは「sql null」判定、以外、検索、比較、= null、の場合、0、置換、空文字 置き換え、insert、update。「sql null 比較」比較演算子、同士の比較、大小比較、数値 比較。「sql null 以外」を抽出、カウント。「postgresql null」判定、nullを入れる、の場合 0、nulls first、nulls last、変換
- 根拠: 12/14 に競合10本を読んだ（ほかに1本は 403）。NULL 全体を1本にまとめたページは2本だけで、どちらも結果表も実行環境も無い。定番は IS NULL（9本）と COALESCE（6本）。「= NULL」が効かない理由を UNKNOWN と WHERE の仕組みまで書くのは2本、AND・OR・NOT の真理値表は部分的に1本、ORDER BY での位置は1本、GROUP BY と DISTINCT は部分的に1本、UNIQUE と NULL、NOT NULL 制約、IS DISTINCT FROM、INSERT・UPDATE で NULL を入れるは0本。PostgreSQL を対象にしたページは0本。競合には誤りがある（NULLIF を使った UPDATE 例、結果表の転記違い）
- 既存ページとの分担: `/sql/coalesce/`（title は「SQLのNULLとCOALESCEとは？」。IS NULL、空文字、COALESCE、AVG）、`/sql/nullif/`、`/sql/is-distinct-from/`、`/sql/not-in/` がある。新しいページは NULL の振る舞いの全体図にし、置き換えや関数の詳しい使い方は各ガイドへ送る。同じ例を繰り返さない。既存ページの title と description は変えない。それぞれの `related` に `null` を足す
- 足すもの（h2）:
  - 「NULL とは：値が無いことを表す印」: 0、空文字、false との違いを1つの表で実行して見せる
  - 「= NULL では見つからない」: `WHERE 列 = NULL` が0行になる例。比較の結果が NULL（unknown）になり、WHERE は true の行だけ残すこと。`SELECT NULL = NULL` の結果を見せる
  - 「IS NULL と IS NOT NULL で判定する」「NULL 以外を取り出す」: サジェスト「以外 を抽出」「以外 カウント」に合わせ、COUNT(列) でも数えられることを添える
  - 「<> は NULL の行を落とす」: `OR 列 IS NULL` と IS DISTINCT FROM の2通り。`/sql/is-distinct-from/` へ
  - 「AND・OR・NOT と NULL」: 真理値表を SQL で実際に出す（VALUES で true、false、NULL の組み合わせを作る）
  - 「NULL を含む計算と文字列の連結」: `+` と `||` は NULL になる。concat() は NULL を無視する（実行と公式で確かめる）
  - 「COALESCE で置き換える、NULLIF で NULL にする」: 各1例だけ。0 に置き換える形。詳しくは `/sql/coalesce/`、`/sql/nullif/` へ
  - 「集計と NULL」: COUNT(*) と COUNT(列)、SUM、AVG。全部が NULL のときの SUM は NULL
  - 「ORDER BY での NULL の位置」: 昇順では最後、降順では最初。NULLS FIRST と NULLS LAST
  - 「GROUP BY と DISTINCT では NULL どうしが1つにまとまる」
  - 「NOT IN と NULL」: 0行になる例を1つ。`/sql/not-in/`、`/sql/exists/` へ
  - 「NULL を入れる、NULL を禁じる」: INSERT と UPDATE で NULL を入れる、NOT NULL 制約の違反エラー（`failing`）、UNIQUE の列に NULL は複数入ること（実行で確かめる。NULLS NOT DISTINCT は公式で確かめて FAQ に1問）
  - FAQ: 「NULL と空文字は同じか」（PostgreSQL では別。Oracle では空文字が NULL になることは Oracle の公式で確かめられたら書く）、「NULL どうしを等しいとして比べるには」、「NULL の大小比較はどうなるか」
- 演習: 判定、NULL 以外、<> の落とし穴、COUNT の違い、並び順、置き換え、章末。既存の coalesce、nullif、not-in の問題と重ならない題材にする
- 入れないもの: 他製品の関数（NVL、IFNULL、ISNULL）の一覧は FAQ の1文まで。JOIN で生まれる NULL は `/sql/left-join/` へのリンクだけ
- 確かめること: 公式の「比較関数と演算子」（IS NULL、IS DISTINCT FROM、unknown）、「論理演算子」（真理値表）、ORDER BY の NULLS FIRST / LAST の既定、「集約関数」、UNIQUE 制約と NULL。出力はすべて PGlite の実物
- 評価: 実施の28日後に、インデックスされるか、表示回数、出る検索語（null 判定、null 以外、null 比較、= null）を見る

### 仕様7: `/sql/distinct/` に5節を足し、基本構文の節を直す

- 優先度: 高（次に実装する）
- 種類: 既存ページの加筆。title と description は変えない（下の「title について」を参照）
- 対象の検索語: sql distinct（表示29、順位11.5）、select distinct（12、18.7）、sql select distinct（5、27.8）、distinct sql（6、10.8）、distinct select（2、44.0）、sql distinct 使い方（1、87.0）、distinct とは sql（1、88.0）。ページ全体は表示125、順位15.4、クリック0（11/21〜12/18）。ガイドの多くが順位6〜9に並ぶ中で、このページだけ低い。12/7 は表示118、15.9 で、3週間ほぼ動いていない
- 根拠: 12/21 に競合10本を読んだ。定番の論点（基本、複数列、GROUP BY との違い、COUNT(DISTINCT)、NULL）は自分も全部持ち、競合の半分以上が扱っていて自分に無い論点は無い。内容の浅さが主因という証拠は無い。差は2つ。(1) 競合の3本ずつが扱い、サジェストにも出る「続きの論点」が無い: 複数列の COUNT DISTINCT（サジェスト「select distinct 複数カラム」「combination of columns」）、特定の列だけで重複を除いてほかの列も出す（「sql distinct 一部だけ」「sql 重複 削除 特定 カラム」「1件 残す」）、JOIN で増えた行を DISTINCT で消す是非、SELECT DISTINCT *、重複行の DELETE、SUM(DISTINCT)（「sql select distinct sum」「sql sum 重複 除外」）。(2) 語のずれ: 「使い方」が title、h1、description、見出しのどこにも無く、「SELECT DISTINCT」は h2 の1つだけ。基本構文の h2 は具体例だけで、`SELECT DISTINCT 列 FROM 表` の一般形が目立たない。競合3本は title に「DISTINCTの使い方」、1本は「SELECT DISTINCT」を持つ
- 足すもの:
  - 既存の h2「DISTINCTの基本構文」を「SELECT DISTINCT の基本構文と使い方」に直し、先頭に一般形（`SELECT DISTINCT 列1, 列2 FROM 表`）と、書く位置（SELECT の直後に1回）を置く。今の具体例はその下に残す
  - h2「SELECT DISTINCT * で行全体の重複を除く」: 全部の列が同じ行だけがまとまる。主キーがある表では何も減らないことを結果で見せる
  - h2「複数の列の組み合わせの種類を数える」: `COUNT(DISTINCT (a, b))` と、`SELECT COUNT(*) FROM (SELECT DISTINCT a, b …)` の2通り。前者が PostgreSQL で通ることと NULL を含む行の数え方を実行で確かめてから書く（違いが出たら結果を並べる）。`COUNT(DISTINCT a, b)` はエラーになることを `failing` で
  - h2「SUM(DISTINCT 列) と AVG(DISTINCT 列)」: 同じ値を1回だけ足す。使いどころは少なく、JOIN で増えた行の合計を直す目的で使うと金額が同じ別の行まで消えることを結果で見せる
  - h2「JOIN で行が増えたときに DISTINCT で消してよいか」: 1対多の JOIN で増えた行を DISTINCT で消す例と、EXISTS で書き直す例を並べる。`/sql/exists/`、`/sql/inner-join/`（行が増える節）へリンク
  - h2「1つの列だけで重複を除き、ほかの列も出す」: 今は FAQ と DISTINCT ON の節に分かれている。DISTINCT ON と ROW_NUMBER() の2通りを同じ表で見せる（「顧客ごとに最新の1件」）。`/postgresql/distinct-on/`、`/sql/row-number/`（スラッグは実装時に確かめる）へリンク
  - h2「重複した行を削除して1件だけ残す」: 重複の検出（GROUP BY と HAVING。今は Tips）と、ROW_NUMBER か ctid を使った DELETE を1例。BEGIN と ROLLBACK は使わず、ガイドの実行環境で削除後の表を見せる。`/sql/delete/`、`/sql/delete-using/` へリンク。SELECT の DISTINCT は表を変えないことを先に1文
  - FAQ 2件: 「DISTINCT と GROUP BY はどちらが速いか」（断定しない。同じ表で EXPLAIN を取り、計画が同じか違うかの実物だけを書く。`/sql/explain/` へ）、「DISTINCT と UNION の重複除去の違い」（`/sql/union/` へ）
  - `related` に is-distinct-from を足す（サジェスト「sql distinct from」。入っていなければ）
- title について: 11/21 の公開から変えておらず、28日は過ぎている。「使い方」「SELECT DISTINCT」を入れる案（例:「SQLのDISTINCTの使い方｜SELECT DISTINCTで重複を除く・複数列・COUNT・GROUP BYとの違い」）はあるが、加筆と同時に変えると効果を分けられないので、この仕様では変えない。加筆の評価日に順位が12より下のままなら、title を変える
- 入れないもの: 製品ごとの違い（DISTINCTROW、SQL Server のエラー文）、UNIQUE 制約（`/sql/create-table/` にある）、ALL との違い
- 演習: `distinct` カテゴリの採番を見て、末尾に足せるなら「組み合わせの種類を数える」「顧客ごとに最新の1件」の2問。途中に入るなら足さない
- 確かめること: 公式の SELECT（DISTINCT 句、DISTINCT ON）、「集約式」（DISTINCT 付きの集約、行コンストラクタを渡したときの扱い）。出力とエラー文はすべて PGlite の実物
- 評価: 実施の28日後に、ページの順位（15.4）と「sql distinct」（11.5）、「select distinct」（18.7）の順位、「複数」「重複 削除」「一部」を含む検索語が出るかを見る

次に仕様にする候補（上から）。

- SQL の処理順序（FROM → WHERE → GROUP BY → …）: sql-learning が持つ。12/14 のサジェストは「sql 実行順序」覚え方、サブクエリ、join where の5件だけで、「評価順序」「書く順番」は0件。需要は小さいと見る
- STRING_AGG: `/sql/string-agg/` は表示55、順位5.1、クリック0（11/14〜12/11）。「string_aggとは」は順位1.0（表示3）。サジェストは order by、distinct、group by、within group、製品名。節はそろっているので様子見
- WITH RECURSIVE: 12/21 に競合9本を読んだ（比較表は「テーマごとの差」）。ページは表示111、順位8.2、クリック1。競合の半分以上が扱っていて自分に無い論点は無く、差が小さいので仕様にしていない。足すなら、部下から上司へ上向きにたどる（競合2本）、循環するデータでの止め方を節にする（CYCLE 句は今 Tips。配列で訪問済みを持つ形が2本）、SEARCH 句で深さ優先・幅優先に並べる（2本）、日付の連番（2本）、FAQ に MySQL・SQL Server・Oracle での書き方（4本。サジェスト「with recursive mysql／sqlserver／oracle」）と複数の CTE を並べるときの書き方（サジェスト「postgresql with recursive 複数」）。仕様が3件以下になったら仕様にする
- NULLIF: `/sql/nullif/` は `https://` で表示109、`http://` で69（順位8.2、7.6、クリック2。11/21〜12/18）。合わせるとガイドで9番目。「nullif」21・11.1位、「sql nullif」19・7.5位、「postgresql nullif」18・6.8位。次の競合調査の第一候補。仕様6（NULL のまとめ）と範囲を分ける
- IS DISTINCT FROM: `/sql/is-distinct-from/` は表示143、順位8.0、クリック2。「is distinct from」36・9.6位。競合調査の候補
- DISTINCT ON の競合調査: `/postgresql/distinct-on/` は表示25、順位7.8で変わらず
- CAST: `/sql/cast/` は表示33、順位6.2（11/7〜12/4）。検索語は「sql castとは」「sql cast int」など各1で、ほかは匿名化。型変換関数の専用ページを sql-reference が持つ
- トランザクション、データ型、数値関数: 11/21 の品ぞろえ比較からの持ち越し
- COUNT、BETWEEN の専用ページ: `/sql/distinct/` は 12/21 の評価で順位15.4にとどまった。基礎の語の専用ページを足す型は、仕様7の結果が出るまで広げない
- CASE の演習に AND・OR の問題を足す: `case` カテゴリは問題の ID が並び順で決まるため、途中に足すと章末問題の URL が変わる。足すなら採番の仕組みを先に直す

## 検索語の機会

Search Console の直近28日（2026-10-22〜11-18）のページ別と検索語別から。11/23 に 10/24〜11/20 の数字で見直した行は「状態」に日付を入れた。表示は 11/15 から1日50〜100に増えており（それまでは10前後）、多くのページは4日分の数字である。

| テーマ | ページ | 28日の表示、順位 | 主な検索語（表示、順位） | 型 | 見立て | 状態 |
|---|---|---|---|---|---|---|
| CASE | `/sql/case/` | 133、8.9 | sql case文（15、10.3）、sql case 文（3、18.3）、sql case null（3、13.7）、oracle sql case（3、23.0） | 伸ばせる、派生の検索語 | 11/21 に競合調査し、複数条件、LIKE、入れ子、WHERE、ORDER BY、UPDATE の7節を足した。12/21 評価: 表示611、順位7.2、クリック7。「sql case文」は10.2 → 7.0 | 効いた（12/21） |
| UNION ALL | `/sql/union/` | 53、9.9 | union all（19、8.0）、union union all 違い 系（各2、約10）、sql union all order by（2、10.0） | 伸ばせる、派生の検索語 | 11/21 に競合調査し、出所の列、GROUP BY、重複の件数、実行計画の4節とエラー例を足した。12/21 評価: 表示844、順位6.8、クリック8。「union all」は8.0 → 4.8 | 効いた（12/21） |
| INNER JOIN | `/sql/inner-join/` | 53、6.8 | inner join（19、9.3） | 伸ばせる | 11/13 に LEFT JOIN との比較を足した。12/7 は表示206、順位9.2、クリック0。競合8本を読み、3つ以上の表、ON の複数条件、ON と WHERE、INNER の省略の節が無いと分かった。12/17 に6節を足した | 評価待ち（1/14） |
| SELECT | `/sql/select/` | 35、6.8 | 検索語は匿名化されていて見えない | 伸ばせる | 前回は順位50より下で見送りにしたが、ページの平均順位は6.8に上がった。どの語で出ているかを次回確かめる | 未調査 |
| ON CONFLICT | `/postgresql/on-conflict/` | 28、6.0 | on conflict do nothing（4、7.2） | 伸ばせる | DO NOTHING、DO UPDATE、MERGE を扱い済み。内容の不足は見当たらない。順位の推移を見る | 様子見 |
| RETURNING | `/postgresql/returning/` | 28、7.1 | postgresql returning（4、7.5）、returning postgres（3、6.0）、postgresql update returning（2、8.0） | 伸ばせる | INSERT、UPDATE、DELETE の例を扱い済み。同上 | 様子見 |
| DISTINCT ON | `/postgresql/distinct-on/` | 20、8.1 | sql distinct on（2、9.5） | 伸ばせる | 表示は 11/15 以降に出た。競合調査の候補 | 未調査 |
| NOT EXISTS | `/sql/exists/` | 82、11.5（11/30） | not exists（40、10.3）、postgresql not exists（7、6.6）、sql not exists（3、11.3） | 伸ばせる、派生の検索語 | 11/30 に競合7本を読んだ。h2 は4節だけで、LEFT JOIN ... IS NULL との比較、IN との違い、性能、SELECT 句と CASE、UPDATE・DELETE が無い。11/21 の「不足は見当たらない」は競合を読まずに出した判断で、誤りだった。12/3 に実装 | 評価待ち（12/31） |
| INSERT | `/sql/insert/` | 20、9.0 | sql insert文（5、9.6）、insert into values（4、8.0） | 伸ばせる、派生の検索語 | 11/23 に競合9本を読んだ。列名省略の危険、NULL、連番、リテラル、エラーの実物が無い。12/3 に実装 | 評価待ち（12/31） |
| FULL OUTER JOIN | `/sql/full-outer-join/` | 82、6.8（12/7） | full outer join（13、9.0）、sql full outer join（5、10.6）、full outer join とは（3、14.3） | 伸ばせる、派生の検索語 | 12/7 に競合7本を読んだ。差分の取り出しと COALESCE は厚いが、UNION での代替、CROSS JOIN との違い、USING、3つ以上の表、使い道の節が無い | 仕様3（12/7） |
| LATERAL、FILTER | `/postgresql/lateral/`、`/postgresql/filter/` | 14、7.3／10、6.8 | postgresql join lateral（1、4.0）、sql count filter（1、9〜10） | 伸ばせる | PostgreSQL 固有機能は順位6〜8にそろっている | 未調査 |
| 文字列関数 | `/sql/string-functions/` | 11、14.2 | postgresql substring（1、89） | 意図に合っていない | 関数ごとのページを求められている可能性がある | 未調査 |
| DISTINCT | `/sql/distinct/` | 125、15.4（12/21） | sql distinct（29、11.5）、select distinct（12、18.7）、sql select distinct（5、27.8） | 意図に合っていない | 12/21 に競合10本を読んだ。定番の論点はそろっていて、浅さが主因とは言えない。「使い方」「SELECT DISTINCT」の語が title と見出しに薄く、複数列の COUNT、1列だけで重複を除く、JOIN と DISTINCT、重複行の DELETE が無い | 仕様7（12/21） |
| WITH RECURSIVE | `/sql/with-recursive/` | 111、8.2（12/21） | with recursive（50、9.0）、sql with recursive（10、7.4） | 伸ばせる | 12/21 に競合9本を読んだ。半分以上が扱っていて自分に無い論点は無い。上向きの探索、循環の止め方、SEARCH 句、製品ごとの違いが無い | 候補（12/21） |
| NULL | 専用ページが無い（出ているのは問題 coalesce-03、not-in-02 と `/sql/nullif/`） | —（12/14） | postgresql null 空文字（5、10.6）、sql null 以外（4、78.0）、sql notnull（2、40.0） | 受け皿が無い | 12/14 に競合10本を読んだ。NULL 全体を1本にまとめたページは2本で、結果表も実行環境も無い。真理値表、並び順、GROUP BY、UNIQUE、NOT NULL、IS DISTINCT FROM がほぼ空白 | 仕様6（12/14） |
| UPDATE | `/sql/update/` | 74、8.4（12/14） | sql update文（17、9.5）、update文 sql（11、8.8）、postgresql update文（5、9.0） | 伸ばせる、派生の検索語 | 12/14 に競合8本を読んだ。CASE、NULL、サブクエリ、別の表の値、更新前の SELECT、BEGIN と ROLLBACK の節が無かったので 12/24 に9節を足した。1/21 に評価する | 実装済み（12/24） |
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

- （12/7）検索（11/7〜12/4）は表示2208、クリック54、平均順位8.2。表示は 11/30 の1240から1.8倍。日別は 11/29〜12/3 が165〜197。検索語は199行（139行）。
- （12/7）上位は union all（306、5.0、クリック4）、inner join（144、9.6、0）、sql case文（110、8.4、1）、not exists（49、10.3）、sql union all（43、8.7）、sql distinct（29、11.5）。「union all」は 7.2 → 5.0、「sql case文」は 9.6 → 8.4 に上がった（評価は 12/19）。ページ別は `/sql/union/` 554、`/sql/case/` 372、`/sql/inner-join/` 206、`/sql/exists/` 146、`/sql/distinct/` 118、`/postgresql/lateral/` 108、`/sql/alter-table/` 96、`/sql/full-outer-join/` 82。
- （12/7）クリック54のうちトップ28、ガイド17、問題と一覧7。ガイドのクリックは 11/30 の6から増えた。`/sql/full-outer-join/` が初めて上位に出た（82、6.8、クリック3）。`/sql/inner-join/` は表示206でクリック0。この2本を競合調査にかけた。
- （12/7）`/sql/distinct/` は表示118、順位15.9（11/30 は103、17.0）。「select distinct」は18.7、「sql select distinct」は27.8のまま。12/19 に評価する。
- （12/7）個別の問題ページは63行、表示107、クリック1。`http://` の URL は18行残る。
- （12/7）直近7日（12/1〜12/7 UTC）は PV 3724、訪問370。訪問は直接174、Bing 137、Google 30、Teams 10。入口は `/practice/` 116、トップ85、`/sql/case/` 16。select、order-by、where、like、group-by の問題が各30〜50 PV 読まれる流れは先週と同じ。Bing からの訪問は Google の4.5倍あるが、検索語は見えない。

- （12/14）検索（11/14〜12/11）は表示4611、クリック72、平均順位8.2。表示は 12/7 の2208から2.1倍。日別は 12/6〜12/10 が360〜548。検索語は432行（199行）、ページは204行。
- （12/14）上位は union all（431、4.5、クリック6）、inner join（357、4.9、0）、sql case文（172、6.9、2）、not exists（68、10.3）、sql union all（53、8.7）、sql insert文（46、9.0）、insert into values（42、7.4）、insert文（39、7.6）、with recursive（39、8.9）。ページ別は `/sql/union/` 785、`/sql/case/` 550、`/sql/inner-join/` 469、`/sql/insert/` 312（12/7 の記録には無かった。12/3 の加筆の後に出た。評価は 12/31）、`/sql/exists/` 239、`/postgresql/lateral/` 150、`/sql/alter-table/` 147、`/sql/distinct/` 123、`/sql/full-outer-join/` 121。
- （12/14）クリック72のうちトップ25、ガイド38、問題と一覧7。ガイドのクリックは 12/7 の17から2倍。ただし表示の多い語ほどクリックが付かない。「inner join」は直近7日に順位1.7で表示214、クリック0。「union all」も 12/8〜12/10 は順位2〜4で表示91、クリック0。1語の大きな検索語では、順位が上がってもクリックにつながっていない。クリックが付いているのは「full outer join とは」「sql insert」「sql interval」のような語を足した検索と、表示の少ないガイド（merge、date-arithmetic、on-conflict）。
- （12/14）個別の問題ページは93行、表示172（12/7 は63行、107）。`http://` の URL は34行、表示226に増えた（12/7 は18行）。`/sql/nullif/` は `http://` で43、`https://` で64と割れている。転送は 11/21 から効いているので再クロール待ち。
- （12/14）直近7日（12/7〜12/13 UTC）は PV 5260、訪問410。訪問は直接200、Bing 170、Google 20、chatgpt.com 20（初めて出た）。入口は `/practice/` 160、トップ78、`/sql/case/` 29、`/sql/with/` 17。select、order-by、where、join の問題が各36〜57 PV 読まれる流れは同じ。平日に多く、土日は70〜130 PV に落ちる。

- （12/21）検索（11/21〜12/18）は表示5874、クリック122、平均順位8.3。表示は 12/14 の4611から1.3倍で、伸びは鈍った。日別は 12/13〜12/17 が245〜409で、12/6〜12/10 の360〜548より少ない。検索語は505行（432行）、ページは223行。
- （12/21）クリック122のうちトップ46、ガイド66、問題と一覧9。ガイドのクリックは 12/14 の38から1.7倍。CTR は 12/15 に5.4%、12/16 に6.9%（それまでは0.5〜3%）。クリックの付いた検索語は union all 6、sql case文 2、full outer join とは 2 のほか各1で、匿名化された語が大半。
- （12/21）「inner join」の表示が 12/16（太平洋時間）から消えた。12/9〜12/15 は1日26〜41（12/11、12/12 は9、2）、順位1.0〜2.7、クリック0。12/16 は0、12/17 は1（順位10.0）、12/18 は0。ページ全体も 12/15 の30から 12/16 は4。12/17 朝（日本時間。太平洋時間では 12/16 の午後）の加筆と時期が重なるが、太平洋時間の 12/16 は日本時間の 12/16 17時からで、加筆の前の時間帯も含む。原因は分からない。順位1〜2で1週間クリック0という出方は通常の検索結果と考えにくく、表示は PC が82%。同じ時期に `/sql/union/`（36 → 9〜12）と `/sql/insert/`（74 → 10〜24）も減っている。12/28 に日別で見直す。
- （12/21）ページ別の上位は `/sql/union/` 841、`/sql/case/` 611、`/sql/inner-join/` 554、`/sql/insert/` 454、`/sql/exists/` 271、`/sql/alter-table/` 191、`/postgresql/lateral/` 166、`/sql/full-outer-join/` 152、`/sql/is-distinct-from/` 143、`/sql/distinct/` 125、`/sql/with-recursive/` 111、`/sql/nullif/` 109（別に `http://` で69）、`/sql/date-arithmetic/` 105、`/sql/update/` 100。`/sql/create-index/` は表示35、順位19.7（「sql index」40.4位）で、distinct と同じく低い。評価は 12/31。
- （12/21）`http://` の URL は28行、表示278（12/14 は34行、226）。行は減り、表示は増えた。
- （12/21）直近7日（12/14〜12/20 UTC）は PV 5410、訪問710。訪問は直接316、Bing 240、Google 62、classroom.google.com 40、Teams 25、chatgpt.com 6。入口は `/practice/` 207、トップ140、`/sql/case/` 69、`/practice/select/` 21。Google からの訪問は 12/14 の20から3倍。平日は810〜1300 PV、土日は100〜120 PV で、平日の利用（授業か研修と見るが未確認）に偏る。

次の競合調査の候補（上から）: NULLIF、IS DISTINCT FROM、CAST、SQL の練習（トップと `/practice/`）、STRING_AGG、DISTINCT ON。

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
| paiza ラーニング、Zenn の1本、gihyo（SQLアタマアカデミー）、@IT の2本、DevelopersIO、DataCamp 日本語版、Apidog | メディア、企業ブログ、個人 | INNER JOIN。paiza は JOIN 全般を1本で広く扱う（3表、ON の複数条件、ON と WHERE、自己結合、性能、FAQ） | 専用ページは浅いか古い（2001、2007、2010年）。MySQL、SQL Server、Athena。結果が画像のものが3本。DataCamp は本文が英語 | 2026-12-07 |
| RJC、はてな（dk521123）、re-engines、sql-reference、techis、techmania、DataCamp 日本語版 | 企業ブログ、個人、メディア | FULL OUTER JOIN。RJC は3製品で実行し、MySQL での代替、製品別の表、判断表まで持つ | RJC 以外は基本構文と1例まで。COALESCE は3本、3つ以上の表は1本。実行環境と練習問題は0本 | 2026-12-07 |
| Zenn の2本、ゆるふわデバッグ、abe-tatsuya、Trend Desk、Qiita の1本、ビズドットオンライン、バビロンテック | 個人、企業ブログ | ビュー。概念、メリットとデメリット、性能の一般論 | 結果表は4本だけ。PostgreSQL は1本（2019年）。OR REPLACE、一覧と定義の確認、CHECK OPTION は0本 | 2026-12-07 |
| paiza、@IT（2012）、クラスメソッド（2016）、CodingLS、ポテパン（2020）、Prisma 日本語版、Kemmy's Blog、SEへの道 | メディア、企業ブログ、個人 | UPDATE。CodingLS は21節で最も広い（CASE、サブクエリ、4製品の JOIN、エラー5例、RETURNING）。SEへの道は更新前の確認とトランザクションの手順 | 結果表が無いものが3本、更新前の表が無いものが2本。誤りが目立つ（paiza の結果表、Prisma の `SET 表名.列`、Kemmy の動かない CREATE TABLE）。PostgreSQL 向けは2本で浅い | 2026-12-14 |
| sql-learning のブログ、ANCHORED.TECH、クラスメソッド、コツコツ情報ラボ（SQL Server）、Zenn の2本、侍エンジニアブログ、SQLhub（MySQL）、Global Axis（Oracle）、Qiita の1本 | メディア、企業ブログ、個人 | NULL。ANCHORED.TECH が最も広い（3値論理、COALESCE と NULLIF、COUNT、NOT IN、JOIN）。sql-learning は「完全ガイド」の題で7論点 | 範囲が狭いページが多い。結果表があるのは4本。PostgreSQL 向けは0本。誤りがある（NULLIF の UPDATE 例、結果表の転記違い） | 2026-12-14 |
| CodingLS、アナリティクス沖縄、sqlhiroba.dev、blastengine、itc.tokyo、侍エンジニアブログ、キノコード、yuuri-programming、ビズドットオンライン、akihisa-h.com | 個人、企業ブログ、メディア | DISTINCT。CodingLS が最も広い（ROW_NUMBER での DELETE、UNIQUE 制約、性能、製品別）。アナリティクス沖縄は複数列の COUNT、JOIN、DISTINCT ON まで | 短いページが5本。結果表が無いか机上のものが多い。製品が不明のものが6本。速度の話は計測なし。練習問題は1本（3問、解答なし）。sqlhiroba.dev は別ページの演習へ誘導する | 2026-12-21 |
| Zenn の2本、RJC、sqlhub、豆蔵デベロッパーサイト、CodingLS、Qiita の2本、reontosanta（2014） | 個人、企業ブログ | WITH RECURSIVE。RJC が最も広い（上司と部下の両方向、パス、SEARCH、カレンダー、閉路、製品別、エラー原文）。豆蔵は CYCLE 句に特化 | 無限ループの例に誤りのあるものが1本、方言が混ざって動かない SQL が1本。練習問題は0本、その場で実行できるものは0本 | 2026-12-21 |

11/21 に読んだ18ページのどれにも、その場で実行できる環境と練習問題は無かった。11/23 に INSERT と ALTER TABLE で各9本を読んだ（RJC と CodingLS は両方で最も広い）。実行環境は0本、練習問題は Qiita のドリル1本だけ。読み取りは Sonnet に任せ、WebFetch の要約越しなので、見出しの階層と「載っていない」という判定には漏れがありうる。11/30 に EXISTS で7本、インデックスで12本、実行計画で8本を読んだ（ほかに2本は 403 で取得できず）。実行環境は0本、PostgreSQL 向けの練習問題は0本。WebSearch は日本での順位を返さず、指定した検索語では日本語のページがあまり出なかったため、読んだ27本が実際の上位とは限らない。12/7 に INNER JOIN で8本、FULL OUTER JOIN で7本（ほかに2本は 403）、ビューで8本を読んだ。23本とも実行環境は無く、練習問題は1本（1問）だけ。読み取りは Sonnet に任せた WebFetch の要約越しで、「扱っていない」は取得した本文に見つからなかったという意味。@IT の1本は1ページ目だけを読んだ。12/14 に UPDATE で8本、NULL で10本（ほかに1本は 403）を読んだ。18本とも実行環境は無く、練習問題は sql-learning が外部の練習ページへ誘導するだけ。読み取りは Sonnet に任せた WebFetch の要約越しで、@IT の1本は本文が文字化けしていた。12/21 に DISTINCT で10本、WITH RECURSIVE で9本を読んだ。19本とも実行環境は無く、練習問題は1本（3問、解答なし）。読み取りは Sonnet に任せた WebFetch の要約越しで、WebSearch は米国向けの結果だったため、読んだ19本が日本での上位とは限らない。Qiita と Zenn の DISTINCT の記事は検索に出たが読んでいない。

### サイト全体の品ぞろえの差（2026-11-21）

目次か sitemap を読めた日本語の9サイト（javadrive の MySQL 講座、sql-reference.com、guru99 日本語版、ITSakura、Wikibooks、侍エンジニアブログ、SQL攻略、sql-learning.net、sql-quest.com）と比べた。目次の見出しの有無で数えており、各ページの深さは見ていない。WebSearch は日本語の結果が弱く、Progate、paiza、SQLab は取得できていない。

| テーマ | 持つ競合（9のうち） | サジェスト | 自分 | PGlite で動くか（11/21 に確認） | 扱い |
|---|---|---|---|---|---|
| CREATE TABLE、ALTER、DROP、制約 | 6 | create table 9、alter table 9、外部キー 12、制約 12 | 無い | 動く（制約違反のエラーも出る） | 2026-11-21 に `/sql/create-table/` と演習8問、11/26 に `/sql/alter-table/` と演習10問を公開 |
| ビュー | 6 | 6 | 無い | 動く | 候補 |
| インデックス | 5 | 12 | 無い | 動く（EXPLAIN で Index Scan が出る） | 候補。EXPLAIN と組にする |
| 実行計画（EXPLAIN） | 1 | 7 | 無い | 動く（EXPLAIN ANALYZE も） | 2026-12-10 に `/sql/explain/` と演習8問を公開 |
| 正規化、DB 設計、ER | 5 | 6（「練習問題」を含む） | 無い | — | 候補。実行環境が生きにくい |
| ストアド、トリガー | 5 | 各10 | 無い | PL/pgSQL の関数とトリガーは動く | 見送り寄り。検索する人の多くは Oracle や MySQL の構文を探していると見る（未確認） |
| DISTINCT の専用ページ | 5前後 | 11 | 節のみ | 動く | 2026-11-21 に `/sql/distinct/` と演習8問を公開 |
| COUNT など集計関数の専用ページ | 5前後 | 11 | 節のみ | 動く | DISTINCT（当時の仕様5）の結果を見て |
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

12/7 の点検（月1回）。sql-reference.com の目次、sql-learning.net のレッスン一覧、javadrive の PostgreSQL 講座の目次（SELECT の章まで）、sql-quest.com のナビと sitemap の途中までを見た。11/21 の表に無く新しく見つかったのは、NULL の扱いの専用レッスン、SQL の処理順序、中間テーブルと多対多、ER 図（以上 sql-learning）、スキーマと search_path、一時テーブル、CREATE TABLE LIKE（以上 javadrive）、仕事の場面別の演習（sql-quest。人事、マーケティングなど）。NULL のまとめと処理順序を「次に仕様にする候補」に足した。javadrive の後半の章と sql-quest の sitemap の後半は取得できていない。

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
| Seq Scan | 8本 | 12/10 に `/sql/explain/` を公開（以下の行も同じ） |
| cost、rows | 各7本 | 同上 |
| EXPLAIN と EXPLAIN ANALYZE の違い | 6本 | 同上 |
| 遅い問い合わせの直し方 | 6本（体系的なのは3本） | 同上（仕様3へ送る） |
| 読む順、width、actual time、loops、Bitmap Scan | 各5本 | 同上 |
| Index Scan、結合の方式、ANALYZE が実行される注意 | 各4本 | 同上 |
| Index Only Scan、統計情報、見積もりと実測のずれ | 各3本 | 同上 |
| BUFFERS などのオプション | 2本 | FAQ で1段落 |
| Sort、Aggregate | 1〜2本、1本 | 同上 |
| その場で実行、練習問題 | 0本、Oracle 向け1本 | 12/10 に演習8問を追加 |

サジェストは「仕様」の1に書いた（インデックスは 12/3 に実装済み）。

### INNER JOIN（2026-12-07、競合8本）

| 論点 | 競合 | 自分 |
|---|---|---|
| 基本構文 | 8本 | あり |
| ON の意味、一致しない行が落ちる | 各約6本 | あり |
| LEFT JOIN との違い | 約5本 | あり（11/13 に追加） |
| 別名 | 4本 | あり |
| 性能 | 3本 | 12/17 に FAQ で追加 |
| JOIN と INNER JOIN（INNER の省略） | 2本 | 12/17 に節を追加 |
| 3つ以上の表 | 2本 | 12/17 に追加 |
| 自己結合 | 2本 | 別ガイド（`/sql/self-join/`）。12/17 に関連構文へ追加 |
| ON の複数条件 | 1本 | 12/17 に追加 |
| ON と WHERE の違い、書く順番 | 1本 | 12/17 に追加 |
| カンマで並べる古い書き方 | 1〜2本 | 12/17 に追加 |
| USING | 0本 | 12/17 に追加 |
| 行が増える（1対多）の説明 | 0本 | あり |
| ベン図 | 本文では確認できず | 無い（入れない） |
| その場で実行、練習問題 | 0本（外部の実行環境へのリンクは2本）、paiza はドリルへリンク | あり |

サジェスト: 「inner join」left join 違い、とは、複数、on 複数条件、書き方、on、outer join、join 違い。「sql inner join」使い方、outer join 違い、where、複数テーブル、where 順番。「内部結合」外部結合 違い、イメージ、ベン図。

### FULL OUTER JOIN（2026-12-07、競合7本）

| 論点 | 競合 | 自分 |
|---|---|---|
| 基本構文、両側の NULL | 7本 | あり |
| OUTER の省略 | 4本 | あり（メモ） |
| LEFT、RIGHT、INNER との違い | 3本（一部2本） | あり（行数の比較） |
| COALESCE でキーをまとめる | 3本 | あり |
| UNION での代替（MySQL） | 3本 | 無い → 仕様3 |
| CROSS JOIN との違い | 3本 | 無い → 仕様3 |
| 使い道 | 3本 | FAQ に1問 → 仕様3 |
| 製品ごとの対応 | 3本 | 無い → 仕様3（FAQ のみ） |
| 集計との組み合わせ | 3本 | 無い（入れない） |
| 片方にしか無い行（IS NULL） | 2〜3本 | あり（2節。競合より厚い） |
| USING | 2本 | 無い → 仕様3 |
| WHERE と ON の条件の位置 | 2本 | WHERE の落とし穴だけ |
| 3つ以上の表 | 1本 | 無い → 仕様3 |
| その場で実行、練習問題 | 0本、0本 | あり |

サジェスト: 「full outer join」cross join 違い、使い道、3つ以上、postgresql、mysql、oracle。「sql full outer join」とは、using、vs union、vs left join、excluding inner join。「完全外部結合」とは、union、ベン図。

### ビュー（2026-12-07、競合8本）

| 論点 | 競合 | 自分 |
|---|---|---|
| ビューとは、CREATE VIEW | 8本、8本 | ガイドが無い → 仕様4 |
| テーブルとの違い、メリットとデメリット、性能 | 各約6本 | 同上 |
| 元の表の変更の影響 | 5本 | 同上 |
| 更新可能ビュー | 5本（条件が具体的なのは2本） | 同上 |
| ビューを SELECT する例、マテリアライズドビュー、権限 | 各約4本 | 同上（権限は入れない） |
| DROP VIEW | 2本 | 同上 |
| ビューからビュー、CTE との使い分け | 1〜2本、0〜1本 | 同上 |
| CREATE OR REPLACE VIEW、一覧と定義の確認、WITH CHECK OPTION | 各0本 | 同上 |
| その場で実行、練習問題 | 0本、1本（1問） | 仕様4 で付ける |

サジェストは「仕様」の4に書いた。

### UPDATE（2026-12-14、競合8本）

| 論点 | 競合 | 自分 |
|---|---|---|
| 基本構文、複数列 | 8本、8本 | あり |
| サブクエリの結果で更新 | 6本 | あり（12/24 に足した） |
| 別の表の値で更新（FROM、JOIN） | 6本 | あり（12/24 に足した。詳細は `/sql/update-from/`） |
| WHERE 忘れの危険 | 5本 | あり（よくある間違い） |
| 現在の値での計算、複数行の更新 | 各4本 | あり |
| IN や EXISTS で対象を絞る | 4本 | あり（12/24 に足した） |
| CASE で行ごとに違う値 | 3本 | あり（12/24 に足した） |
| NULL に更新、NULL の行を更新 | 3本 | あり（12/24 に足した） |
| RETURNING、更新件数 | 各3本 | あり（件数は 12/24 に足した） |
| LIMIT 付きの更新 | 3本 | あり（12/24、FAQ） |
| 更新前の SELECT、BEGIN と ROLLBACK | 各2本 | あり（12/24 に足した） |
| エラー例（型、制約） | 2本 | あり（12/24 に足した） |
| 製品ごとの違い、性能とロック | 2本、1本 | 無い（入れない） |
| 結合先が複数行に合うときの挙動 | 0本 | `/sql/update-from/` にある |
| その場で実行、練習問題 | 0本、0本 | あり |

サジェスト（12/14）は「sql update」複数、select、join、別テーブルの値、null、inner join、複数行 一括、from。「sql update文」null、select、inner join、case、set 複数。「sql update case」更新しない、else 更新しない、複数列、複数条件。

### NULL（2026-12-14、競合10本）

| 論点 | 競合 | 自分 |
|---|---|---|
| IS NULL、IS NOT NULL | 9本 | `/sql/coalesce/` にある。専用ページは無い → 仕様6（以下同じ） |
| COALESCE で置き換える | 6本 | `/sql/coalesce/` |
| NULL 以外の抽出 | 5本 | `/sql/coalesce/` に IS NOT NULL の節 |
| NULL とは（0、空文字との違い） | 4本（部分的に3本） | `/sql/coalesce/` |
| 集計と NULL | 4本 | `/sql/coalesce/` は AVG だけ |
| NOT IN と NULL | 4本 | `/sql/not-in/`、`/sql/exists/` |
| NULLIF | 3本 | `/sql/nullif/` |
| 「= NULL」が効かない理由（unknown と WHERE） | 2本（「不明だから」だけは6本） | 無い |
| <> で NULL の行が落ちる | 2本 | `/sql/is-distinct-from/` |
| NULL を含む計算、連結 | 1本 | 無い |
| ORDER BY での位置 | 1本 | 未確認（`/sql/order-by/` を実装の前に見る） |
| AND・OR・NOT の真理値表 | 部分的に1本 | 無い |
| GROUP BY と DISTINCT | 部分的に1本 | `/sql/distinct/` に NULL の節 |
| INSERT、UPDATE で NULL を入れる | 部分的に1本（誤りあり） | `/sql/insert/` にある |
| UNIQUE と NULL、NOT NULL 制約、IS DISTINCT FROM | 各0本 | create-table、is-distinct-from に分かれている |
| その場で実行、練習問題 | 0本、外部への誘導が1本 | 仕様6 で付ける |

サジェストは「仕様」の6に書いた。

### DISTINCT（2026-12-21、競合10本）

| 論点 | 競合 | 自分 |
|---|---|---|
| 基本構文、複数列は組み合わせで判定 | 10本、10本 | あり。一般形が目立たない → 仕様7 |
| GROUP BY との違い | 8本 | あり |
| COUNT(DISTINCT) | 7本 | あり（NULL を数えない点も） |
| NULL の扱い | 5〜6本（1本は不正確） | あり |
| ORDER BY との併用 | 3本（軽く2本） | あり（エラー例つき） |
| DISTINCT ON | 3本 | あり（節と別ガイド） |
| 複数列の COUNT DISTINCT | 3本（2本は CONCAT） | 無い → 仕様7 |
| SELECT DISTINCT * | 3本 | 無い → 仕様7 |
| JOIN で増えた行を DISTINCT で消す是非 | 3本（部分的に2本） | 無い → 仕様7 |
| ROW_NUMBER で1列だけ重複を除く | 3本（コードは1本） | FAQ に DISTINCT ON と GROUP BY だけ → 仕様7 |
| 重複行の DELETE | 3本（コードは1本） | 無い → 仕様7 |
| 速度（GROUP BY との比較）、インデックス | 3本、4本（計測なし） | 無い → 仕様7（FAQ。EXPLAIN の実物） |
| HAVING COUNT > 1 で重複を検出 | 2本 | あり（Tips） |
| UNIQUE 制約、製品ごとの違い | 各2本 | 無い（入れない） |
| SUM(DISTINCT)、EXISTS への書き換え、ALL との違い | 各1本 | 無い → SUM と EXISTS は仕様7 |
| 括弧付き DISTINCT(col) の誤解 | 0本 | あり |
| その場で実行、練習問題 | 0本、1本（3問、解答なし） | あり（演習8問） |

サジェスト: 「sql distinct」とは、使い方、count、on、一部だけ、order by、from、group by 違い、order by 併用。「select distinct」とは、on、count、複数カラム、order by、sql、oracle、distinctrow。「sql select distinct」combination of columns、count、group by、sum。「sql distinct 使い方」count、sql server、oracle。「sql 重複 削除」1件 残す、group by、distinct 以外、特定 カラム、exists、カウント、複数カラム。「sql 重複 除外」union、sum、group by。

title の比較: 競合は「DISTINCTの使い方」（3本）、「DISTINCTとは？」（1本）、「SELECT DISTINCT」（1本）、「完全ガイド」（1本）。自分は「SQLのDISTINCTとは？重複を除く書き方と複数列・COUNT・GROUP BYとの違い」。

### WITH RECURSIVE（2026-12-21、競合9本）

| 論点 | 競合 | 自分 |
|---|---|---|
| 基本構文（非再帰項と再帰項） | 9本 | あり |
| 階層をたどる | 8本 | あり |
| 無限ループ、循環 | 7本 | あり（よくある間違い、終了条件の節） |
| 深さ（level） | 6本 | あり |
| 経路（path） | 6本 | 文字列はあり。配列は無い |
| 連番 | 4本 | あり |
| CYCLE 句 | 4本 | Tips にある |
| 製品ごとの違い | 4本（Oracle の CONNECT BY は2本） | 無い |
| UNION と UNION ALL | 3本 | あり |
| 深さの上限で止める | 3本 | あり（Tips） |
| 最大再帰回数の設定（MySQL、SQL Server） | 3本 | 無い |
| 上向きにたどる（祖先） | 2本 | 無い |
| SEARCH 句 | 2本 | 無い |
| 配列で訪問済みを持つ | 2本 | 無い |
| 日付の連番、LIMIT | 各2本 | 無い |
| 部品表、最短経路 | 各1本 | 無い |
| 起点を変えて部分木だけ | 1本 | あり |
| 型が合わないエラー | 1本 | あり |
| その場で実行、練習問題 | 0本、0本 | あり（演習8問） |

サジェスト: 「with recursive」sql、応用情報、とは、mysql、sqlserver、oracle、with 違い、union all。「sql with recursive」とは、使い方、postgresql、tree、cte。「postgresql with recursive」複数、無限 ループ、階層、cycle、update、tree。「sql 再帰」再帰クエリ、無限 ループ、oracle、再帰結合、再帰検索。「再帰クエリ」とは、postgresql、sqlserver、oracle、mysql、sqlite。
