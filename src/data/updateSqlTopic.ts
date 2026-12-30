import type { SqlTopic } from './sqlTopics';

export const updateTopic: SqlTopic = {
  "slug": "update",
  "label": "UPDATE",
  "title": "SQLのUPDATE文とは？WHEREで行を選んで値を書き換える",
  "description": "SQLのUPDATE文をPostgreSQLの元の表・SQL・結果表で解説。SETとWHEREの書き方、複数列の更新、現在の値を使った計算、複数行の更新、RETURNING、WHERE忘れの危険を学べます。",
  "lead": "UPDATEは、表にすでにある行の値を書き換えるSQLです。SETで新しい値を指定し、WHEREで書き換える行を選びます。WHEREを書き忘れると全行が書き換わるため、どの行が対象になるかを結果で確かめながら覚えましょう。",
  "sampleIntro": "productsは1行が商品1件です。idは主キー、nameは商品名、priceは価格（円）、stockは在庫数です。priceは未定のときにNULLを入れられる列で、stockはNOT NULLの列です。消しゴムと付箋は在庫が0です。arrivalsは入荷の一覧で、product_idがproductsのidに対応し、quantityは入荷した数量です。arrivalsは、サブクエリとFROMの節で使います。以降の各例は、この更新前の状態から始め、更新後のproductsをid順に表示した結果を示します。",
  "sampleTables": [
    {
      "caption": "products：商品5件（更新前）",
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
    },
    {
      "caption": "arrivals：入荷3件",
      "headers": [
        "product_id",
        "quantity"
      ],
      "rows": [
        [
          "1",
          "10"
        ],
        [
          "3",
          "40"
        ],
        [
          "5",
          "25"
        ]
      ]
    }
  ],
  "syntax": "UPDATE products\nSET price = 130\nWHERE id = 2;",
  "sections": [
    {
      "heading": "UPDATE ... SET ... WHEREで1行を書き換える",
      "body": "UPDATEの後に表名、SETの後に「列 = 新しい値」、WHEREの後に対象の条件を書きます。idは主キーなので、WHERE id = 2はペンの1行だけを選びます。ペンの価格が120から130に変わり、ほかの4行は変わりません。",
      "code": "UPDATE products\nSET price = 130\nWHERE id = 2;\n\nSELECT * FROM products ORDER BY id;",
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
            "130",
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
      "heading": "複数の列をカンマで区切って同時に書き換える",
      "body": "SETには、カンマで区切って複数の列を並べられます。ノートの価格を250、在庫を40にまとめて書き換えます。列ごとにUPDATEを分けず、1つの文で1行をまとめて更新できます。",
      "code": "UPDATE products\nSET price = 250, stock = 40\nWHERE id = 1;\n\nSELECT * FROM products ORDER BY id;",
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
            "250",
            "40"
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
      "heading": "現在の値を使って計算した結果に書き換える",
      "body": "SETの右辺に、その行の現在の列を使った式を書けます。stock = stock - 1は「今の在庫から1を引く」という意味です。ペンの在庫が100から99になります。右辺の列名は、更新前のその行の値を指します。",
      "code": "UPDATE products\nSET stock = stock - 1\nWHERE id = 2;\n\nSELECT * FROM products ORDER BY id;",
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
            "99"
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
      "heading": "WHEREに合う複数の行をまとめて書き換える",
      "body": "WHEREの条件に合う行がいくつあっても、すべて書き換わります。stock = 0の消しゴムと付箋の2行が対象になり、在庫がどちらも20になります。条件に合わない3行は変わりません。",
      "links": [{ "label": "ビューを通して、決まった範囲の行だけを更新する", "href": "/sql/create-view/#update" }],
      "code": "UPDATE products\nSET stock = 20\nWHERE stock = 0;\n\nSELECT * FROM products ORDER BY id;",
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
            "20"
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
      "heading": "CASEで行ごとに違う値に書き換える",
      "body": "SETの右辺にCASEを書くと、1回のUPDATEで行ごとに違う値を入れられます。ここでは150円以上の商品を20円値下げし、100円未満の商品を10円値上げします。ノートは180、定規は130、消しゴムは90になります。ELSE priceは「どの条件にも合わない行は今の値のまま」という意味で、ペンと付箋の価格は変わりません。CASEそのものの書き方は、CASEのガイドで説明しています。",
      "links": [{ "label": "CASEの書き方", "href": "/sql/case/" }],
      "code": "UPDATE products\nSET price = CASE\n  WHEN price >= 150 THEN price - 20\n  WHEN price < 100 THEN price + 10\n  ELSE price\nEND;\n\nSELECT * FROM products ORDER BY id;",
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
            "180",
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
            "90",
            "0"
          ],
          [
            "4",
            "定規",
            "130",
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
      "heading": "CASEのELSEを省くと、条件に合わない行がNULLになる",
      "links": [{ "label": "値が変わる行だけを更新する（IS DISTINCT FROM）", "href": "/sql/is-distinct-from/#update" }],
      "body": "ELSEを書かないと、どのWHENにも合わない行ではCASEがNULLを返し、そのNULLがpriceに入ります。下のSQLでは、150円未満の3行の価格が消えてしまいます。更新したくない行があるときは、ELSE priceで元の値を入れるか、UPDATEにWHERE price >= 150を付けて対象から外します。ELSE priceの行は同じ値で更新されたものとして更新件数に数えられ、WHEREで外した行は数えられません。",
      "code": "UPDATE products\nSET price = CASE\n  WHEN price >= 150 THEN price - 20\nEND;\n\nSELECT * FROM products ORDER BY id;",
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
            "180",
            "50"
          ],
          [
            "2",
            "ペン",
            "NULL",
            "100"
          ],
          [
            "3",
            "消しゴム",
            "NULL",
            "0"
          ],
          [
            "4",
            "定規",
            "130",
            "30"
          ],
          [
            "5",
            "付箋",
            "NULL",
            "0"
          ]
        ]
      }
    },
    {
      "heading": "列の値をNULLに書き換える",
      "body": "価格を「未定」に戻すように、値が無い状態にするときは、SETの右辺にNULLを書きます。SETの=は代入なので、NULLにもそのまま使えます。ここでは定規の価格をNULLにします。NULLを入れられるのは、NULLを許す列だけです。stockにはNOT NULL制約が付いているので、NULLを入れようとするとエラーになり、行は変わりません。",
      "code": "UPDATE products\nSET price = NULL\nWHERE id = 4;\n\nSELECT * FROM products ORDER BY id;",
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
            "NULL",
            "30"
          ],
          [
            "5",
            "付箋",
            "100",
            "0"
          ]
        ]
      },
      "failing": {
        "code": "UPDATE products\nSET stock = NULL\nWHERE id = 4;",
        "error": "null value in column \"stock\" of relation \"products\" violates not-null constraint"
      }
    },
    {
      "heading": "WHERE … IS NULLで、NULLの行だけを書き換える",
      "body": "NULLの行を選ぶ条件には、= NULLではなくIS NULLを使います。下のSQLは、1つ目のUPDATEで定規の価格をNULLにし、2つ目のUPDATEで価格がNULLの行だけを160円にします。2つ目の条件をWHERE price = NULLと書くと、エラーは出ませんが、更新件数は0件（UPDATE 0）で、定規の価格はNULLのままです。= NULLの比較は、priceがNULLの行でも真にならないためです。",
      "links": [{ "label": "NULLとの比較が、trueにもfalseにもならない理由", "href": "/sql/null/#unknown" }],
      "code": "UPDATE products\nSET price = NULL\nWHERE id = 4;\n\nUPDATE products\nSET price = 160\nWHERE price IS NULL;\n\nSELECT * FROM products ORDER BY id;",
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
            "160",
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
      "heading": "サブクエリで求めた値に書き換える",
      "body": "SETの右辺には、値を1つだけ返すサブクエリを括弧で囲んで書けます。ここでは付箋の価格を、全商品の最低価格にそろえます。サブクエリは更新前の表から消しゴムの80を返すので、付箋は100から80に変わります。サブクエリが2行以上を返すとエラーになり、1行も返さないとNULLが入ります。1行に決まる集計や主キーの条件で書くと安全です。",
      "code": "UPDATE products\nSET price = (\n  SELECT MIN(price)\n  FROM products\n)\nWHERE id = 5;\n\nSELECT * FROM products ORDER BY id;",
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
            "80",
            "0"
          ]
        ]
      }
    },
    {
      "heading": "サブクエリで書き換える行を選ぶ（WHERE … IN）",
      "body": "別の表に載っている行だけを書き換えるときは、WHEREのINにサブクエリを書きます。arrivalsにある商品番号は1、3、5なので、ノート、消しゴム、付箋の3行だけが10円下がり、ペンと定規は変わりません。ここではarrivalsを行を選ぶためだけに使っています。同じ絞り込みはEXISTSでも書けます。",
      "code": "UPDATE products\nSET price = price - 10\nWHERE id IN (\n  SELECT product_id\n  FROM arrivals\n);\n\nSELECT * FROM products ORDER BY id;",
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
            "190",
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
            "70",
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
            "90",
            "0"
          ]
        ]
      }
    },
    {
      "heading": "別の表の値で書き換える（UPDATE … FROM）",
      "body": "別の表の値をSETで使うときは、FROMにその表を書き、WHEREで行の対応を指定します。ここでは入荷の数量を在庫に足します。ノートは60、消しゴムは40、付箋は25になり、arrivalsに無いペンと定規は変わりません。FROMはPostgreSQLの拡張です。UPDATEの直後にJOINを書く形は、PostgreSQLでは構文エラーになります。1つの商品に相手の行が2行以上あるときの注意や、集計してから更新する書き方は、UPDATE … FROMのガイドで説明しています。",
      "links": [{ "label": "相手の行が複数あるとき、集計してから更新するとき（UPDATE … FROM）", "href": "/sql/update-from/" }, { "label": "あれば更新、なければ追加を、1つの文で書く（MERGE）", "href": "/sql/merge/" }],
      "code": "UPDATE products\nSET stock = products.stock + arrivals.quantity\nFROM arrivals\nWHERE products.id = arrivals.product_id;\n\nSELECT * FROM products ORDER BY id;",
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
            "60"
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
            "40"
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
            "25"
          ]
        ]
      }
    },
    {
      "heading": "RETURNINGで更新した行を受け取る",
      "body": "RETURNINGを付けると、更新後の値を受け取れます。在庫のある3行（ノート、ペン、定規）の価格を10円上げ、更新された行のidと新しい価格を確認します。更新されなかった行は結果に出ません。",
      "links": [{ "label": "RETURNINGの使い方と、更新前の値を受け取る方法", "href": "/postgresql/returning/" }],
      "code": "UPDATE products\nSET price = price + 10\nWHERE stock > 0\nRETURNING id, price;",
      "resultTable": {
        "headers": [
          "id",
          "price"
        ],
        "rows": [
          [
            "1",
            "210"
          ],
          [
            "2",
            "130"
          ],
          [
            "4",
            "160"
          ]
        ]
      }
    },
    {
      "heading": "UPDATEの前に、同じWHEREのSELECTで対象を確かめる",
      "body": "UPDATEを実行すると表の内容が変わるので、先に同じWHEREをSELECTに付けて、対象の行を見ておくと安全です。下のSELECTは消しゴムと付箋の2行を返します。続けてUPDATE products SET stock = 20 WHERE stock = 0;を実行すると、更新件数も2件になり、psqlではUPDATE 2と表示されます。この数字は更新した行の数で、新しい値が元の値と同じだった行も含みます。SELECTで見た件数と違ったら、WHEREの条件を見直します。",
      "code": "SELECT id, name, stock\nFROM products\nWHERE stock = 0\nORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "name",
          "stock"
        ],
        "rows": [
          [
            "3",
            "消しゴム",
            "0"
          ],
          [
            "5",
            "付箋",
            "0"
          ]
        ]
      }
    },
    {
      "heading": "BEGINとROLLBACKで、試してから確定する",
      "links": [{ "label": "トランザクションの使い方（COMMIT、エラーの後の動き、SAVEPOINT）", "href": "/sql/transaction/" }],
      "body": "BEGINを実行してからUPDATEすると、確定する前に結果を確かめて、取り消すことができます。下のSQLは、WHEREを書き忘れて5行すべての在庫を0にした後、ROLLBACKで取り消しています。最後のSELECTでは、在庫が更新前の値に戻っています。ROLLBACKの前にSELECTを実行すれば、更新後の内容を確認できます。問題がなければ、ROLLBACKの代わりにCOMMITを実行して確定します。BEGINを付けずに実行したUPDATEは、成功した時点で確定するので、後からROLLBACKを実行しても戻りません。",
      "code": "BEGIN;\n\nUPDATE products\nSET stock = 0;\n\nROLLBACK;\n\nSELECT * FROM products ORDER BY id;",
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
    }
  ],
  "mistakes": [
    {
      "title": "WHEREを書き忘れると全行が更新される",
      "body": "UPDATE products SET stock = 0;のようにWHEREを省くと、表のすべての行が対象になります。この表では5行すべての在庫が0になります。更新前に同じWHEREをSELECTに付けて、対象の行を確認する習慣をつけましょう。",
      "code": "UPDATE products\nSET stock = 0;"
    },
    {
      "title": "列の型に合わない値を入れるとエラーになる",
      "body": "priceは整数の列なので、数字として読めない文字列は入りません。文全体がエラーになり、どの行も変わりません。価格が決まっていないことを表したいときは、「未定」という文字列ではなくNULLを使います。",
      "code": "UPDATE products\nSET price = '未定'\nWHERE id = 4;",
      "error": "invalid input syntax for type integer: \"未定\""
    }
  ],
  "notes": [
    {
      "title": "複数の列を括弧でまとめて代入できる",
      "body": "PostgreSQLでは、SET (price, stock) = (250, 40)のように、列と値を括弧でまとめて書けます。列の数と値の数は同じにします。",
      "code": "UPDATE products\nSET (price, stock) = (250, 40)\nWHERE id = 1;"
    }
  ],
  "faqs": [
    {
      "question": "何行が更新されたかを知るには？",
      "answer": "RETURNINGで更新した行を受け取れば、行数と値を確認できます。多くのクライアントは、UPDATE 3のように更新した件数も表示します。"
    },
    {
      "question": "WHEREに合う行がないとどうなりますか？",
      "answer": "エラーにはならず、0行が更新されます。どの行も変わりません。条件の書き間違いに気づくために、更新件数やRETURNINGを確認します。"
    },
    {
      "question": "SETの右辺で同じ行の別の列を使えますか？",
      "answer": "使えます。price = price + 10のように、その行の更新前の値を使って計算できます。"
    },
    {
      "question": "UPDATEとINSERTはどう使い分けますか？",
      "answer": "すでにある行の値を変えるのがUPDATE、新しい行を増やすのがINSERTです。行があれば更新し、なければ追加したい場合はINSERTのON CONFLICT DO UPDATEが使えます。"
    },
    {
      "question": "複数の行を、それぞれ別の値で一括更新するには？",
      "answer": "行数が少なければ、UPDATE products SET price = CASE id WHEN 1 THEN 210 WHEN 2 THEN 130 END WHERE id IN (1, 2);のようにCASEで書けます。行が多いときは、FROMにVALUESで値の一覧を置き、UPDATE products SET price = v.new_price FROM (VALUES (1, 210), (2, 130)) AS v(id, new_price) WHERE products.id = v.id;と書くと、値の組を並べるだけで済みます。"
    },
    {
      "question": "UPDATEにLIMITを付けて、更新する件数を絞れますか？",
      "answer": "PostgreSQLのUPDATEにLIMIT句はありません。更新する行の主キーをサブクエリで選び、UPDATE products SET stock = 20 WHERE id IN (SELECT id FROM products WHERE stock = 0 ORDER BY id LIMIT 1);のように書きます。この例では、在庫が0の2行のうち、idが小さい消しゴムだけが更新されます。"
    }
  ],
  "references": [
    {
      "label": "PostgreSQL公式：データの更新",
      "url": "https://www.postgresql.org/docs/current/dml-update.html",
      "description": "UPDATEの基本、複数列、条件"
    },
    {
      "label": "PostgreSQL公式：UPDATE",
      "url": "https://www.postgresql.org/docs/current/sql-update.html",
      "description": "SET、WHERE、サブクエリ、FROM、RETURNING、更新件数、LIMIT句が無いこと"
    },
    {
      "label": "PostgreSQL公式：変更した行からのデータ返却",
      "url": "https://www.postgresql.org/docs/current/dml-returning.html",
      "description": "RETURNING句の使い方"
    },
    {
      "label": "PostgreSQL公式：条件式（CASE）",
      "url": "https://www.postgresql.org/docs/current/functions-conditional.html",
      "description": "ELSEを省いたときにNULLになること"
    },
    {
      "label": "PostgreSQL公式：比較関数と演算子",
      "url": "https://www.postgresql.org/docs/current/functions-comparison.html",
      "description": "IS NULLと、= NULLを使わない理由"
    },
    {
      "label": "PostgreSQL公式：トランザクション",
      "url": "https://www.postgresql.org/docs/current/tutorial-transactions.html",
      "description": "BEGIN、COMMIT、ROLLBACK"
    }
  ],
  "related": [
    "insert",
    "delete",
    "where",
    "case",
    "update-from",
    "subquery",
    "exists",
    "merge",
    "transaction"
  ],
  "seeAlso": [{ "label": "RETURNING（PostgreSQL）", "href": "/postgresql/returning/" }],
  "practiceCategory": "update"
};
