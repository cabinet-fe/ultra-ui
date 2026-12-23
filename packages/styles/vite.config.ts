import { resolve } from 'node:path'

import { NodePackageImporter } from 'sass-embedded'
import { defineConfig } from 'vite-plus'

const repoRoot = resolve(import.meta.dirname, '../..')

export default defineConfig({
  resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] },
  ssr: { resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] } },
  test: { include: ['src/**/*.test.ts'], globals: true },
  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },
  pack: {
    entry: [
      'src/theme/index.ts',
      'src/normalize/index.ts',
      'src/transitions/index.ts',
      'src/animations/index.ts',
      'src/css.ts'
    ],
    platform: 'browser',
    unbundle: true,
    sourcemap: true,
    // 自引用字体路径不在 dependencies/peerDependencies 中，需显式外置
    deps: { neverBundle: [/^@veltra\/styles\/fonts\//] },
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
