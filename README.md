# SQL練習室

[SQL練習室](https://sqlrenshu.com/)は、ブラウザだけで SQL を書いて試せる、無料の学習サイトです。登録もインストールも要りません。

SQL は、ブラウザの中で動く PostgreSQL（[PGlite](https://pglite.dev/)）で実行します。書いた SQL と進捗は、使っている端末だけに保存します。

## できること

- **[SQL練習問題](https://sqlrenshu.com/practice/)**: 400問以上。SQL を書いて実行すると、その場で正誤が分かります。[初級](https://sqlrenshu.com/practice/beginner/)、[中級](https://sqlrenshu.com/practice/intermediate/)、[上級](https://sqlrenshu.com/practice/advanced/)から選べます。
- **[SQL100本ノック](https://sqlrenshu.com/practice/100-knock/)**: 練習問題から100問を選び、10問ずつ10組に並べています。
- **[SQL入門ガイド](https://sqlrenshu.com/sql/)**: SELECT から結合、集計、サブクエリ、[ウィンドウ関数](https://sqlrenshu.com/sql/window-functions/)まで、構文ごとの使い方を例文と実行結果で説明します。例文は書き換えて試せます。
- **[SQL実行環境](https://sqlrenshu.com/playground/)**: 設問なしで、好きな SQL を実行できます。サンプルデータ3組つきで、書いた SQL をリンクで共有できます。
- **[PostgreSQL固有機能](https://sqlrenshu.com/postgresql/)**: PostgreSQL ならではの構文の解説です。

ほかの学習サイトとの違いは、[SQL練習サイトの比較](https://sqlrenshu.com/practice/sites/)にまとめています。

## 仕組み

- [Astro](https://astro.build/) で静的な HTML を作り、Cloudflare Workers Static Assets で配信しています。サーバー側の API とデータベースはありません。
- PGlite（WASM 版の PostgreSQL）を Web Worker で動かし、エディタには CodeMirror 6 を使っています。
- 採点は、SQL の書き方ではなく実行結果を比べます。同じ結果になる別の書き方も正解です。
- 全問の模範解答と、ガイドの例文は、テストで実際に実行して結果を確かめています。

設計は [docs/architecture.md](docs/architecture.md)、問題とガイドの編集ルールは [docs/practice-guide.md](docs/practice-guide.md) と [docs/sql-guide.md](docs/sql-guide.md) にあります。

## 開発

pnpm を使います。

```sh
pnpm install
pnpm dev      # 開発サーバー
pnpm test     # 全テスト。模範解答を PGlite で実行する
pnpm build    # 型チェックとビルド
```

## 誤りや不具合を見つけたら

[お問い合わせ](https://sqlrenshu.com/contact/)からお知らせください。
