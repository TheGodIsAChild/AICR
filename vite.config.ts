import { defineConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths()],
  build: {
    target: 'node20',
    lib: {
      entry: 'src/main.ts',
      formats: ['cjs'],
      fileName: 'main'
    },
    rollupOptions: {
      external: [
        '@nestjs/core',
        '@nestjs/common',
        '@nestjs/platform-express',
        'reflect-metadata',
        'rxjs',
        'inversify'
      ]
    },
    outDir: 'dist'
  },
  esbuild: {
    target: 'node20'
  }
})
