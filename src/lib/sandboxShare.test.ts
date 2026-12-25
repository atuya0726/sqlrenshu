import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildExampleHash, buildShareHash, readShareHash } from './sandboxShare';

const sql = "-- 日本語と絵文字😀\nSELECT name || '&=#+%' AS \"値\"\nFROM products\nWHERE price >= 1000;";

describe('share links', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('restores the same SQL and uses only characters that survive in chat messages', async () => {
    const hash = await buildShareHash('shop', sql);
    expect(hash).toMatch(/^#data=shop&z=[A-Za-z0-9_-]+$/);
    expect(await readShareHash(hash)).toMatchObject({ sample: 'shop', sql });
  });

  it('falls back to plain text where the browser cannot compress', async () => {
    vi.stubGlobal('CompressionStream', undefined);
    const hash = await buildShareHash('empty', sql);
    expect(hash).toContain('&sql=');
    expect(await readShareHash(hash)).toMatchObject({ sample: 'empty', sql });
  });

  it('can select a sample, or one of its examples, without carrying SQL', async () => {
    expect(await readShareHash('#data=school')).toEqual({ sample: 'school', sql: null, example: 1 });
    expect(await readShareHash(buildExampleHash('sql-select', 3))).toEqual({ sample: 'sql-select', sql: null, example: 3 });
    expect(await readShareHash('#data=school&example=x')).toEqual({ sample: 'school', sql: null, example: 1 });
  });

  it('ignores ordinary anchors', async () => {
    expect(await readShareHash('')).toBeNull();
    expect(await readShareHash('#sample-data')).toBeNull();
  });

  it('rejects a link that was cut off, altered, or expands too much', async () => {
    const hash = await buildShareHash('shop', sql);
    await expect(readShareHash(hash.slice(0, -12))).rejects.toThrow();
    await expect(readShareHash('#data=shop&z=%%%')).rejects.toThrow();
    const compressed = await new Response(new Blob([' '.repeat(1_000_000)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
    const bomb = btoa(String.fromCharCode(...new Uint8Array(compressed))).replaceAll('+', '-').replaceAll('/', '_');
    expect(bomb.length).toBeLessThan(5000);
    await expect(readShareHash(`#data=shop&z=${bomb}`)).rejects.toThrow('長すぎます');
  });

  it('refuses to make a link that could not be opened', async () => {
    await expect(buildShareHash('shop', 'あ'.repeat(100_000))).rejects.toThrow('長すぎて');
  });
});
