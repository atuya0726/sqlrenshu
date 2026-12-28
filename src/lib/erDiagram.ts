import type { ErDiagram, ErEnd } from '@/data/sqlTopics';

/** ER図の線の端に付ける記号（IE記法）の読み方と、箱に近い側から見た形。 */
export const erEndLabels: Record<ErEnd, { name: string; count: string; shape: string }> = {
  one: { name: '1（必ず1つ）', count: '必ず1つ', shape: '縦線が2本' },
  'zero-or-one': { name: '0か1', count: '0か1', shape: '縦線と丸' },
  'one-or-many': { name: '1以上', count: '1以上', shape: '鳥の足と縦線' },
  'zero-or-many': { name: '0以上', count: '0以上', shape: '鳥の足と丸' },
};

/** 図を見られない人のための文章。線の両端の数を、文で伝える。 */
export function erRelationText({ entities, relations }: ErDiagram): string {
  const relationText = relations.map(([from, to], index) => {
    const [left, right] = [entities[index].name, entities[index + 1].name];
    return `${left} 1件に対して ${right} は${erEndLabels[to].count}、${right} 1件に対して ${left} は${erEndLabels[from].count}。`;
  });
  const columnText = entities.map(({ name, columns }) => `${name} の列は ${columns.map(([column, key]) => (key ? `${column}（${key}）` : column)).join('、')}。`);
  return ['ER図。', ...relationText, ...columnText].join('');
}
