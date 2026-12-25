import { describe, expect, it } from 'vitest';
import { questions } from '../questions/catalog';
import { categoryLabels } from './categories';
import { questionPageDescription, splitQuestionText, summarizeQuestion } from './questionText';

const codeIn = (text: string) => splitQuestionText(text).filter((part) => part.code).map((part) => part.text);

describe('設問の文の見せ方', () => {
  it('表名・列名・予約語だけを等幅にする', () => {
    expect(codeIn('ordersのamountがNULLの行を、c.idの昇順で取得してください。')).toEqual(['orders', 'amount', 'NULL', 'c.id']);
    expect(codeIn('codeがSALE-10で、emailがexample.comで終わる行です。')).toEqual(['code', 'SALE-10', 'email', 'example.com']);
  });

  it('文章の中の言葉は等幅にせず、途中で分けない', () => {
    expect(codeIn('初期SQLを直し、顧客IDのB-treeインデックスをCTEなしで作ります。A表とB表です。')).toEqual([]);
  });

  it('どの設問も、分けた文字をつなぐと元の文に戻る', () => {
    for (const { id, description } of questions) expect(splitQuestionText(description).map((part) => part.text).join(''), id).toBe(description);
  });
});

describe('問題ページの meta description', () => {
  it('短い設問はそのまま使う', () => {
    expect(summarizeQuestion('全件を取得してください。')).toBe('全件を取得してください。');
  });

  it('長い設問は文の切れ目で切り、改行を残さない', () => {
    expect(summarizeQuestion('一つ目の文です。二つ目の文です。\nSELECT 1', 18)).toBe('一つ目の文です。二つ目の文です。');
    expect(summarizeQuestion('一つ目の文です。\nSELECT 1', 30)).toBe('一つ目の文です。 SELECT 1');
  });

  it('前置きが長いときは、「〜してください」の文から始める', () => {
    expect(summarizeQuestion('商品の表には3行が入っています。列を追加してください。採点では列名を比べます。', 25)).toBe('列を追加してください。採点では列名を比べます。');
  });

  it('1文だけで長いときは、途中で切ったことが分かるようにする', () => {
    expect(summarizeQuestion('とても長い一つ目の文がここにあります。', 10)).toBe('とても長い一つ目の…');
  });

  it('全問題で重複せず、長すぎない', () => {
    const descriptions = questions.map((question) => questionPageDescription(question, categoryLabels[question.category]));
    expect(new Set(descriptions).size).toBe(questions.length);
    for (const [index, description] of descriptions.entries()) {
      expect(description.length, questions[index].id).toBeLessThanOrEqual(200);
      expect(description, questions[index].id).not.toMatch(/\n|undefined/);
    }
  });
});
