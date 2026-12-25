import { describe, expect, it } from 'vitest';
import { cellWrapClass } from './tableCell';

describe('表のセルの折り返し', () => {
  it.each(['2026-09-01', '2026-08-31 23:59:59.999999', 'customer_id', '?column?', 'ノート', '請求書の確認', '-12.50', '', '1行目\n2行目'])('短い値「%s」は途中で折り返さない', (value) => {
    expect(cellWrapClass(value)).toBe('whitespace-pre');
  });

  it.each(['重複した行を1行にまとめて返す', 'Seq Scan on orders  (cost=0.00..1.06 rows=6 width=40)', '短い行\n2行目だけが長い文になっている値'])('長い値「%s」は幅を取って折り返す', (value) => {
    expect(cellWrapClass(value)).toContain('whitespace-pre-wrap');
    expect(cellWrapClass(value)).toContain('min-w-40');
  });
});
