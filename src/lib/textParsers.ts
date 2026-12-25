// 日付・時刻（1082 = date、1114 = timestamp、1184 = timestamptz）とJSON（114 = json、3802 = jsonb）は、PostgreSQLが返した文字のまま使う。
// PGliteの既定では Date やオブジェクトに変わり、時刻やマイクロ秒、JSONの文字列の二重引用符（"Acme"）が表示から消えてしまう。
const asText = (value: string) => value;

export const textParsers = { 1082: asText, 1114: asText, 1184: asText, 114: asText, 3802: asText };
