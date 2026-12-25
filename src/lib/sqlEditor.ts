import { acceptCompletion, autocompletion, selectedCompletion, type CompletionContext } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { PostgreSQL, sql } from '@codemirror/lang-sql';
import { bracketMatching, defaultHighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState } from '@codemirror/state';
import { Decoration, drawSelection, EditorView, highlightActiveLine, highlightSpecialChars, keymap, lineNumbers, placeholder, ViewPlugin, WidgetType } from '@codemirror/view';
import type { TableSnapshot } from './pglite';

// 練習問題とSQL実行環境で共通のSQLエディタ。

const sqlCompletionPriority: Record<string, number> = {
  SELECT: 99,
  FROM: 98,
  WHERE: 97,
  JOIN: 96,
  ON: 95,
  GROUP: 94,
  HAVING: 93,
  ORDER: 92,
  DISTINCT: 91,
  AS: 90,
  WITH: 89,
  INNER: 88,
  LEFT: 87,
  RIGHT: 86,
  FULL: 85,
  LIMIT: 84,
  OFFSET: 83,
  UNION: 82,
  EXISTS: 81,
  CASE: 80,
  WHEN: 79,
  THEN: 78,
  ELSE: 77,
  END: 76,
  AND: 75,
  OR: 74,
  NOT: 73,
  IS: 72,
  NULL: 71,
  COUNT: 70,
  SUM: 69,
  AVG: 68,
  MAX: 67,
  MIN: 66,
  OVER: 65,
  PARTITION: 64,
  ROW_NUMBER: 63,
  RANK: 62,
  DENSE_RANK: 61,
  LAG: 60,
  LEAD: 59,
  INSERT: 58,
  UPDATE: 57,
  DELETE: 56,
  CREATE: 55,
  ALTER: 54,
  DROP: 53,
};

const sqlKeywordCompletion = (label: string, type: string) => ({
  label,
  type,
  boost: sqlCompletionPriority[label] ?? -1,
});

const sqlPhraseCompletion = (context: CompletionContext) => {
  const word = context.matchBefore(/[A-Za-z_]*/);
  if (!word || (word.from === word.to && !context.explicit)) return null;
  return {
    from: word.from,
    options: [
      { label: 'ORDER BY', type: 'keyword', boost: 100 },
      { label: 'ASC', type: 'keyword', boost: 99 },
      { label: 'DESC', type: 'keyword', boost: 98 },
    ],
    validFor: /^[A-Za-z_]*$/,
  };
};

class InlineCompletionWidget extends WidgetType {
  constructor(private text: string) { super(); }

  eq(other: InlineCompletionWidget) { return this.text === other.text; }

  toDOM() {
    const span = document.createElement('span');
    span.className = 'cm-inline-completion';
    span.textContent = this.text;
    return span;
  }

  ignoreEvent() { return true; }
}

const inlineCompletion = ViewPlugin.fromClass(class {
  decorations;

  constructor(view: EditorView) {
    this.decorations = this.build(view);
  }

  update(update: { view: EditorView }) {
    this.decorations = this.build(update.view);
  }

  private build(view: EditorView) {
    const selection = view.state.selection.main;
    if (!selection.empty || !view.hasFocus) return Decoration.none;

    const beforeCursor = view.state.sliceDoc(Math.max(0, selection.head - 100), selection.head);
    const word = beforeCursor.match(/[A-Za-z_][A-Za-z0-9_]*$/)?.[0];
    const completion = selectedCompletion(view.state);
    if (!word || !completion || completion.label.length <= word.length) return Decoration.none;
    if (!completion.label.toLowerCase().startsWith(word.toLowerCase())) return Decoration.none;

    return Decoration.set([
      Decoration.widget({
        widget: new InlineCompletionWidget(completion.label.slice(word.length)),
        side: 1,
      }).range(selection.head),
    ]);
  }
}, { decorations: (value) => value.decorations });

const editorTheme = EditorView.theme({
  '&': { fontSize: '14px', minHeight: '18rem' },
  // iOSは16px未満の入力欄に触れると画面を拡大するため、指で操作する端末では16pxにする。
  '@media (pointer: coarse)': { '.cm-scroller': { fontSize: '16px' } },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.65', cursor: 'text' },
  '.cm-content': { padding: '14px 4px' },
  '&.cm-focused': { outline: 'none' },
  // 候補の一覧は出さず、カーソルの後ろに薄い文字で1つだけ示す。
  '.cm-tooltip.cm-tooltip-autocomplete': { display: 'none' },
  '.cm-inline-completion': { color: '#9aa69f', opacity: '.72', pointerEvents: 'none' },
  '.cm-placeholder': { color: '#a8a8a6', fontStyle: 'normal' },
});

// 表と列の候補は、データベースの準備が終わってから setSqlTables で入れ替える。
const language = new Compartment();

function sqlLanguage(tables: TableSnapshot[]) {
  const schema = Object.fromEntries(
    tables.map((table) => [table.name, {
      self: { label: table.name, type: 'class', detail: 'TABLE' },
      children: table.columns.map((column) => ({ label: column.name, type: 'property', detail: table.name })),
    }]),
  );
  return sql({
    dialect: PostgreSQL,
    schema,
    defaultTable: tables.length === 1 ? tables[0].name : undefined,
    upperCaseKeywords: true,
    keywordCompletion: sqlKeywordCompletion,
  });
}

export function setSqlTables(editor: EditorView, tables: TableSnapshot[]): void {
  editor.dispatch({ effects: language.reconfigure(sqlLanguage(tables)) });
}

interface SqlEditorOptions {
  parent: HTMLElement;
  doc: string;
  onRun: () => void;
  onChange: (sql: string) => void;
  /** 選択の有無が変わったとき。 */
  onSelect?: (selected: boolean) => void;
}

export function createSqlEditor({ parent, doc, onRun, onChange, onSelect }: SqlEditorOptions): EditorView {
  const editor = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightSpecialChars(),
        drawSelection(),
        history(),
        bracketMatching(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        language.of(sqlLanguage([])),
        EditorState.languageData.of(() => [{ autocomplete: sqlPhraseCompletion }]),
        autocompletion({
          activateOnTyping: true,
          activateOnTypingDelay: 0,
          defaultKeymap: false,
          maxRenderedOptions: 1,
          selectOnOpen: true,
        }),
        inlineCompletion,
        placeholder('SELECT...'),
        keymap.of([
          { key: 'Mod-Enter', run: () => { onRun(); return true; } },
          { key: 'Tab', run: acceptCompletion },
          indentWithTab, ...historyKeymap, ...defaultKeymap,
        ]),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'SQLを入力' }),
        editorTheme,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChange(update.state.doc.toString());
          const { empty } = update.state.selection.main;
          if (empty !== update.startState.selection.main.empty) onSelect?.(!empty);
        }),
      ],
    }),
  });
  // 1行目の下の余白を押しても入力を始められるようにする。
  parent.addEventListener('click', (event) => {
    if (!(event.target as HTMLElement).closest('.cm-content')) editor.focus();
  });
  return editor;
}
