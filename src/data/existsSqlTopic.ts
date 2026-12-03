import type { SqlTopic } from './sqlTopics';

export const existsTopic: SqlTopic = {
  "slug": "exists",
  "label": "EXISTS・NOT EXISTS",
  "title": "SQLのEXISTSとNOT EXISTSとは？相関条件・注文の有無・NOT INとの違い",
  "description": "SQLのEXISTS・NOT EXISTSをPostgreSQLの元の表・SQL・結果表で解説。相関条件、支払済み注文の存在、未注文顧客、JOINの重複とNOT INのNULLの違いを演習で学べます。",
  "lead": "EXISTSは、サブクエリの結果が1行でもあるかを調べる式です。NOT EXISTSは、対応する行がないかを調べます。顧客と注文を使い、注文がある顧客、支払済みの注文がある顧客、未注文の顧客を選び分けましょう。",
  "sampleIntro": "customersは1行が顧客1件、ordersは1行が注文1件です。customer_idが顧客のidに対応し、amountは金額（円）、statusはpaid（支払済み）またはcancelled（取消）です。青木商店は支払済み2件、北野物産は取消1件、中央商事は未注文、大和食品は支払済みと取消が各1件です。注文106は顧客未入力です。ORDER BYなしの結果の行順は一例で、保証されません。",
  "sampleTables": [
    {
      "caption": "customers：顧客4件",
      "headers": [
        "id",
        "name"
      ],
      "rows": [
        [
          "1",
          "青木商店"
        ],
        [
          "2",
          "北野物産"
        ],
        [
          "3",
          "中央商事"
        ],
        [
          "4",
          "大和食品"
        ]
      ]
    },
    {
      "caption": "orders：注文6件",
      "headers": [
        "id",
        "customer_id",
        "amount",
        "status"
      ],
      "rows": [
        [
          "101",
          "1",
          "12000",
          "paid"
        ],
        [
          "102",
          "1",
          "20000",
          "paid"
        ],
        [
          "103",
          "2",
          "8000",
          "cancelled"
        ],
        [
          "104",
          "4",
          "30000",
          "paid"
        ],
        [
          "105",
          "4",
          "9000",
          "cancelled"
        ],
        [
          "106",
          "NULL",
          "5000",
          "paid"
        ]
      ]
    }
  ],
  "syntax": "SELECT EXISTS (\n  SELECT 1\n  FROM orders\n);",
  "sections": [
    {
      "heading": "EXISTSは1行でもあればtrueを返す",
      "body": "EXISTSは、カッコ内のSELECTが1行以上返すとtrue、0行ならfalseを返す式です。まず顧客別の条件を付けず、ordersに注文があるかを1列で確認します。この表には6件あるのでtrueです。SELECT 1の1は件数ではなく、存在確認に使う値です。2件でも6件でも、EXISTSの結果はtrueのままです。",
      "code": "SELECT EXISTS (\n  SELECT 1\n  FROM orders\n);",
      "resultTable": {
        "headers": [
          "exists"
        ],
        "rows": [
          [
            "true"
          ]
        ]
      }
    },
    {
      "heading": "相関条件で「その顧客の注文」を調べる",
      "body": "顧客ごとの注文の有無は、orders.customer_id = customers.idで外側の顧客に対応させます。青木商店は2件、北野物産は1件、大和食品は2件の注文があるので残ります。中央商事は0件なので入りません。条件が成立した顧客の元の行を残すため、青木商店に2件あっても顧客は1行です。相関条件を外すと全顧客について同じ注文表の存在を調べることになり、未注文の中央商事も残ってしまいます。",
      "code": "SELECT *\nFROM customers\nWHERE EXISTS (\n  SELECT 1\n  FROM orders\n  WHERE orders.customer_id = customers.id\n);",
      "resultTable": {
        "headers": [
          "id",
          "name"
        ],
        "rows": [
          [
            "1",
            "青木商店"
          ],
          [
            "2",
            "北野物産"
          ],
          [
            "4",
            "大和食品"
          ]
        ]
      }
    },
    {
      "heading": "条件付きEXISTSで支払済みの注文がある顧客を選ぶ",
      "body": "相関条件にorders.status = 'paid'をANDで加えると、その顧客の支払済み注文だけを存在確認できます。青木商店と大和食品が残ります。北野物産には取消注文しかないので対象外です。大和食品には取消注文もありますが、支払済みが1件あるのでこの条件を満たします。EXISTSはすべての注文が支払済みかを調べる条件ではありません。顧客IDがNULLの支払済み注文は、どの顧客にも対応しません。",
      "code": "SELECT *\nFROM customers\nWHERE EXISTS (\n  SELECT 1\n  FROM orders\n  WHERE orders.customer_id = customers.id\n    AND orders.status = 'paid'\n);",
      "resultTable": {
        "headers": [
          "id",
          "name"
        ],
        "rows": [
          [
            "1",
            "青木商店"
          ],
          [
            "4",
            "大和食品"
          ]
        ]
      }
    },
    {
      "heading": "NOT EXISTSで対応する注文がない顧客を選ぶ",
      "body": "NOT EXISTSは、内側のSELECTが0行の場合にtrueになります。同じ相関条件で調べると、注文が1件もない中央商事だけが残ります。取消しかない北野物産も、注文自体は存在するので入りません。注文のcustomer_idにNULLがあっても、それは中央商事のIDと一致する行にはならず、中央商事の未注文判定を妨げません。",
      "code": "SELECT *\nFROM customers\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM orders\n  WHERE orders.customer_id = customers.id\n);",
      "resultTable": {
        "headers": [
          "id",
          "name"
        ],
        "rows": [
          [
            "3",
            "中央商事"
          ]
        ]
      }
    },
    {
      "heading": "NOT EXISTS・NOT IN・LEFT JOIN ... IS NULLの違い",
      "body": "未注文の中央商事は、NOT EXISTSとLEFT JOINで注文の主キーo.idがNULLになる行を残す方法で求められます。NOT INでも候補からNULLを除けば同じ顧客が残ります。このデータのようにcustomer_idにNULLがあると、除かないNOT INは中央商事に対して不明になり、WHEREを通る行は0件です。",
      "code": "SELECT\n  ARRAY(SELECT c.name FROM customers c\n        WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)) AS not_exists,\n  ARRAY(SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id\n        WHERE o.id IS NULL) AS left_join,\n  ARRAY(SELECT c.name FROM customers c\n        WHERE c.id NOT IN (SELECT customer_id FROM orders WHERE customer_id IS NOT NULL)) AS not_in_fixed,\n  ARRAY(SELECT c.name FROM customers c\n        WHERE c.id NOT IN (SELECT customer_id FROM orders)) AS not_in_with_null;",
      "resultTable": {
        "headers": [
          "not_exists",
          "left_join",
          "not_in_fixed",
          "not_in_with_null"
        ],
        "rows": [
          [
            "{中央商事}",
            "{中央商事}",
            "{中央商事}",
            "{}"
          ]
        ]
      }
    },
    {
      "heading": "EXISTSとINの使い分け",
      "body": "注文した顧客IDの一覧に含まれるかを確かめるINと、顧客に対応する注文があるかを確かめるEXISTSは、このWHEREでは同じ3件を返します。値の一覧に含まれるかならIN、内側で外側の列を複数参照したり、等号以外の対応条件を書いたりするならEXISTSが便利です。",
      "code": "SELECT\n  ARRAY(SELECT c.id FROM customers c\n        WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)\n        ORDER BY c.id) AS with_exists,\n  ARRAY(SELECT c.id FROM customers c\n        WHERE c.id IN (SELECT customer_id FROM orders)\n        ORDER BY c.id) AS with_in;",
      "resultTable": {
        "headers": [
          "with_exists",
          "with_in"
        ],
        "rows": [
          [
            "{1,2,4}",
            "{1,2,4}"
          ]
        ]
      }
    },
    {
      "heading": "NOT EXISTS・LEFT JOIN・NOT INの実行計画を比べる",
      "body": "EXPLAINで3つの書き方を1回に表示します。Appendの下にNOT EXISTS、LEFT JOIN、NULLを候補から除いたNOT INの順に計画が並びます。この例では最初の2つはNested Loop Anti Joinになり、NOT INは注文の顧客IDをハッシュにして照合する別の計画です。表の件数や統計が変わると、選ばれる計画も変わります。",
      "code": "ANALYZE customers;\nANALYZE orders;\n\nEXPLAIN (COSTS OFF)\nSELECT c.id\nFROM customers c\nWHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)\nUNION ALL\nSELECT c.id\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.customer_id IS NULL\nUNION ALL\nSELECT c.id\nFROM customers c\nWHERE c.id NOT IN (\n  SELECT o.customer_id FROM orders o WHERE o.customer_id IS NOT NULL\n);",
      "resultTable": {
        "headers": [
          "QUERY PLAN"
        ],
        "rows": [
          [
            "Append"
          ],
          [
            "  ->  Nested Loop Anti Join"
          ],
          [
            "        Join Filter: (o.customer_id = c.id)"
          ],
          [
            "        ->  Index Only Scan using customers_pkey on customers c"
          ],
          [
            "        ->  Materialize"
          ],
          [
            "              ->  Seq Scan on orders o"
          ],
          [
            "  ->  Nested Loop Anti Join"
          ],
          [
            "        Join Filter: (o_1.customer_id = c_1.id)"
          ],
          [
            "        ->  Index Only Scan using customers_pkey on customers c_1"
          ],
          [
            "        ->  Materialize"
          ],
          [
            "              ->  Seq Scan on orders o_1"
          ],
          [
            "  ->  Index Only Scan using customers_pkey on customers c_2"
          ],
          [
            "        Filter: (NOT (ANY (id = (hashed SubPlan 1).col1)))"
          ],
          [
            "        SubPlan 1"
          ],
          [
            "          ->  Seq Scan on orders o_2"
          ],
          [
            "                Filter: (customer_id IS NOT NULL)"
          ]
        ]
      }
    },
    {
      "heading": "SELECT句とCASEの中でEXISTSを使う",
      "body": "WHEREで顧客を絞る代わりに、SELECTにEXISTSを書けば全顧客を残したまま注文の有無を列にできます。CASEで表示する文字を選べます。",
      "code": "WITH customer_orders AS (\n  SELECT c.id, c.name,\n         EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id) AS has_orders\n  FROM customers c\n)\nSELECT name, has_orders,\n       CASE WHEN has_orders THEN '注文あり' ELSE '注文なし' END AS order_status\nFROM customer_orders\nORDER BY id;",
      "resultTable": {
        "headers": [
          "name",
          "has_orders",
          "order_status"
        ],
        "rows": [
          [
            "青木商店",
            "true",
            "注文あり"
          ],
          [
            "北野物産",
            "true",
            "注文あり"
          ],
          [
            "中央商事",
            "false",
            "注文なし"
          ],
          [
            "大和食品",
            "true",
            "注文あり"
          ]
        ]
      }
    },
    {
      "heading": "UPDATE・DELETEのWHEREでEXISTSを使う",
      "body": "UPDATEでは、青木商店の注文だけをEXISTSで選んで金額を100円増やします。DELETEでは、対応する顧客が見つからない注文をNOT EXISTSで選びます。このデータでは顧客ID未入力の106だけです。各文にはRETURNINGを付けて対象を確認します。結果表は増額と削除のあとに残った注文です。",
      "code": "UPDATE orders o\nSET amount = amount + 100\nWHERE EXISTS (\n  SELECT 1 FROM customers c\n  WHERE c.id = o.customer_id AND c.name = '青木商店'\n)\nRETURNING id, amount;\n\nDELETE FROM orders o\nWHERE NOT EXISTS (SELECT 1 FROM customers c WHERE c.id = o.customer_id)\nRETURNING id;\n\nSELECT id, amount FROM orders ORDER BY id;",
      "resultTable": {
        "headers": [
          "id",
          "amount"
        ],
        "rows": [
          [
            "101",
            "12100"
          ],
          [
            "102",
            "20100"
          ],
          [
            "103",
            "8000"
          ],
          [
            "104",
            "30000"
          ],
          [
            "105",
            "9000"
          ]
        ]
      }
    },
    {
      "heading": "NOT EXISTSで「すべての注文が支払済み」を表す",
      "body": "支払済み以外の注文が1件もない顧客を選びます。statusのNULLも未払いとして扱います。青木商店に加え、反例自体がない未注文の中央商事も残ります。注文した顧客だけに限定するなら、注文の存在を調べるEXISTSもANDで加えます。",
      "code": "SELECT c.id, c.name\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.id\n    AND o.status IS DISTINCT FROM 'paid'\n)\nORDER BY c.id;",
      "resultTable": {
        "headers": [
          "id",
          "name"
        ],
        "rows": [
          [
            "1",
            "青木商店"
          ],
          [
            "3",
            "中央商事"
          ]
        ]
      }
    }
  ],
  "mistakes": [
    {
      "title": "1つの注文の条件と、別の注文の不在を混同しない",
      "body": "「支払済み注文がある、かつ取消注文がない」を選ぶには、支払済みのEXISTSと取消のNOT EXISTSを分けます。paid AND status <> 'cancelled'を同じ注文に指定しても、別の取消注文がある大和食品を除外できません。"
    }
  ],
  "notes": [
    {
      "title": "この例のSELECT 1はSELECT NULLでも存在確認できる",
      "body": "このページの単純な存在確認では、返す値ではなく行があるかを調べます。SELECT NULLにしても注文行があればEXISTSはtrueです。SELECT COUNT(*)は、GROUP BYのない集計だと注文0件でも件数0の行を返すため、存在確認の内側にそのまま置かないでください。",
      "code": "SELECT EXISTS (\n  SELECT NULL\n  FROM orders\n);"
    }
  ],
  "faqs": [
    {
      "question": "EXISTSとJOINはどう使い分けますか？",
      "answer": "注文の列も一緒に取得するならJOIN、注文の有無だけで顧客を選ぶならEXISTSが使えます。この表を単純にINNER JOINすると青木商店は注文2件分の2行になります。EXISTSは条件を満たす元の顧客行を1行のまま残します。"
    },
    {
      "question": "相関条件はどこに書きますか？",
      "answer": "この例では、内側のWHEREにorders.customer_id = customers.idを書きます。外側のcustomersの行に対応する注文を選ぶ条件です。省くと、顧客ごとの注文ではなく注文表全体の存在を調べます。"
    },
    {
      "question": "支払済み注文がない顧客と、注文がない顧客は同じですか？",
      "answer": "違います。NOT EXISTSの内側でpaidに絞ると、未注文の中央商事に加えて取消しかない北野物産も該当します。注文そのものがない顧客を探すなら、内側で支払状態を限定しません。"
    },
    {
      "question": "EXISTSはすべての注文を数えますか？",
      "answer": "件数を返す式ではありません。行があるかが分かれば判定でき、実際の処理方法はPostgreSQLが決めます。件数そのものを取得するにはCOUNTを使います。"
    },
    {
      "question": "EXISTSの中のSELECT 1とSELECT *で結果は変わりますか？",
      "answer": "通常の存在確認では同じです。出力値を使わないことを伝えるためにSELECT 1がよく使われます。INTERSECTなど、内側の結果を作るときに出力列が意味を持つ場合は別です。"
    },
    {
      "question": "EXISTSとINはどちらが速いですか？",
      "answer": "SQLの書き方だけでは決まりません。表の件数、値の分布、インデックスによって実行計画が変わります。比較するなら同じ条件で同じ結果を返すことを確認し、EXPLAINで計画を読みます。"
    }
  ],
  "references": [
    {
      "label": "PostgreSQL公式：EXISTS",
      "url": "https://www.postgresql.org/docs/current/functions-subquery.html#FUNCTIONS-SUBQUERY-EXISTS",
      "description": "EXISTSの真偽値、相関、出力列と行数"
    },
    {
      "label": "PostgreSQL公式：NOT IN",
      "url": "https://www.postgresql.org/docs/current/functions-subquery.html#FUNCTIONS-SUBQUERY-NOTIN",
      "description": "NULLが候補に含まれる場合のNOT IN"
    }
  ],
  "related": [
    "intersect-except",
    "subquery",
    "inner-join",
    "left-join",
    "where",
    "coalesce",
    "not-in",
    "update-from",
    "delete-using",
    "create-index"
  ],
  "practiceCategory": "exists"
};
