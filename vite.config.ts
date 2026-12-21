import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

/* Copia los assets a los que el juego se refiere en tiempo de ejecucion
   (rutas construidas en JS, no analizables por Vite) al build de salida.
   Sin dependencias extra: solo node:fs. */
function copyGameAssets() {
  return {
    name: 'copy-game-assets',
    apply: 'build' as const,
    closeBundle() {
      const from = resolve(process.cwd(), 'assets');
      const to = resolve(process.cwd(), 'dist-vite', 'assets');
      if (existsSync(from)) cpSync(from, to, { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [viteSingleFile(), copyGameAssets()],
  server: { port: 5173, open: false },
  preview: { port: 4173 },
  build: {
    // No sobrescribe dist/ (alli vive el baseline v3.0.0 congelado).
    outDir: 'dist-vite',
    emptyOutDir: true,
    target: 'es2022',
    // El standalone incrusta todo: sube el limite de assets.
    assetsInlineLimit: 100 * 1024 * 1024,
    chunkSizeWarningLimit: 20000,
  },
});
