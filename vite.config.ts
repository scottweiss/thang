import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: '/thang/',
  build: {
    // docs/ also contains hand-written design notes. A build must never empty it.
    outDir: 'dist',
    rollupOptions: { input: { main: 'index.html', render: 'render.html' } },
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
    include: ['src/**/*.test.ts'],
    alias: {
      '@kabelsalat/web': fileURLToPath(new URL('./src/engine2/test-support/kabelsalat-stub.ts', import.meta.url)),
    },
    server: { deps: { inline: [/@strudel\//] } },
  },
});
