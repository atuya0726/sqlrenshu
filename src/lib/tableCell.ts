// 表のセルの折り返し方。日付や名前が途中で折れると読みにくいので、短い値は1行で見せ、
// 長い文だけを読める幅で折り返す。画面からはみ出す分は、表を横に動かして読む。

/** 1行で見せる英数字の値の長さ。'2026-08-31 23:59:59.999999' が収まる。 */
const SINGLE_LINE_ASCII = 26;
/** 1行で見せる日本語まじりの値の長さ。 */
const SINGLE_LINE_JAPANESE = 10;

const fitsOnOneLine = (line: string) =>
  line.length <= (/^[\x20-\x7e]*$/.test(line) ? SINGLE_LINE_ASCII : SINGLE_LINE_JAPANESE);

export const cellWrapClass = (value: string): string =>
  value.split('\n').every(fitsOnOneLine) ? 'whitespace-pre' : 'min-w-40 whitespace-pre-wrap';
