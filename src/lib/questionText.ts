import type { Question } from './types';

// 設問の文（Question.description）を、画面と検索結果の説明文で使う形にする。

const SQL_NAME = /([A-Za-z_][A-Za-z0-9_]*(?:[.-][A-Za-z0-9_]+)*)/;

/** 表名や列名ではなく、文章の中の言葉として使う英字。 */
const WORDS = new Set(['SQL', 'PostgreSQL', 'ID', 'CTE', 'B-tree']);

/** 設問の文を、ふつうの文字と、等幅で見せる SQL の名前に分ける。 */
export function splitQuestionText(text: string): { text: string; code: boolean }[] {
  return text
    .split(SQL_NAME)
    .map((part, index) => ({ text: part, code: index % 2 === 1 && part.length > 1 && !WORDS.has(part) }))
    .filter((part) => part.text !== '');
}

const joinWithin = (sentences: string[], limit: number): string => {
  let joined = '';
  for (const sentence of sentences) {
    if (joined.length + sentence.length > limit) break;
    joined += sentence;
  }
  return joined;
};

/**
 * 設問の文を、文の切れ目で limit 文字までに縮める。
 * 前置きだけが残ると何をする問題か分からないので、「〜してください」の文が入らないときは、その文から始める。
 */
export function summarizeQuestion(text: string, limit = 120): string {
  const line = text.replace(/\s*\n\s*/g, ' ').trim();
  if (line.length <= limit) return line;
  const sentences = line.match(/[^。]+。?/g) ?? [];
  const task = Math.max(0, sentences.findIndex((sentence) => sentence.includes('ください')));
  const fromTop = joinWithin(sentences, limit);
  if (fromTop.includes(sentences[task])) return fromTop;
  return joinWithin(sentences.slice(task), limit) || `${sentences[task].slice(0, limit - 1)}…`;
}

/** 問題ページの meta description。検索結果では長いと途中で切れるので、設問の文は短くして入れる。 */
export const questionPageDescription = (question: Pick<Question, 'description'>, categoryLabel: string): string =>
  `${summarizeQuestion(question.description)} ブラウザ内のPostgreSQLで実行・自動採点できる${categoryLabel}の練習問題です。登録不要、ヒントと解答例つき。`;
