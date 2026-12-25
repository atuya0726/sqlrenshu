import { guideSamples } from '@/data/guideSamples';

export const prerender = true;

/** ガイドの表と例文。実行環境が、ガイドのデータを初めて使うときに読み込む。 */
export const GET = () => Response.json(guideSamples);
