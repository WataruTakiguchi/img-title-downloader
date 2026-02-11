import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

function copyManifest() {
  return {
    name: 'copy-manifest',
    closeBundle() {
      const src = path.resolve(__dirname, 'src/manifest.json');
      const destDir = path.resolve(__dirname, 'dist');
      const dest = path.join(destDir, 'manifest.json');
      fs.mkdirSync(destDir, { recursive: true });
      fs.copyFileSync(src, dest);

      const iconsSrc = path.resolve(__dirname, 'src/icons');
      const iconsDest = path.resolve(destDir, 'icons');
      if (fs.existsSync(iconsSrc)) {
        fs.cpSync(iconsSrc, iconsDest, { recursive: true });
      }
    }
  };
}

export default defineConfig({
  root: path.resolve(__dirname, 'src'),
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: path.resolve(__dirname, 'src/popup.html'),
        background: path.resolve(__dirname, 'src/background.ts'),
        content: path.resolve(__dirname, 'src/content.ts')
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name].js',
        assetFileNames: 'assets/[name][extname]'
      }
    }
  },
  plugins: [copyManifest()]
});
