import { knockSets as sets } from '../data/knockSets';
import { questions } from '../questions/catalog';
import type { Question } from './types';

/** SQL100本ノックの一覧ページ。 */
export const knockHref = '/practice/100-knock/';

export type KnockEntry = { number: number; label: string; question: Question; href: string };
export type KnockSetView = { number: number; id: string; title: string; aim: string; point: string; entries: KnockEntry[] };

const byId = new Map(questions.map((question) => [question.id, question]));
let count = 0;
export const knockSets: KnockSetView[] = sets.map(({ title, aim, point, questions: list }, index) => ({
  number: index + 1,
  id: `set-${index + 1}`,
  title,
  aim,
  point,
  entries: list.map(([id, label]) => {
    const question = byId.get(id);
    if (!question) throw new Error(`SQL100本ノックの問題が見つかりません: ${id}`);
    count += 1;
    // #knock を付けて開くと、問題ページの案内と「次へ」がノックの順番に切り替わる（global.css の .knock-only）。
    return { number: count, label, question, href: `/practice/${question.category}/${id}/#knock` };
  }),
}));
export const knockEntries: KnockEntry[] = knockSets.flatMap((set) => set.entries);

type Link = { href: string; label: string };
export type KnockStep = { number: number; total: number; set: KnockSetView; listHref: string; previous?: Link; next: Link };

/** 問題がノックに入っていれば、何本目かと前後の問題を返す。 */
export function knockStepOf(questionId: string): KnockStep | undefined {
  const index = knockEntries.findIndex((entry) => entry.question.id === questionId);
  if (index < 0) return undefined;
  const total = knockEntries.length;
  const set = knockSets.find((item) => item.entries.includes(knockEntries[index]))!;
  const previous = knockEntries[index - 1];
  const next = knockEntries[index + 1];
  return {
    number: index + 1,
    total,
    set,
    listHref: `${knockHref}#${set.id}`,
    previous: previous && { href: previous.href, label: `${previous.number}本目：${previous.label}` },
    next: next ? { href: next.href, label: `次へ（${next.number} / ${total}）：${next.label}` } : { href: knockHref, label: '一覧に戻って、解いた本数を見る' },
  };
}
