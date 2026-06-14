import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

const TARGET = process.env.BUILD_TARGET || 'ui';

export default defineConfig(async ({ command }) => {
  const plugins: any[] = [];

  if (TARGET === 'ui') {
    const tailwind = (await import('@tailwindcss/vite')).default;
    plugins.push(tailwind(), react());
    if (command === 'build') {
      plugins.push(viteSingleFile());
    }
  }

  return {
    plugins,
    build: TARGET === 'plugin'
      ? {
          target: 'es2015',
          lib: {
            entry: 'src/plugin/main.ts',
            formats: ['iife'],
            name: 'LtrRtlPlugin',
            fileName: () => 'main.js',
          },
          outDir: 'dist',
          emptyOutDir: true,
          minify: false,
          rollupOptions: {
            output: {
              format: 'iife',
              inlineDynamicImports: true,
            },
          },
        }
      : {
          outDir: 'dist',
          emptyOutDir: false,
        },
    server: {
      port: 5173,
      open: true,
    },
  };
});
