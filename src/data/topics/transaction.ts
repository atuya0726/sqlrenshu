import type { SqlTopic } from '../sqlTopics';

// transfers は「自動で付く番号」のTipsでだけ使う。
export const fixture = {
  setup: `CREATE TABLE accounts (id integer PRIMARY KEY, name text NOT NULL, balance integer NOT NULL CHECK (balance >= 0));
INSERT INTO accounts VALUES (1, '青木', 10000), (2, '北野', 5000), (3, '中央', 0);
CREATE TABLE transfers (id integer GENERATED ALWAYS AS IDENTITY, memo text NOT NULL);`,
  sources: ['SELECT * FROM accounts ORDER BY id'],
};

export const topic: SqlTopic = {
  slug: 'transaction',
  label: 'トランザクション',
  title: 'SQLのトランザクションとは？BEGIN・COMMIT・ROLLBACKの使い方',
  description: 'SQLのトランザクションを、口座の送金の例と実行結果で解説。BEGIN・COMMIT・ROLLBACKの書き方、途中でエラーになったときの動き、SAVEPOINT、自動コミット、ACIDの意味を、PostgreSQLで実際に試しながら学べます。',
  lead: 'トランザクションは、複数のSQLを「全部成功するか、全部なかったことにするか」のひとまとまりにする仕組みです。BEGINで始め、COMMITで確定し、ROLLBACKで取り消します。口座の送金を例に、確定と取り消しで表がどう変わるかを確かめます。',
  sampleIntro: 'accountsは口座の表で、1行が1人分の口座です。balanceは残高（円）です。balanceには「0以上」という制約（CHECK）が付いていて、残高が負の数になる変更はエラーになります。どの例も、この3人の残高から始めます。',
  sampleTables: [
    {
      caption: 'accounts：口座3件',
      headers: ['id（口座ID）', 'name（名前）', 'balance（残高）'],
      rows: [['1', '青木', '10000'], ['2', '北野', '5000'], ['3', '中央', '0']],
    },
  ],
  syntaxGuide: {
    heading: 'トランザクションの基本構文',
    form: 'BEGIN;\n-- 更新するSQLを1つ以上書く\nCOMMIT;    -- 確定する（取り消すときは ROLLBACK;）',
    body: 'BEGINからCOMMITまでに書いたSQLが、1つのトランザクションになります。標準SQLの書き方はSTART TRANSACTIONで、PostgreSQLではBEGINと同じ意味です。青木さんから北野さんへ3000円を送るSQLは、次のとおりです。',
  },
  syntax: 'BEGIN;\n\nUPDATE accounts SET balance = balance - 3000 WHERE id = 1;\nUPDATE accounts SET balance = balance + 3000 WHERE id = 2;\n\nCOMMIT;',
  sections: [
    {
      id: 'commit',
      heading: 'BEGINとCOMMITで、2つの更新をまとめて確定する',
      body: '青木さんから北野さんへ3000円を送ります。送る側の残高を減らすUPDATEと、受け取る側を増やすUPDATEの2つが必要です。片方だけ成功すると、お金が消えたり増えたりします。BEGINとCOMMITで囲むと、2つの更新がまとめて確定します。青木さんは7000円、北野さんは8000円になり、3人の合計は15000円のままです。',
      code: 'BEGIN;\n\nUPDATE accounts SET balance = balance - 3000 WHERE id = 1;\nUPDATE accounts SET balance = balance + 3000 WHERE id = 2;\n\nCOMMIT;\n\nSELECT *\nFROM accounts\nORDER BY id;',
      resultTable: { headers: ['id', 'name', 'balance'], rows: [['1', '青木', '7000'], ['2', '北野', '8000'], ['3', '中央', '0']] },
      links: [{ label: 'UPDATEの使い方', href: '/sql/update/' }],
    },
    {
      id: 'rollback',
      heading: 'ROLLBACKで、BEGINの後の変更を取り消す',
      body: 'COMMITの代わりにROLLBACKを実行すると、BEGINの後の変更がすべて取り消されます。2つのUPDATEは実行されましたが、残高は元の10000円と5000円に戻りました。送り先を間違えたことに気づいたときなど、確定する前なら何度でもやり直せます。COMMITした後は、ROLLBACKでは戻せません。',
      code: 'BEGIN;\n\nUPDATE accounts SET balance = balance - 3000 WHERE id = 1;\nUPDATE accounts SET balance = balance + 3000 WHERE id = 2;\n\nROLLBACK;\n\nSELECT *\nFROM accounts\nORDER BY id;',
      resultTable: { headers: ['id', 'name', 'balance'], rows: [['1', '青木', '10000'], ['2', '北野', '5000'], ['3', '中央', '0']] },
    },
    {
      id: 'check-before-commit',
      heading: '更新した結果を見てから、確定するか取り消すかを決める',
      body: 'トランザクションの中のSELECTには、まだ確定していない自分の変更も見えます。下の例は、WHEREを書き忘れたUPDATEです。1つ目のSELECTでは3人とも残高が0円になっていて、間違いに気づけます。そこでROLLBACKすると、2つ目のSELECTでは元の残高に戻ります。下の実行結果は、2つ目のSELECTのものです。大事な表を更新するときは、BEGIN、更新、SELECTで確認、COMMITの順に進めると安全です。',
      code: 'BEGIN;\n\nUPDATE accounts SET balance = 0;\n\nSELECT *\nFROM accounts\nORDER BY id;\n\nROLLBACK;\n\nSELECT *\nFROM accounts\nORDER BY id;',
      resultTable: { headers: ['id', 'name', 'balance'], rows: [['1', '青木', '10000'], ['2', '北野', '5000'], ['3', '中央', '0']] },
      links: [{ label: '更新する前に、対象の行をSELECTで確かめる', href: '/sql/update/' }],
    },
    {
      id: 'autocommit',
      heading: 'BEGINを書かないと、1文ごとに確定する（自動コミット）',
      body: 'BEGINを書かずに実行したSQLは、1文ずつが別のトランザクションになり、成功した時点で確定します。中央さんへ20000円を送るつもりで、先に中央さんの残高を増やしました。この更新はもう確定しています。次に、別の実行として青木さんの残高を減らすと、10000円しかないので制約に反してエラーになります。中央さんの20000円だけが残り、3人の合計は15000円から35000円に増えてしまいます。',
      code: 'UPDATE accounts SET balance = balance + 20000 WHERE id = 3;\n\nSELECT *\nFROM accounts\nORDER BY id;',
      failing: {
        code: 'UPDATE accounts SET balance = balance - 20000 WHERE id = 1;',
        error: 'new row for relation "accounts" violates check constraint "accounts_balance_check"',
      },
      resultTable: { headers: ['id', 'name', 'balance'], rows: [['1', '青木', '10000'], ['2', '北野', '5000'], ['3', '中央', '20000']] },
    },
    {
      id: 'error',
      heading: '途中でエラーが起きると、まとめて取り消される',
      body: 'BEGINで囲んでおけば、片方だけが残ることはありません。下の例では、青木さんから中央さんへの3000円は成功し、確定します。続けて20000円を送るトランザクションを実行すると、青木さんの残高が足りず、2つ目のUPDATEがエラーになります。エラーの後は、ROLLBACKするまで、SELECTも含めてどのSQLも実行できません。ROLLBACKすると、中央さんへの20000円も取り消され、下の結果と同じ残高に戻ります。エラーの後にCOMMITを実行しても、確定されずに取り消されます。',
      code: 'BEGIN;\n\nUPDATE accounts SET balance = balance + 3000 WHERE id = 3;\nUPDATE accounts SET balance = balance - 3000 WHERE id = 1;\n\nCOMMIT;\n\nSELECT *\nFROM accounts\nORDER BY id;',
      failing: {
        code: 'BEGIN;\n\nUPDATE accounts SET balance = balance + 20000 WHERE id = 3;\nUPDATE accounts SET balance = balance - 20000 WHERE id = 1;\n\nCOMMIT;',
        error: 'new row for relation "accounts" violates check constraint "accounts_balance_check"',
      },
      resultTable: { headers: ['id', 'name', 'balance'], rows: [['1', '青木', '7000'], ['2', '北野', '5000'], ['3', '中央', '3000']] },
      links: [{ label: 'CHECKなどの制約で、おかしな値を防ぐ', href: '/sql/create-table/' }],
    },
    {
      id: 'savepoint',
      heading: 'SAVEPOINTで、途中の地点まで戻す',
      body: 'ROLLBACKはBEGINまで全部を戻します。途中までの変更を残したいときは、SAVEPOINTで目印を付けておき、ROLLBACK TO 目印の名前で、そこまで戻します。下の例では、3000円を間違えて中央さんに入金した後、その入金だけを取り消し、北野さんに入れ直しています。青木さんから引いた3000円はそのまま残り、COMMITで確定します。',
      code: 'BEGIN;\n\nUPDATE accounts SET balance = balance - 3000 WHERE id = 1;\nSAVEPOINT before_deposit;\n\nUPDATE accounts SET balance = balance + 3000 WHERE id = 3;\nROLLBACK TO before_deposit;\n\nUPDATE accounts SET balance = balance + 3000 WHERE id = 2;\n\nCOMMIT;\n\nSELECT *\nFROM accounts\nORDER BY id;',
      resultTable: { headers: ['id', 'name', 'balance'], rows: [['1', '青木', '7000'], ['2', '北野', '8000'], ['3', '中央', '0']] },
    },
    {
      id: 'ddl',
      heading: 'DELETEやDROP TABLEも、確定する前なら取り消せる',
      body: '取り消せるのはUPDATEだけではありません。INSERTやDELETEはもちろん、PostgreSQLでは、表を消すDROP TABLEもトランザクションの中なら元に戻せます。下の例では表ごと削除していますが、ROLLBACKの後も3人の行がそろっています。表の定義の変更を取り消せるかどうかは、データベースによって違います。',
      code: 'BEGIN;\n\nDROP TABLE accounts;\n\nROLLBACK;\n\nSELECT *\nFROM accounts\nORDER BY id;',
      resultTable: { headers: ['id', 'name', 'balance'], rows: [['1', '青木', '10000'], ['2', '北野', '5000'], ['3', '中央', '0']] },
      links: [{ label: 'DELETEの使い方', href: '/sql/delete/' }],
    },
    {
      id: 'acid',
      heading: 'トランザクションの4つの性質（ACID）',
      body: 'トランザクションが守る性質は、英語の頭文字を取ってACIDと呼ばれます。送金の例に当てはめると、次の表のようになります。下のSQLは、送金の前後で残高の合計が変わらないことを確かめています。送る側と受け取る側の両方が確定したので、合計は15000円のままです。',
      table: {
        headers: ['性質', '意味', '送金の例'],
        rows: [
          ['原子性（Atomicity）', '全部成功するか、全部なかったことになる', '引き落としだけが残ることはない'],
          ['一貫性（Consistency）', '決めた制約を守った状態から、守った状態へ移る', '残高が負の数になる送金は確定できない'],
          ['独立性（Isolation）', '同時に動くほかの処理の、途中の状態に影響されない', 'ほかの人には、確定するまで元の残高が見える'],
          ['永続性（Durability）', '確定した変更は、障害が起きても失われない', '送金の完了後に停止しても、結果は残る'],
        ],
      },
      code: 'BEGIN;\n\nUPDATE accounts SET balance = balance - 3000 WHERE id = 1;\nUPDATE accounts SET balance = balance + 3000 WHERE id = 2;\n\nCOMMIT;\n\nSELECT SUM(balance) AS total\nFROM accounts;',
      resultTable: { headers: ['total'], rows: [['15000']] },
    },
  ],
  mistakes: [
    {
      title: 'BEGINを書かずに更新し、後からROLLBACKで戻そうとする',
      body: 'BEGINの外で実行した更新は、成功した時点で確定しています。後からROLLBACKだけを実行しても、警告が出るだけで元には戻りません。なお、このサイトの実行環境のように、複数のSQLをまとめて一度に送る画面では、BEGINがなくても、まとめて送った分が1つのトランザクションとして扱われます。自動コミットの動きは、SQLを1つずつ実行して確かめてください。',
    },
  ],
  notes: [
    {
      title: '自動で付く番号は、ROLLBACKしても元に戻らない',
      body: 'GENERATED ALWAYS AS IDENTITYやSERIALで自動の番号を付けている列では、INSERTを取り消しても、使った番号は戻りません。下の例のtransfersは、idに番号が自動で付く、空の送金記録の表です。取り消した1件目が1番を使ったので、次の行は2番になります。番号が飛んでいても、データが消えたとは限りません。',
      code: "BEGIN;\nINSERT INTO transfers (memo) VALUES ('取り消す送金');\nROLLBACK;\n\nINSERT INTO transfers (memo) VALUES ('確定する送金');\n\nSELECT *\nFROM transfers;",
      links: [{ label: '番号を自動で付ける列の作り方', href: '/sql/insert/#auto-number' }],
    },
  ],
  faqs: [
    {
      question: 'COMMITとROLLBACKの違いは何ですか？',
      answer: 'COMMITはBEGINの後の変更を確定し、ROLLBACKはBEGINの前の状態に戻します。どちらを実行しても、そのトランザクションは終わります。',
    },
    {
      question: 'COMMITした後に、元に戻せますか？',
      answer: 'ROLLBACKでは戻せません。元の値が分かっていれば、もう一度UPDATEやINSERTで直します。分からない場合は、バックアップから戻すことになります。',
    },
    {
      question: 'BEGINとSTART TRANSACTIONは、どちらを使えばよいですか？',
      answer: 'PostgreSQLでは同じ働きです。標準SQLの書き方はSTART TRANSACTIONで、BEGINはPostgreSQLが用意した短い書き方です。',
    },
    {
      question: '確定していない変更は、ほかの人にも見えますか？',
      answer: 'PostgreSQLでは見えません。初期設定の分離レベル（Read Committed）では、ほかの接続のSELECTが読むのは、確定したデータだけです。自分のトランザクションの中では、自分の変更が見えます。',
    },
    {
      question: 'SELECTだけのときも、トランザクションは必要ですか？',
      answer: '1つのSELECTを実行するだけなら、BEGINは要りません。1文だけで1つのトランザクションとして扱われます。',
    },
    {
      question: 'BEGINしたまま、COMMITを忘れるとどうなりますか？',
      answer: '変更は確定せず、ほかの人からは見えないままです。更新した行のロックも残るので、同じ行を更新しようとしたほかの処理が待たされます。確認が終わったら、COMMITかROLLBACKですぐに終わらせてください。',
    },
  ],
  references: [
    { label: 'PostgreSQL公式：トランザクション', url: 'https://www.postgresql.org/docs/current/tutorial-transactions.html', description: '送金の例による考え方、SAVEPOINT、エラーの後の状態' },
    { label: 'PostgreSQL公式：BEGIN', url: 'https://www.postgresql.org/docs/current/sql-begin.html', description: 'BEGINと自動コミット、START TRANSACTIONとの関係' },
    { label: 'PostgreSQL公式：1回の問い合わせに複数の文を書いたとき', url: 'https://www.postgresql.org/docs/current/protocol-flow.html#PROTOCOL-FLOW-MULTI-STATEMENT', description: 'まとめて送った文が、1つのトランザクションとして扱われること' },
    { label: 'PostgreSQL公式：SAVEPOINT', url: 'https://www.postgresql.org/docs/current/sql-savepoint.html', description: 'SAVEPOINTとROLLBACK TO' },
    { label: 'PostgreSQL公式：トランザクションの分離', url: 'https://www.postgresql.org/docs/current/transaction-iso.html', description: 'Read Committedで見えるデータと、自動の番号が戻らないこと' },
  ],
  related: ['update', 'delete', 'insert', 'create-table', 'merge', 'explain'],
};
