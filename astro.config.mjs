import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://sqlrenshu.com',
  output: 'static',
  trailingSlash: 'always',
  // 既定の 'jsx' は、行を分けて書いたタグの間の空白を消す。文の途中のリンクやコードの前後が詰まるので、今までどおり残す。
  compressHTML: true,
  vite: {
    plugins: [tailwindcss()],
    // 指定しないと最新のブラウザだけが対象になり、-webkit- の付いた指定が消える。
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
    optimizeDeps: { exclude: ['@electric-sql/pglite'] },
    worker: { format: 'es' },
  },
});
