import type { Question } from '@/lib/types';
import { practiceGroups } from './categories';

/**
 * 初級・中級・上級の分け方。問題の Lv.（1〜5）は同じ構文の中での難しさなので、
 * 構文そのものの難しさ（入門か応用か）と合わせて決める。難易度別ページと一覧で同じ基準を使う。
 */
export type DifficultySlug = 'beginner' | 'intermediate' | 'advanced';

export const difficulties: { slug: DifficultySlug; label: string }[] = [
  { slug: 'beginner', label: '初級' },
  { slug: 'intermediate', label: '中級' },
  { slug: 'advanced', label: '上級' },
];

export const difficultyLabels = Object.fromEntries(difficulties.map(({ slug, label }) => [slug, label])) as Record<DifficultySlug, string>;

// 1つの表を検索する構文。Lv.4 のまとめ問題も、初級の範囲だけで解ける。
const singleTableSearch = new Set(['select', 'order-by', 'where', 'like']);
// 集計、結合、更新の基本。基礎と要素の問題（Lv.1〜2）までを初級にする。
const firstSteps = new Set(['group-by', 'having', 'case', 'null', 'coalesce', 'join', 'insert', 'update', 'delete']);
const advancedCategories = new Set(practiceGroups.filter((group) => group.stage === '応用').flatMap((group) => group.slugs));

export function difficultyOf({ category, level }: Pick<Question, 'category' | 'level'>): DifficultySlug {
  if (singleTableSearch.has(category)) return 'beginner';
  if (firstSteps.has(category)) return level <= 2 ? 'beginner' : 'intermediate';
  if (advancedCategories.has(category)) return level >= 3 ? 'advanced' : 'intermediate';
  return level >= 4 ? 'advanced' : 'intermediate';
}

export function difficultyHref(slug: DifficultySlug): string {
  return `/practice/${slug}/`;
}
