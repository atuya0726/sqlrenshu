import type { SqlTopic } from './sqlTopics';

export const insertTopic: SqlTopic = {
  "slug": "insert",
  "label": "INSERT",
  "title": "SQLのINSERT文とは？VALUESでデータを追加する書き方",
  "description": "SQLのINSERT文をPostgreSQLの元の表・SQL・結果表で解説。VALUESでの1行追加、列の省略とDEFAULT、複数行、INSERT SELECT、RETURNINGを演習付きで学べます。",
  "lead": "INSERTは、表に新しい行を追加するSQLです。商品表に商品を1件追加する、まとめて追加する、別の表の内容をコピーして追加する、といった作業ができます。追加前の表と追加後の表を見比べながら読みましょう。",
  "sampleIntro": "productsは1行が商品1件です。idは主キー、nameは商品名、priceは価格（円）、stockは在庫数で、stockを省略すると0が入ります。arrivalsは入荷予定の商品で、products追加用の元データです。以降の各例は追加前の状態から始めます。商品の例では追加後のproductsをid順に表示します。",
  "sampleTables": [
    {
      "caption": "products：商品3件（追加前）",
      "headers": [
        "id",
        "name",
        "price",
        "stock"
      ],
      "rows": [
        [
          "1",
          "ノート",
          "200",
          "50"
        ],
        [
          "2",
          "ペン",
          "120",
          "100"
        ],
        [
          "3",
          "消しゴム",
          "80",
          "0"
        ]
      ]
    },
    {
      "caption": "arrivals：入荷予定2件",
      "headers": [
        "id",
        "name",
        "price",
        "stock"
      ],
      "rows": [
        [
          "4",
          "定規",
          "150",
          "30"
        ],
        [
          "5",
          "付箋",
          "100",
          "20"
        ]
      ]
    }
  ],
  "syntax": "INSERT INTO products (id, name, price, stock)\nVALUES (4, '定規', 150, 30);",
  "sections": [
    {
      "heading": "INSERT INTO ... VALUESで1行を追加する",
      "body": "INSERT INTOの後に表名と列名のリスト、VALUESの後に同じ順番で値を書きます。列名と値は位置で対応します。文字列はシングルクォートで囲みます。この文を実行すると、定規の行が1件増えて4行になります。INSERT自体は結果表を返さないため、追加後の表はSELECTで確認します。",
      "code": "INSERT INTO products (id, name, price, stock)\nVALUES (4, '定規', 150, 30);\n\nSELECT * FROM products ORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "name",
          "price",
          "stock"
        ],
        "rows": [
          [
            "1",
            "ノート",
            "200",
            "50"
          ],
          [
            "2",
            "ペン",
            "120",
            "100"
          ],
          [
            "3",
            "消しゴム",
            "80",
            "0"
          ],
          [
            "4",
            "定規",
            "150",
            "30"
          ]
        ]
      }
    },
    {
      "heading": "列を省略してDEFAULTの値に任せる",
      "body": "列名のリストに書かなかった列には、その列のDEFAULT、なければNULLが入ります。stockにはDEFAULT 0があるので、定規の在庫は0になります。NOT NULLでDEFAULTもない列を省略するとエラーになるため、nameやpriceは省略できません。",
      "links": [{ "label": "すでにある列に、既定値を付ける（ALTER TABLE）", "href": "/sql/alter-table/#default" }],
      "code": "INSERT INTO products (id, name, price)\nVALUES (4, '定規', 150);\n\nSELECT * FROM products ORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "name",
          "price",
          "stock"
        ],
        "rows": [
          [
            "1",
            "ノート",
            "200",
            "50"
          ],
          [
            "2",
            "ペン",
            "120",
            "100"
          ],
          [
            "3",
            "消しゴム",
            "80",
            "0"
          ],
          [
            "4",
            "定規",
            "150",
            "0"
          ]
        ]
      }
    },
    {
      "heading": "列名のリストを省略すると定義順で対応する",
      "body": "PostgreSQLでは列名を書かずに4つの値を並べれば、id、name、price、stockの順に入ります。値を3つだけ書くと、先頭3列へ入り、stockにはDEFAULTの0が入ります。価格と在庫のように型が同じ列は、値の順番を逆にしてもエラーにならずに入るので、対応する列を明示すると確認しやすくなります。",
      "code": "INSERT INTO products VALUES (4, '定規', 150, 30);\nINSERT INTO products VALUES (5, '付箋', 100);\n\nSELECT * FROM products ORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "name",
          "price",
          "stock"
        ],
        "rows": [
          [
            "1",
            "ノート",
            "200",
            "50"
          ],
          [
            "2",
            "ペン",
            "120",
            "100"
          ],
          [
            "3",
            "消しゴム",
            "80",
            "0"
          ],
          [
            "4",
            "定規",
            "150",
            "30"
          ],
          [
            "5",
            "付箋",
            "100",
            "0"
          ]
        ]
      }
    },
    {
      "heading": "NULLを入れる場合と列を省略する場合",
      "body": "値が未入力だと明示するにはNULLと書きます。列を省略するとDEFAULTが使われます。入荷メモはNULLを許す列なので、定規はNULL、付箋は既定値の「確認待ち」になります。products.stockにはNOT NULLがあるため、明示的なNULLはエラーです。",
      "links": [{ "label": "NULLの行を探す、NULL以外を取り出す", "href": "/sql/null/#is-null" }],
      "code": "CREATE TABLE arrival_notes (\n  product_id integer PRIMARY KEY,\n  note text DEFAULT '確認待ち'\n);\nINSERT INTO arrival_notes (product_id, note) VALUES (4, NULL);\nINSERT INTO arrival_notes (product_id) VALUES (5);\n\nSELECT * FROM arrival_notes ORDER BY product_id;",
      "resultTable": {
        "headers": [
          "product_id",
          "note"
        ],
        "rows": [
          [
            "4",
            "NULL"
          ],
          [
            "5",
            "確認待ち"
          ]
        ]
      },
      "failing": {
        "code": "INSERT INTO products (id, name, price, stock) VALUES (4, '定規', 150, NULL);",
        "error": "null value in column \"stock\" of relation \"products\" violates not-null constraint"
      }
    },
    {
      "heading": "IDENTITY・SERIALで連番を自動採番する",
      "id": "auto-number",
      "body": "連番の列はINSERTの列名から外すか、値にDEFAULTを指定します。IDENTITY列と、既存の定義でよく見かけるPostgreSQLのSERIAL列の両方で、自動採番によって1、2が入ります。",
      "code": "CREATE TABLE receiving_log (\n  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  legacy_no serial,\n  product_name text NOT NULL\n);\nINSERT INTO receiving_log (product_name) VALUES ('定規');\nINSERT INTO receiving_log (id, legacy_no, product_name)\nVALUES (DEFAULT, DEFAULT, '付箋');\n\nSELECT * FROM receiving_log ORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "legacy_no",
          "product_name"
        ],
        "rows": [
          [
            "1",
            "1",
            "定規"
          ],
          [
            "2",
            "2",
            "付箋"
          ]
        ]
      }
    },
    {
      "heading": "文字列と日付の書き方",
      "body": "文字列は単引用符で囲みます。名前に単引用符が含まれるときは、同じ記号を2個続けて書きます。日付は年月日を年から並べ、DATEを付ければ日付型だと明示できます。",
      "code": "CREATE TABLE suppliers (\n  id integer PRIMARY KEY,\n  name text NOT NULL,\n  opened_on date NOT NULL\n);\nINSERT INTO suppliers (id, name, opened_on)\nVALUES (1, 'O''Brien文具', DATE '2026-12-03');\n\nSELECT * FROM suppliers ORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "name",
          "opened_on"
        ],
        "rows": [
          [
            "1",
            "O'Brien文具",
            "2026-12-03"
          ]
        ]
      }
    },
    {
      "heading": "VALUESに複数行を並べてまとめて追加する",
      "body": "VALUESの後に、カッコで囲んだ行をカンマで区切って並べると、1つの文で複数行を追加できます。定規と付箋を1回で追加し、表は5行になります。どれか1行でも制約に反するとエラーになり、追加される行はありません。",
      "code": "INSERT INTO products (id, name, price, stock)\nVALUES\n  (4, '定規', 150, 30),\n  (5, '付箋', 100, 20);\n\nSELECT * FROM products ORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "name",
          "price",
          "stock"
        ],
        "rows": [
          [
            "1",
            "ノート",
            "200",
            "50"
          ],
          [
            "2",
            "ペン",
            "120",
            "100"
          ],
          [
            "3",
            "消しゴム",
            "80",
            "0"
          ],
          [
            "4",
            "定規",
            "150",
            "30"
          ],
          [
            "5",
            "付箋",
            "100",
            "20"
          ]
        ]
      }
    },
    {
      "heading": "INSERT ... SELECTで別の表の行を追加する",
      "body": "VALUESの代わりにSELECTを書くと、別の表の検索結果をそのまま追加できます。arrivalsの2行をproductsへコピーするため、列名リストとSELECTの列は同じ数・同じ順番にします。入荷予定の表は変わらず、productsだけが5行になります。",
      "links": [{ "label": "集計した結果を保存する、登録済みの行を除いて追加する（INSERT … SELECT）", "href": "/sql/insert-select/" }],
      "code": "INSERT INTO products (id, name, price, stock)\nSELECT id, name, price, stock\nFROM arrivals;\n\nSELECT * FROM products ORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "name",
          "price",
          "stock"
        ],
        "rows": [
          [
            "1",
            "ノート",
            "200",
            "50"
          ],
          [
            "2",
            "ペン",
            "120",
            "100"
          ],
          [
            "3",
            "消しゴム",
            "80",
            "0"
          ],
          [
            "4",
            "定規",
            "150",
            "30"
          ],
          [
            "5",
            "付箋",
            "100",
            "20"
          ]
        ]
      }
    },
    {
      "heading": "RETURNINGで追加した行をその場で受け取る",
      "body": "RETURNINGを付けると、追加した行の値をINSERTの結果として受け取れます。stockを省略した行にはDEFAULTの0が入っていることを、別のSELECTなしで確認できます。結果には追加した1行だけが出ます。",
      "links": [{ "label": "RETURNINGの使い方（自動採番のid、UPDATE・DELETEでの例）", "href": "/postgresql/returning/" }],
      "code": "INSERT INTO products (id, name, price)\nVALUES (4, '定規', 150)\nRETURNING *;",
      "resultTable": {
        "headers": [
          "id",
          "name",
          "price",
          "stock"
        ],
        "rows": [
          [
            "4",
            "定規",
            "150",
            "0"
          ]
        ]
      }
    },
    {
      "heading": "複数行INSERTで主キーが重複すると、その文の追加は取り消される",
      "body": "下の失敗例では先頭行のid 4は空いていますが、2行目のid 3は既存の商品と重複します。1つのINSERTが失敗するため、定規も追加されません。",
      "links": [{ "label": "エラーにせず、重複した行を飛ばす・上書きする（ON CONFLICT）", "href": "/postgresql/on-conflict/" }],
      "code": "SELECT id, name FROM products ORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "name"
        ],
        "rows": [
          [
            "1",
            "ノート"
          ],
          [
            "2",
            "ペン"
          ],
          [
            "3",
            "消しゴム"
          ]
        ]
      },
      "failing": {
        "code": "INSERT INTO products (id, name, price)\nVALUES (4, '定規', 150), (3, '消しゴム', 80);",
        "error": "duplicate key value violates unique constraint \"products_pkey\""
      }
    },
    {
      "heading": "指定した列数と値の数を合わせる",
      "body": "id、name、priceの3列を指定したら、各行に3つの値が必要です。下の失敗例は価格の値がなく、追加できません。",
      "code": "SELECT id, price FROM products ORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "price"
        ],
        "rows": [
          [
            "1",
            "200"
          ],
          [
            "2",
            "120"
          ],
          [
            "3",
            "80"
          ]
        ]
      },
      "failing": {
        "code": "INSERT INTO products (id, name, price) VALUES (4, '定規');",
        "error": "INSERT has more target columns than expressions"
      }
    },
    {
      "heading": "列の型に合う値を書く",
      "body": "priceは整数の列です。数値にできない「無料」という文字列を入れると失敗します。無料の商品を表現するなら、価格として整数の0を渡します。",
      "code": "INSERT INTO products (id, name, price) VALUES (4, 'お試し品', 0);\n\nSELECT id, price FROM products ORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "price"
        ],
        "rows": [
          [
            "1",
            "200"
          ],
          [
            "2",
            "120"
          ],
          [
            "3",
            "80"
          ],
          [
            "4",
            "0"
          ]
        ]
      },
      "failing": {
        "code": "INSERT INTO products (id, name, price) VALUES (5, '見本', '無料');",
        "error": "invalid input syntax for type integer: \"無料\""
      }
    }
  ],
  "mistakes": [],
  "notes": [
    {
      "title": "ON CONFLICT DO NOTHINGで重複をエラーにしない",
      "body": "PostgreSQLのON CONFLICTを使うと、主キーなどの重複があるときの動作を指定できます。DO NOTHINGなら、重複した行だけを追加せずにスキップします。次の例はid 3がすでにあるので、0行の追加になります。",
      "links": [{ "label": "重複した行を、新しい値で更新する（ON CONFLICT DO UPDATE）", "href": "/postgresql/on-conflict/" }],
      "code": "INSERT INTO products (id, name, price, stock)\nVALUES (3, '消しゴム', 80, 0)\nON CONFLICT (id) DO NOTHING;"
    }
  ],
  "faqs": [
    {
      "question": "列名のリストは省略できますか？",
      "answer": "できます。INSERT INTO products VALUES (4, '定規', 150, 30)のように書くと、表を作ったときの列の順番で値が対応します。列の追加や順番の変更で壊れやすいため、列名を書くほうが安全です。"
    },
    {
      "question": "追加した結果はどう確認しますか？",
      "answer": "追加後にSELECTで表を見るか、INSERTにRETURNINGを付けて追加した行を受け取ります。このページの各例では、確認用のSELECTを続けて示しています。"
    },
    {
      "question": "文字列の値はどう書きますか？",
      "answer": "シングルクォートで囲みます。ダブルクォートは表名や列名などの識別子を囲む記号で、値には使いません。"
    },
    {
      "question": "一度に複数行を追加できますか？",
      "answer": "VALUESに複数行を並べるか、INSERT ... SELECTを使えば、1つの文で複数行を追加できます。どれか1行でも制約に反すると、その文で追加される行はありません。"
    }
  ],
  "references": [
    {
      "label": "PostgreSQL公式：データの挿入",
      "url": "https://www.postgresql.org/docs/current/dml-insert.html",
      "description": "INSERTの基本、列の省略、複数行"
    },
    {
      "label": "PostgreSQL公式：INSERT",
      "url": "https://www.postgresql.org/docs/current/sql-insert.html",
      "description": "INSERTの構文、DEFAULT、ON CONFLICT、RETURNING"
    },
    {
      "label": "PostgreSQL公式：変更した行からのデータ返却",
      "url": "https://www.postgresql.org/docs/current/dml-returning.html",
      "description": "RETURNING句の使い方"
    }
  ],
  "related": [
    "update",
    "delete",
    "select",
    "where",
    "insert-select",
    "create-table",
    "transaction"
  ],
  "seeAlso": [{ "label": "ON CONFLICT（PostgreSQL）", "href": "/postgresql/on-conflict/" }, { "label": "RETURNING（PostgreSQL）", "href": "/postgresql/returning/" }],
  "practiceCategory": "insert"
};
