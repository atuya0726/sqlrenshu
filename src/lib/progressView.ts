import { PROGRESS_EVENT, loadProgress } from './progress';

// 一覧ページの進捗表示。印を付けるHTMLの約束は次の2つ。
// - data-question-ids="a,b,c" の中の data-progress-count: 正解数と問題数を表示する。
// - data-question-row と data-question-id="a": 正解済みなら data-solved="true" にする（見た目は global.css）。
//   中に data-question-status があれば、文言も切り替える。

function renderCounts(solvedIds: Set<string>) {
  document.querySelectorAll<HTMLElement>('[data-question-ids]').forEach((row) => {
    const count = row.querySelector<HTMLElement>('[data-progress-count]');
    if (!count) return;
    const ids = (row.dataset.questionIds ?? '').split(',').filter(Boolean);
    const solved = ids.filter((id) => solvedIds.has(id)).length;
    count.textContent = solved === 0 ? `${ids.length}問` : solved === ids.length ? `✓ ${ids.length}問` : `${solved} / ${ids.length}問`;
    count.classList.toggle('text-brand', solved > 0);
    count.classList.toggle('text-muted', solved === 0);
  });
}

function renderRows(solvedIds: Set<string>) {
  document.querySelectorAll<HTMLElement>('[data-question-row]').forEach((row) => {
    const solved = solvedIds.has(row.dataset.questionId ?? '');
    row.dataset.solved = String(solved);
    const status = row.querySelector<HTMLElement>('[data-question-status]');
    if (status) status.textContent = solved ? '✓ 正解済み' : '解く →';
  });
}

/** 表示時、戻る操作、別のタブでの変更、同じページ内での正解のたびに表示し直す。 */
export function mountProgressView(afterRender?: (solvedIds: Set<string>) => void): void {
  const render = () => {
    const solvedIds = new Set(loadProgress().solvedIds);
    renderCounts(solvedIds);
    renderRows(solvedIds);
    afterRender?.(solvedIds);
  };
  render();
  window.addEventListener('pageshow', render);
  window.addEventListener('storage', render);
  window.addEventListener(PROGRESS_EVENT, render);
}
