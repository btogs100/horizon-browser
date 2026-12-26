import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// `npm run build` writes dist/ (separate files). `npm run build:single` writes dist-single/index.html (one file).
/** In the single file the models travel as text, so they are squeezed first. src/render/models.js unpacks them. */
const packModels = () => ({
  name: 'pack-models',
  enforce: 'pre',
  load(id) {
    const [file, query] = id.split('?');
    if (!file.endsWith('.glb') || query !== 'url') return null;
    return `export default "data:application/gzip;base64,${gzipSync(readFileSync(file), { level: 9 }).toString('base64')}"`;
  },
});
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [packModels(), viteSingleFile({ removeViteModuleLoader: true })] : [],
  build: {
    target: 'es2022',
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    assetsInlineLimit: mode === 'single' ? 1e8 : 4096,
    chunkSizeWarningLimit: 4000,
  },
  // classic workers also start in pages without an origin of their own: a file on disk, a sandboxed frame
  worker: { format: 'iife' },
  assetsInclude: ['**/*.glb'],
  server: { port: 5180, strictPort: true, hmr: false },
}));
