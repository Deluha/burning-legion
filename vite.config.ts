import { defineConfig } from 'vite';

export default defineConfig({
  root: 'web',
  // The game may be served from any folder of a site.
  base: './',
  build: { outDir: '../dist', emptyOutDir: true },
});
