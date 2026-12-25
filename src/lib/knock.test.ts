import { describe, expect, it } from 'vitest';
import { difficultyOf } from './difficulty';
import { knockEntries, knockHref, knockSets, knockStepOf } from './knock';

/** 模範解答に出てくるSQLのキーワードと関数名。文字列、表と列の名前は除く。 */
function syntaxOf(sql: string): Set<string> {
  const code = sql.replace(/'[^']*'/g, "''");
  return new Set([
    ...(code.match(/\b[A-Z][A-Z_]+\b/g) ?? []),
    ...(code.match(/\b[a-z_]+(?=\()/g) ?? []),
    ...(code.match(/::|\|\|/g) ?? []),
  ]);
}

describe('SQL100本ノック', () => {
  it('has ten sets of ten questions and uses each question once', () => {
    expect(knockSets.map((set) => set.entries.length)).toEqual(Array(10).fill(10));
    expect(knockEntries.map((entry) => entry.number)).toEqual(Array.from({ length: 100 }, (_, index) => index + 1));
    expect(new Set(knockEntries.map((entry) => entry.question.id)).size).toBe(100);
  });

  it('gives every question its own short label', () => {
    expect(new Set(knockEntries.map((entry) => entry.label)).size).toBe(100);
    expect(knockEntries.filter(({ label }) => label.length > 32 || label.endsWith('。')).map(({ label }) => label)).toEqual([]);
  });

  it('starts with beginner questions and ends with advanced ones', () => {
    const levels = (set: number) => new Set(knockSets[set - 1].entries.map((entry) => difficultyOf(entry.question)));
    expect([...levels(1), ...levels(2)]).toEqual(['beginner', 'beginner']);
    expect([...levels(10)]).toEqual(['advanced']);
  });

  it('needs no syntax in the last set that the first nine sets did not use', () => {
    const used = new Set(knockSets.slice(0, 9).flatMap((set) => set.entries.flatMap((entry) => [...syntaxOf(entry.question.solutionSql)])));
    // 日付だけの値を書く DATE '...' は、第7組で使う TIMESTAMP '...' と同じ書き方。
    used.add('DATE');
    const unseen = knockSets[9].entries.map((entry) => [entry.question.id, [...syntaxOf(entry.question.solutionSql)].filter((word) => !used.has(word))]);
    expect(unseen.filter(([, words]) => words.length > 0)).toEqual([]);
  });

  it('links each question to the ones before and after it', () => {
    const steps = knockEntries.map((entry) => knockStepOf(entry.question.id)!);
    expect(steps.map((step) => step.number)).toEqual(knockEntries.map((entry) => entry.number));
    expect(steps.slice(0, -1).map((step) => step.next.href)).toEqual(knockEntries.slice(1).map((entry) => entry.href));
    expect(steps.slice(1).map((step) => step.previous?.href)).toEqual(knockEntries.slice(0, -1).map((entry) => entry.href));
    expect(steps[0].previous).toBeUndefined();
    expect(steps[99].next.href).toBe(knockHref);
    expect(steps[30]).toMatchObject({ number: 31, listHref: '/practice/100-knock/#set-4', previous: { label: '30本目：給与の合計が50万円以上の部署を、多い順に並べる' }, next: { label: '次へ（32 / 100）：月給を3つの段階に分ける' } });
    expect(knockStepOf('explain-01')).toBeUndefined();
  });
});
