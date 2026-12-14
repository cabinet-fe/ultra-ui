import { resolve } from 'node:path'

import { NodePackageImporter } from 'sass-embedded'
import { defineConfig } from 'vite-plus'

const repoRoot = resolve(import.meta.dirname, '../..')

export default defineConfig({
  resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] },
  ssr: { resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] } },

  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },

  // 默认 node；需要 DOM 的测试文件在文件头加 // @vitest-environment happy-dom
  test: { include: ['src/**/*.test.ts'], globals: true, environment: 'node', fsModuleCache: true },

  pack: {
    entry: [
      'src/theme/index.ts',
      'src/normalize/index.ts',
      'src/transitions/index.ts',
      'src/animations/index.ts',
      'src/css.ts'
    ],
    platform: 'browser',
    format: ['esm'],
    unbundle: true,
    sourcemap: true,
    clean: true,
    treeshake: true,
    deps: {
      // tsdown <0.23 compatibility: resolve external dependency subpaths.
      // Remove to preserve subpath imports as written (the new default).
      // https://tsdown.dev/options/dependencies#deps-resolvedepsubpath
      resolveDepSubpath: true,
      neverBundle: [
        '@veltra/utils',
        '@cat-kit/core',
        'vue',
        '@veltra/compositions',
        /^@veltra\/styles\/fonts\//
      ]
    },
    dts: true,
    css: {
      inject: true,
      preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } }
    },
    copy: [
      { from: 'src/*.scss', to: 'dist' },
      { from: 'src/transitions/**/*.scss', to: 'dist/transitions' },
      { from: 'src/animations/**/*.scss', to: 'dist/animations' },
      { from: 'fonts', to: 'dist' }
    ]
  }
})
