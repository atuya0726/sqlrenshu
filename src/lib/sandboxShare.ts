// SQL実行環境の共有リンク。SQLはURLの # より後ろに入れる。# より後ろは、ブラウザがサーバーへ送らない。
// 形式: #data=サンプルの名前&z=圧縮したSQL、#data=サンプルの名前&sql=そのままのSQL、#data=サンプルの名前（データを選ぶだけ）

const MAX_BYTES = 200_000;

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

/** 最後まで読んで1つにする。小さなデータが巨大に膨らむリンクは、上限を超えた時点で止める。 */
async function readAll(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) {
      void reader.cancel();
      throw new Error('共有リンクのSQLが長すぎます。');
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.length;
  }
  return all;
}

export async function buildShareHash(sample: string, sql: string): Promise<string> {
  if (new Blob([sql]).size > MAX_BYTES) throw new Error('SQLが長すぎて共有できません。');
  const data = `#data=${encodeURIComponent(sample)}`;
  if (typeof CompressionStream === 'undefined') return `${data}&sql=${encodeURIComponent(sql)}`;
  const compressed = await readAll(new Blob([sql]).stream().pipeThrough(new CompressionStream('deflate-raw')));
  return `${data}&z=${toBase64Url(compressed)}`;
}

/** 共有リンクでなければ null、データを選ぶだけのリンクなら sql が null。読み取れないリンクでは例外を投げる。 */
export async function readShareHash(hash: string): Promise<{ sample: string | null; sql: string | null } | null> {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const sample = params.get('data');
  const compressed = params.get('z');
  if (compressed === null) {
    const sql = params.get('sql');
    return sample === null && sql === null ? null : { sample, sql };
  }
  const bytes = await readAll(new Blob([fromBase64Url(compressed)]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
  return { sample, sql: new TextDecoder('utf-8', { fatal: true }).decode(bytes) };
}
