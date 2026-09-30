import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: '/thang/',
  build: {
    outDir: 'docs',
  },
  optimizeDeps: {
    include: [
      '@strudel/web',
      '@strudel/soundfonts',
      '@strudel/core',
      '@strudel/webaudio',
    ],
  },
  resolve: {
    dedupe: [
      '@strudel/core',
      'superdough',
    ],
  },
  test: {
    alias: {
      '@kabelsalat/web': fileURLToPath(new URL('./src/engine2/test-support/kabelsalat-stub.ts', import.meta.url)),
    },
    server: { deps: { inline: [/@strudel\//] } },
  },
});
