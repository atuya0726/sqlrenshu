import { lateralSetup } from '../../data/postgresqlFeatures';
import { buildExerciseEntries } from '../exerciseEntries';

export const entries = buildExerciseEntries({
  category: 'lateral',
  tags: ['LATERAL', 'JOIN'],
  setup: lateralSetup,
  exercises: [
    {
      slug: 'latest-two-orders-per-customer',
      title: '顧客ごとの最新2件を取る',
      description: '注文がある顧客ごとに、注文日が新しい順に最大2件を選び、名前・注文日・金額の順に表示してください。行順は問いません。',
      sql: `SELECT c.name, o.ordered_on, o.amount
FROM customers c
CROSS JOIN LATERAL (
  SELECT ordered_on, amount
  FROM orders
  WHERE customer_id = c.id
  ORDER BY ordered_on DESC, id DESC
  LIMIT 2
) o;`,
      columns: ['name', 'ordered_on', 'amount'],
      rows: [['青木', '2025-03-15', 2000], ['青木', '2025-02-10', 5000], ['佐藤', '2025-03-01', 2500], ['佐藤', '2025-01-20', 4000]],
      hint: 'LATERALの内側で顧客を絞り、注文日の降順でLIMIT 2を指定します。',
      explanation: 'LIMITが顧客ごとの検索に適用されます。青木さんの最も古い1件と、注文がない鈴木さんは結果に含まれません。',
    },
    {
      slug: 'keep-customers-without-orders',
      title: '未注文の顧客も残して最新1件を取る',
      description: '全顧客の名前・最新注文日・その金額を表示してください。注文がない顧客は注文日と金額をNULLにします。行順は問いません。',
      sql: `SELECT c.name, o.ordered_on, o.amount
FROM customers c
LEFT JOIN LATERAL (
  SELECT ordered_on, amount
  FROM orders
  WHERE customer_id = c.id
  ORDER BY ordered_on DESC, id DESC
  LIMIT 1
) o ON true;`,
      columns: ['name', 'ordered_on', 'amount'],
      rows: [['青木', '2025-03-15', 2000], ['佐藤', '2025-03-01', 2500], ['鈴木', null, null]],
      hint: 'LEFT JOIN LATERALを使い、顧客の条件は内側に書きます。',
      explanation: '内側に結果がなくても、LEFT JOINは左側の顧客を残します。鈴木さんの注文列はNULLになります。',
    },
    {
      slug: 'latest-order-above-threshold',
      title: '対象の注文に絞ってから最新1件を取る',
      description: '全顧客について、金額が3000円以上の注文のうち最新1件を選び、名前・注文日・金額を表示してください。対象の注文がない顧客も残し、注文日と金額をNULLにします。行順は問いません。',
      sql: `SELECT c.name, o.ordered_on, o.amount
FROM customers c
LEFT JOIN LATERAL (
  SELECT ordered_on, amount
  FROM orders
  WHERE customer_id = c.id AND amount >= 3000
  ORDER BY ordered_on DESC, id DESC
  LIMIT 1
) o ON true;`,
      columns: ['name', 'ordered_on', 'amount'],
      rows: [['青木', '2025-02-10', 5000], ['佐藤', '2025-01-20', 4000], ['鈴木', null, null]],
      hint: '金額の条件はLIMITより前に評価されるよう、内側のWHEREに書きます。',
      explanation: '全注文から最新1件を取った後で金額を絞ると、青木さんと佐藤さんの対象注文を見逃します。',
    },
    {
      slug: 'highest-order-with-tie-break',
      title: '同額なら新しい注文を選ぶ',
      description: '顧客ごとの最高額の注文を1件選び、名前・注文日・金額を表示してください。同額なら注文日が新しい方を選びます。未注文の顧客は除外し、行順は問いません。',
      setup: `${lateralSetup}\nINSERT INTO orders VALUES (6, 1, '2025-04-01', 5000);`,
      sql: `SELECT c.name, o.ordered_on, o.amount
FROM customers c
CROSS JOIN LATERAL (
  SELECT ordered_on, amount
  FROM orders
  WHERE customer_id = c.id
  ORDER BY amount DESC, ordered_on DESC
  LIMIT 1
) o;`,
      columns: ['name', 'ordered_on', 'amount'],
      rows: [['青木', '2025-04-01', 5000], ['佐藤', '2025-01-20', 4000]],
      hint: '金額を第1キー、注文日を第2キーにして、どちらも降順にします。',
      explanation: '青木さんの最高額は2件あります。注文日を第2キーにすると新しい4月1日の注文を選べます。',
    },
    {
      slug: 'latest-two-in-period-with-missing',
      title: '章末問題・期間内の最新2件を全顧客で比較する',
      description: '2025年2月1日以降の最新2件までを顧客ごとに選び、名前・注文日・金額を表示してください。対象なしの顧客も残します。顧客IDの昇順、同じ顧客では注文日の降順に並べます。',
      setup: `${lateralSetup}\nINSERT INTO orders VALUES (6, 2, '2025-02-01', 3200);`,
      review: 'chapter review',
      requirements: ['2025年2月1日を含める', '各顧客につき最大2件', '対象注文がない顧客を残す'],
      sql: `SELECT c.name, o.ordered_on, o.amount
FROM customers c
LEFT JOIN LATERAL (
  SELECT ordered_on, amount
  FROM orders
  WHERE customer_id = c.id AND ordered_on >= DATE '2025-02-01'
  ORDER BY ordered_on DESC, id DESC
  LIMIT 2
) o ON true
ORDER BY c.id, o.ordered_on DESC;`,
      columns: ['name', 'ordered_on', 'amount'],
      rows: [['青木', '2025-03-15', 2000], ['青木', '2025-02-10', 5000], ['佐藤', '2025-03-01', 2500], ['佐藤', '2025-02-01', 3200], ['鈴木', null, null]],
      ordered: true,
      hint: '期間条件とLIMITは内側、結果全体の並べ替えは外側に書きます。',
      explanation: '内側は対象注文の選択、外側は表示順を担当します。外側のWHEREで期間を絞ると対象なしの顧客まで消えます。',
    },
    {
      slug: 'sum-latest-two-orders',
      title: 'まとめ問題・直近2件の注文額を顧客別に集計する',
      description: '顧客ごとに最新2件までの注文額を合計し、名前と合計額 total を表示してください。未注文の顧客は合計0、結果は合計の降順、同額なら顧客IDの昇順にします。',
      review: 'cumulative review',
      requirements: ['顧客ごとに最新2件までを選ぶ', '選んだ注文の金額だけを合計する', '未注文の合計は0'],
      sql: `SELECT c.name, COALESCE(SUM(o.amount), 0) AS total
FROM customers c
LEFT JOIN LATERAL (
  SELECT amount
  FROM orders
  WHERE customer_id = c.id
  ORDER BY ordered_on DESC, id DESC
  LIMIT 2
) o ON true
GROUP BY c.id, c.name
ORDER BY total DESC, c.id;`,
      columns: ['name', 'total'],
      rows: [['青木', 7000], ['佐藤', 6500], ['鈴木', 0]],
      ordered: true,
      hint: '先にLATERALで対象行を選んでから顧客別にSUMし、NULLをCOALESCEで0にします。',
      explanation: '青木さんの古い3000円は集計に入りません。LEFT JOINで残る鈴木さんは、SUMの結果がNULLなので0に補います。',
    },
  ],
});
